#!/usr/bin/env bash
# Abnahme von #46 über HTTP, ohne JavaScript: Formular in Blade, Wartezeit über den Scheduler, Mail über
# die Queue. Aufruf nach tools/laravel-app.sh: tools/laravel-abnahme.sh <ordner>
set -euo pipefail
cd "${1:?Aufruf: tools/laravel-abnahme.sh <ordner>}"
PORT="${PORT:-8124}"
URL="http://127.0.0.1:$PORT"
TMP="$(mktemp -d)"
LOG=storage/logs/laravel.log
ZWECK="Bahnfahrt $(date +%s)"

(cd public && exec php -S "127.0.0.1:$PORT" ../vendor/laravel/framework/src/Illuminate/Foundation/resources/server.php) >"$TMP/server.log" 2>&1 &
SERVER=$!
trap 'kill "$SERVER" 2>/dev/null || true; rm -rf "$TMP"' EXIT

fail() {
    echo "Abnahme gescheitert: $1" >&2
    tail -n 20 "$TMP/seite.html" "$TMP/server.log" "$LOG" >&2 2>/dev/null || true
    exit 1
}
# Folgt Umleitungen und behält die Sitzung; die Adresse am Schluss steht in $AT.
page() {
    AT="$(curl -sS --fail-with-body -L -b "$TMP/cookies" -c "$TMP/cookies" -o "$TMP/seite.html" -w '%{url_effective}' "$@")" || fail "$*"
}
shows() { grep -qF -- "$1" "$TMP/seite.html" || fail "«$1» fehlt auf $AT"; }
hidden() { sed -n "s/.*name=\"$1\" value=\"\([^\"]*\)\".*/\1/p" "$TMP/seite.html" | head -n 1; }

for _ in $(seq 50); do curl -s -o "$TMP/seite.html" "$URL/up" && break; sleep 0.1; done

page "$URL/anmelden"
page --data-urlencode "_token=$(hidden _token)" "$URL/spesen"
shows '<wf-runner'
ID="${AT##*/}"

page "$URL/wrkflw/formular/$ID"
shows 'Spesen erfassen'
page --data-urlencode "_token=$(hidden _token)" --data-urlencode "wf_key=$(hidden wf_key)" --data-urlencode "wf_step=$(hidden wf_step)" \
    --data-urlencode "wf_f0=$ZWECK" --data-urlencode 'wf_f1=42' --data-urlencode 'wf_event=einreichen' "$URL/wrkflw/formular/$ID"
[ "$AT" = "$URL/wrkflw/formular/$ID" ] || fail "Umleitung nach $AT"
if grep -q 'wf_event' "$TMP/seite.html"; then fail 'Das Formular wurde nicht angenommen'; fi

sleep 2
php artisan schedule:run
page "$URL/wrkflw/formular/$ID"
shows 'Der Ablauf ist abgeschlossen.'
if grep -q "Subject: Spesen: $ZWECK" "$LOG" 2>/dev/null; then fail 'Die Mail ging an der Queue vorbei'; fi
php artisan queue:work --stop-when-empty
grep -q "Subject: Spesen: $ZWECK" "$LOG" || fail 'Die Mail fehlt'
grep -q 'To: alex@example.org' "$LOG" || fail 'Die Mail ging an die falsche Adresse'
echo "Abnahme ok: Formular, Wartezeit und Mail."
