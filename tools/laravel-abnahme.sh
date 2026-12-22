#!/usr/bin/env bash
# Abnahme von #46 über HTTP, ohne JavaScript: Formular in Blade, internes Formular, Wartezeit über den
# Scheduler, Mail über die Queue. Aufruf nach tools/laravel-app.sh: tools/laravel-abnahme.sh <ordner>
set -euo pipefail
# Es gilt nur die .env der App, nie eine Datenbank aus der Umgebung.
unset ${!DB_@}
cd "${1:?Aufruf: tools/laravel-abnahme.sh <ordner>}"
if [ ! -f .wrkflw-beispiel ]; then
    echo "Abgebrochen: Diese App stammt nicht von tools/laravel-app.sh." >&2
    exit 1
fi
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

# Sendet das Formular der aktuellen Seite: submit <ereignis> <feld=wert>…
submit() {
    local event="$1" field data=()
    shift
    for field in "$@"; do data+=(--data-urlencode "$field"); done
    page --data-urlencode "_token=$(hidden _token)" --data-urlencode "wf_key=$(hidden wf_key)" --data-urlencode "wf_step=$(hidden wf_step)" \
        --data-urlencode "wf_event=$event" "${data[@]}" "$FORM"
    [ "$AT" = "$FORM" ] || fail "Umleitung nach $AT"
}
# Der nächste Schritt gehört jemand anderem: direkt danach eine Bestätigung, später «Nicht gefunden».
confirmed() {
    shows 'Gespeichert'
    if grep -q '<form' "$TMP/seite.html"; then fail 'Statt der Bestätigung steht ein Formular da'; fi
    [ "$(curl -sS -b "$TMP/cookies" -c "$TMP/cookies" -o /dev/null -w '%{http_code}' "$FORM")" = 404 ] || fail 'Der fremde Schritt ist sichtbar'
}

for _ in $(seq 50); do curl -s -o "$TMP/seite.html" "$URL/up" && break; sleep 0.1; done

page "$URL/anmelden"
page --data-urlencode "_token=$(hidden _token)" "$URL/spesen"
shows '<wf-runner'
FORM="$URL/wrkflw/formular/${AT##*/}"

page "$FORM"
shows 'Spesen erfassen'
submit einreichen "wf_f0=$ZWECK" 'wf_f1=42'
confirmed

page "$URL/anmelden/kim"
page "$FORM"
shows 'Spesen verbuchen'
shows "$ZWECK"
submit verbuchen 'wf_f1=4000'
confirmed

sleep 2
php artisan schedule:run
page "$URL/anmelden"
page "$FORM"
shows 'Der Ablauf ist abgeschlossen.'
if grep -q "Subject: Spesen: $ZWECK" "$LOG" 2>/dev/null; then fail 'Die Mail ging an der Queue vorbei'; fi
php artisan queue:work --stop-when-empty
grep -q "Subject: Spesen: $ZWECK" "$LOG" || fail 'Die Mail fehlt'
grep -q 'To: alex@example.org' "$LOG" || fail 'Die Mail ging an die falsche Adresse'
echo "Abnahme ok: Formular, internes Formular, Wartezeit und Mail."
