#!/usr/bin/env bash
#
# Test fuer scripts/version.sh: baut ein Wegwerf-Repository mit zwei
# Release-Linien (main = 2.x, v3 = 3.x) und prueft, was die CI dort taete.
set -euo pipefail

SKRIPT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)/scripts/version.sh"
TMP="$(mktemp -d)"
trap 'rm -rf "$TMP"' EXIT

# Unabhaengig von der Git-Konfiguration der Maschine (Signieren, Hooks).
export GIT_CONFIG_GLOBAL=/dev/null GIT_CONFIG_NOSYSTEM=1
export GIT_AUTHOR_NAME=test GIT_AUTHOR_EMAIL=test@example.invalid
export GIT_COMMITTER_NAME=test GIT_COMMITTER_EMAIL=test@example.invalid

REPO="$TMP/repo"
git init -q -b main "$REPO"
mkdir "$REPO/scripts"
cp "$SKRIPT" "$REPO/scripts/version.sh"

stand() { git -C "$REPO" commit -q --allow-empty -m "$1"; git -C "$REPO" tag -a "$1" -m "$1"; }
stand v2.0.0
stand v2.3.1
git -C "$REPO" switch -q -c v3
stand v3.0.0
stand v3.6.0
# Kein Release-Tag: darf nirgends mitzaehlen.
git -C "$REPO" tag v9.0.0-rc1
# Der Client zaehlt getrennt.
git -C "$REPO" tag client-v2.0.0
git -C "$REPO" tag client-v3.7.0
git -C "$REPO" tag client-v9.0.0-rc1
git -C "$REPO" switch -q main

FEHLER=0
pruefe() { # <Beschreibung> <erwartet> <Argumente fuer version.sh ...>
  local was="$1" soll="$2" ist
  shift 2
  ist="$("$REPO/scripts/version.sh" "$@" 2>/dev/null)" || ist="Abbruch"
  if [ "$ist" = "$soll" ]; then
    echo "ok     $was: $ist"
  else
    echo "FEHLER $was: erwartet $soll, bekommen ${ist:-<leer>}"
    FEHLER=1
  fi
}

pruefe "main, patch"                 2.3.2   naechste patch
pruefe "main, minor"                 2.4.0   naechste minor
pruefe "main, major (3.0.0 vergeben)" Abbruch naechste major
pruefe "2.3.2 wird nicht Latest"     false   ist-neueste 2.3.2
pruefe "3.6.0 ist Latest"            true    ist-neueste 3.6.0
pruefe "3.7.0 wird Latest"           true    ist-neueste 3.7.0
pruefe "3.10.0 schlaegt 3.6.0"       true    ist-neueste 3.10.0

pruefe "4.0.0-rc1 wird nie Latest"   false   ist-neueste 4.0.0-rc1
pruefe "4.0.0rc1 wird nie Latest"    false   ist-neueste 4.0.0rc1
pruefe "4.0.0-rc1 ist Vorabversion"  true    ist-vorab 4.0.0-rc1
pruefe "4.0.0 ist keine"             false   ist-vorab 4.0.0

pruefe "Client 4.0.0"                latest   npm-tag 4.0.0
pruefe "Client 3.7.0, eben getaggt"  latest   npm-tag 3.7.0
pruefe "Client 2.1.0 nach 3.7.0"     latest-2 npm-tag 2.1.0
pruefe "Client 1.18.1 nach 3.7.0"    latest-1 npm-tag 1.18.1
pruefe "Client 3.6.1 nach 3.7.0"     latest-3 npm-tag 3.6.1
pruefe "Client 4.0.0-rc1"            next     npm-tag 4.0.0-rc1
pruefe "Client 2.1.0-rc1"            next-2   npm-tag 2.1.0-rc1
pruefe "Client ohne Version"         Abbruch  npm-tag kaputt

git -C "$REPO" switch -q v3
pruefe "v3, patch"                   3.6.1   naechste patch
pruefe "v3, minor"                   3.7.0   naechste minor

# Scheitert `git tag`, darf nicht «true» herauskommen (sonst wuerde ein 2.x-Release «Latest»).
mkdir "$TMP/bin"
printf '#!/bin/sh\ncase " $* " in *" tag "*) exit 128 ;; esac\nexec "%s" "$@"\n' "$(command -v git)" > "$TMP/bin/git"
chmod +x "$TMP/bin/git"
PATH="$TMP/bin:$PATH" pruefe "git tag scheitert" Abbruch ist-neueste 2.3.2
PATH="$TMP/bin:$PATH" pruefe "git tag scheitert, npm" Abbruch npm-tag 2.1.0

# Ein flacher Klon sieht die Tags hinter seiner Grenze nicht als erreichbar.
git -C "$REPO" switch -q main
git -C "$REPO" commit -q --allow-empty -m weiter
git clone -q --depth 1 --branch main "file://$REPO" "$TMP/flach"
mkdir "$TMP/flach/scripts"
cp "$SKRIPT" "$TMP/flach/scripts/version.sh"
REPO="$TMP/flach" pruefe "flacher Klon bricht ab" Abbruch naechste patch
REPO="$TMP/flach" pruefe "flacher Klon, npm" Abbruch npm-tag 2.1.0

# Vor dem Tag: Jede Versionsangabe im Code muss zur Nummer passen.
VOLL="$TMP/voll"
git init -q -b main "$VOLL"
CLIENT="$VOLL/frontend/projects/workflow-client"
ELEMENTE="$VOLL/frontend/projects/workflow-elements"
mkdir -p "$VOLL/scripts" "$VOLL/backend/src" "$VOLL/docs" "$CLIENT/src/lib" "$ELEMENTE"
cp "$SKRIPT" "$VOLL/scripts/version.sh"
fuelle() { # <Version>
  echo "    public const string ENGINE = '$1';" > "$VOLL/backend/src/Version.php"
  printf 'info:\n  version: %s\n' "$1" > "$VOLL/docs/openapi.yaml"
  echo "export const CLIENT_VERSION = '$1';" > "$CLIENT/src/lib/version.ts"
  printf '{\n  "version": "%s",\n  "dependencies": {\n    "@apollo29/workflow-elements": "%s"\n  }\n}\n' "$1" "$1" > "$CLIENT/package.json"
  printf '{\n  "version": "%s"\n}\n' "$1" > "$ELEMENTE/package.json"
  printf '## [Unreleased]\n\n## [%s] – heute\n\nText\n' "$1" > "$VOLL/CHANGELOG.md"
  git -C "$VOLL" add -A
  gemergt "$1" "v${1%%.*}"
}
# Commit, der auch im Versions-Branch liegt: Sonst braeche schon die Pruefung des Branches ab.
gemergt() { # <Nachricht> <Branch>
  git -C "$VOLL" commit -q -a --allow-empty -m "$1"
  git -C "$VOLL" update-ref "refs/remotes/origin/$2" HEAD
}
bereit() { REPO="$VOLL" pruefe "$1" "$2" bereit 4.1.1; }
fuelle 4.1.1
bereit "bereit fuer den Tag" "4.1.1 ist bereit."
for datei in backend/src/Version.php docs/openapi.yaml frontend/projects/workflow-client/src/lib/version.ts \
  frontend/projects/workflow-client/package.json frontend/projects/workflow-elements/package.json CHANGELOG.md; do
  sed -i 's/4\.1\.1/4.0.1/' "$VOLL/$datei"
  gemergt alt v4
  bereit "alte Version in $datei" Abbruch
  fuelle 4.1.1
done
# Beide Angaben im Client einzeln, sonst deckt die eine die andere.
for zeile in '"version"' workflow-elements; do
  sed -i "/$zeile/s/4\\.1\\.1/4.0.1/" "$CLIENT/package.json"
  gemergt alt v4
  bereit "Client: nur $zeile alt" Abbruch
  fuelle 4.1.1
done
sed -i 's/Unreleased\]/&\n\nNoch offen/' "$VOLL/CHANGELOG.md"
gemergt offen v4
bereit "Unreleased hat Inhalt" Abbruch
fuelle 4.1.1
echo x >> "$VOLL/CHANGELOG.md"
bereit "nicht committet" Abbruch
fuelle 4.1.1
git -C "$VOLL" tag client-v4.1.1
bereit "Tag gibt es schon" Abbruch
git -C "$VOLL" commit -q --allow-empty -m "noch nicht gemergt"
git -C "$VOLL" tag -d client-v4.1.1 >/dev/null
bereit "Commit liegt nicht in v4" Abbruch

# In den Workflows: Der Tag besteht schon, der Stand muss trotzdem passen (#131).
tag() { REPO="$VOLL" pruefe "$1" "$2" pruefe-tag "$3"; }
fuelle 4.1.1
git -C "$VOLL" tag v4.1.1
tag "Engine, passt"                  "v4.1.1 passt zum Stand." v4.1.1
tag "Client, passt"                  "client-v4.1.1 passt zum Stand." client-v4.1.1
tag "wie bei v4.1.0: alter Stand"    Abbruch v4.1.2
tag "Client auf altem Stand"         Abbruch client-v4.1.2
tag "Vorabversion braucht eigenen Stand" Abbruch v4.1.1-rc1
for name in 4.1.1 v4.1 v4.1.1rc1 vkaputt; do tag "unbrauchbarer Name $name" Abbruch "$name"; done
git -C "$VOLL" commit -q --allow-empty -m "noch nicht gemergt"
tag "Commit liegt nicht in v4"       Abbruch v4.1.1
git -C "$VOLL" update-ref -d refs/remotes/origin/v4
tag "Branch v4 fehlt"                Abbruch v4.1.1
fuelle 4.2.0-rc1
tag "Vorabversion"                   "v4.2.0-rc1 passt zum Stand." v4.2.0-rc1
REPO="$VOLL" pruefe "Vorabversion, bereit" "4.2.0-rc1 ist bereit." bereit 4.2.0-rc1
# 3.x hat noch keine Web Components.
fuelle 3.7.2
sed -i '/workflow-elements/d' "$CLIENT/package.json"
git -C "$VOLL" rm -q -r frontend/projects/workflow-elements
git -C "$VOLL" commit -q -am "ohne Web Components"
tag "3.x nur in v4 gemergt"          Abbruch v3.7.2
git -C "$VOLL" update-ref refs/remotes/origin/v3 HEAD
tag "3.x ohne Web Components"        "v3.7.2 passt zum Stand." v3.7.2

# Die Meldung sagt, was fehlt und was zu tun ist.
MELDUNG="$("$VOLL/scripts/version.sh" pruefe-tag v3.7.3 2>&1 || true)"
for text in "Version.php" "CHANGELOG.md" "nichts veröffentlicht" "docs/veroeffentlichen.md"; do
  case "$MELDUNG" in *"$text"*) echo "ok     Meldung nennt $text" ;; *) echo "FEHLER Meldung ohne $text"; FEHLER=1 ;; esac
done

# Beide Workflows pruefen gleich nach dem Checkout, also bevor etwas veroeffentlicht ist.
for name in release publish-npm; do
  schritt="$(grep -E '^      - ' "$(dirname "$SKRIPT")/../.github/workflows/$name.yml" | sed -n 2p)"
  case "$schritt" in
    *"Passt der Stand zum Tag?"*) echo "ok     $name.yml prueft zuerst" ;;
    *) echo "FEHLER $name.yml prueft nicht zuerst: $schritt"; FEHLER=1 ;;
  esac
done

exit "$FEHLER"
