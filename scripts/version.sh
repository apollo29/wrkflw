#!/usr/bin/env bash
#
# Hilfsmittel rund um Versionen und CHANGELOG.md. Wird von den Workflows
# `auto-release.yml`, `release.yml` und `publish-npm.yml` benutzt — und laesst sich von Hand
# aufrufen, um zu sehen, was die CI tun wuerde.
#
#   version.sh notes <version>    Der CHANGELOG-Abschnitt dieser Version
#   version.sh aus-changelog      Oberste benannte Version im CHANGELOG (ohne v)
#   version.sh naechste <bump>    Letzter erreichbarer v-Tag + bump (major|minor|patch)
#   version.sh ist-neueste <ver>  true, wenn kein v-Tag hoeher ist (sonst false)
#   version.sh ist-vorab <ver>    true fuer alles ausser X.Y.Z, z. B. 4.0.0-rc1
#   version.sh npm-tag <ver>      Dist-Tag des Clients: latest, latest-1, next, next-1
#   version.sh bereit <ver>       Vor dem Tag: bricht ab, wenn eine Angabe im Code nicht passt
#   version.sh pruefe-tag <tag>   In den Workflows: dasselbe fuer einen gesetzten Tag
#   version.sh unreleased-leer    Exit 0, wenn [Unreleased] keinen Inhalt hat
#
# Warum ein Skript und nicht alles im YAML: so laesst es sich ausprobieren,
# ohne einen Lauf anzustossen, und beide Workflows lesen denselben Abschnitt
# auf dieselbe Weise. Zwei awk-Ausdruecke an zwei Stellen waeren irgendwann
# zwei verschiedene.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHANGELOG="$ROOT/CHANGELOG.md"

# Der Abschnitt einer Version: alles zwischen ihrer Ueberschrift und der
# naechsten `## [`-Ueberschrift.
notes() {
  awk -v ver="$1" '
    $0 ~ "^## \\[" ver "\\]" { flag = 1; next }
    /^## \[/ { if (flag) exit }
    flag { print }
  ' "$CHANGELOG"
}

# Die oberste Ueberschrift, die eine echte Version traegt — [Unreleased]
# zaehlt nicht.
aus_changelog() {
  grep -m1 -oP '^## \[\K[0-9]+\.[0-9]+\.[0-9]+(?=\])' "$CHANGELOG"
}

# Hat [Unreleased] Inhalt? Leerzeilen zaehlen nicht.
unreleased_leer() {
  local inhalt
  inhalt="$(notes 'Unreleased' | tr -d '[:space:]')"
  [ -z "$inhalt" ]
}

# Alle Release-Versionen (ohne v), hoechste zuerst. Nur genau vX.Y.Z — ein
# `v4.0.0-rc1` ist kein Stand, von dem aus weitergezaehlt wird. Zusaetzliche
# Argumente gehen an `git tag`, z. B. `--merged HEAD`.
versionen() {
  git -C "$ROOT" tag --list 'v[0-9]*' "$@" \
    | sed -nE 's/^v([0-9]+\.[0-9]+\.[0-9]+)$/\1/p' \
    | sort -rV
}

# Ein flacher Klon kennt nicht alle Tags.
volle_historie() {
  if [ "$(git -C "$ROOT" rev-parse --is-shallow-repository)" = "true" ]; then
    echo "Flacher Klon: zuerst 'git fetch --unshallow --tags'." >&2
    exit 1
  fi
}

naechste() {
  local bump="$1" alle letzter neu major minor patch
  # Ohne Historie waere kein Tag «erreichbar», und es kaeme still 0.1.0 heraus.
  volle_historie

  # Nur Tags, die vom aktuellen Stand aus erreichbar sind: `main` (2.x) und
  # `v3` (3.x) liegen im selben Repository und zaehlen getrennt weiter.
  alle="$(versionen --merged HEAD)"
  letzter="${alle%%$'\n'*}"
  if [ -z "$letzter" ]; then
    # Noch nie getaggt: bei 0.1.0 anfangen statt bei 0.0.1 — ein Paket, das
    # es schon gibt, ist mehr als ein Patch auf nichts.
    echo "0.1.0"
    return
  fi

  IFS='.' read -r major minor patch <<<"$letzter"
  case "$bump" in
    major) neu="$((major + 1)).0.0" ;;
    minor) neu="${major}.$((minor + 1)).0" ;;
    patch) neu="${major}.${minor}.$((patch + 1))" ;;
    *) echo "Unbekannter Bump: $bump (major|minor|patch)" >&2; exit 2 ;;
  esac

  # Die Nummer kann auf einer anderen Linie schon vergeben sein (`major` auf
  # `main`, solange es v3.0.0 gibt). Hier abbrechen — die CI pusht sonst erst
  # den CHANGELOG-Commit und scheitert dann am Tag.
  if git -C "$ROOT" rev-parse -q --verify "refs/tags/v${neu}" >/dev/null; then
    echo "v${neu} gibt es schon, aber nicht auf diesem Branch." >&2
    exit 1
  fi
  echo "$neu"
}

ist_vorab() {
  if [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then echo false; else echo true; fi
}

# Darf das Release dieser Version GitHubs «Latest» werden? Verglichen wird mit
# ALLEN v-Tags, auch denen anderer Branches: ein Patch auf 2.x nach 3.x soll
# nicht als neuester Stand erscheinen.
ist_neueste() {
  local alle hoechste
  # Eine Vorabversion ist nie «Latest», auch wenn nichts Hoeheres da ist.
  if [ "$(ist_vorab "$1")" = true ]; then echo false; return; fi
  # Eigene Zuweisung: Scheitert `git tag`, bricht `set -e` hier ab. Sonst kaeme «true» heraus.
  alle="$(versionen)"
  hoechste="$(printf '%s\n' "$alle" "$1" | sort -rV)"
  if [ "${hoechste%%$'\n'*}" = "$1" ]; then echo true; else echo false; fi
}

# Unter welchem Dist-Tag der Client auf npm erscheint. Ohne Angabe setzt `npm publish`
# immer `latest`, auch fuer einen Patch auf 1.x nach 4.0. Darum bekommt nur die hoechste
# Version aller Linien `latest`, eine aeltere Linie `latest-1`. Vorabversionen: `next`, `next-1`.
npm_tag() {
  local basis="${1%%-*}" name=latest alle hoechste
  if [ "$(ist_vorab "$basis")" = true ]; then echo "Keine Version: $1" >&2; exit 2; fi
  if [ "$(ist_vorab "$1")" = true ]; then name=next; fi
  volle_historie
  alle="$(git -C "$ROOT" tag --list 'client-v[0-9]*')"
  hoechste="$({ sed -nE 's/^client-v([0-9]+\.[0-9]+\.[0-9]+)$/\1/p' <<<"$alle"; echo "$basis"; } | sort -rV)"
  if [ "${hoechste%%$'\n'*}" = "$basis" ]; then echo "$name"; else echo "$name-${basis%%.*}"; fi
}

FEHLER=0
abweichung() {
  echo "- $1" >&2
  FEHLER=1
}

# Passt der ausgecheckte Stand zur Nummer? v4.1.0 stand auf einem Commit, der sich noch
# 4.0.1 nannte. Nennt alle Abweichungen, nicht nur die erste. Eine Vorabversion braucht
# ihre eigene Nummer im Code und ihren eigenen Abschnitt im CHANGELOG.
pruefe_stand() {
  local ver="$1" branch
  local client=frontend/projects/workflow-client elemente=frontend/projects/workflow-elements
  enthaelt() { # <Datei> <Text>
    grep -qF -- "$2" "$ROOT/$1" || abweichung "$1: «$2» fehlt."
  }
  volle_historie
  enthaelt backend/src/Version.php "ENGINE = '$ver'"
  grep -qxF -- "  version: $ver" "$ROOT/docs/openapi.yaml" || abweichung "docs/openapi.yaml: «version: $ver» fehlt."
  enthaelt "$client/src/lib/version.ts" "CLIENT_VERSION = '$ver'"
  enthaelt "$client/package.json" "\"version\": \"$ver\""
  # Web Components gibt es erst seit 4.0.
  if [ -e "$ROOT/$elemente" ]; then
    enthaelt "$client/package.json" "\"@apollo29/workflow-elements\": \"$ver\""
    enthaelt "$elemente/package.json" "\"version\": \"$ver\""
  fi
  [ -n "$(notes "$ver" | tr -d '[:space:]')" ] || abweichung "CHANGELOG.md: Abschnitt [$ver] fehlt oder ist leer."
  unreleased_leer || abweichung "CHANGELOG.md: [Unreleased] hat noch Inhalt."

  # 2.x liegt auf `main`, jede spaetere Hauptversion auf `vN`.
  branch="v${ver%%.*}"
  if [ "$branch" = v2 ]; then branch=main; fi
  git -C "$ROOT" merge-base --is-ancestor HEAD "refs/remotes/origin/$branch" 2>/dev/null \
    || abweichung "Der Commit liegt nicht in origin/$branch. Ist der Release-PR gemergt?"
}

# Nur X.Y.Z oder X.Y.Z-rc1.
versionsnummer() {
  [[ "$1" =~ ^[0-9]+\.[0-9]+\.[0-9]+(-[0-9A-Za-z.]+)?$ ]] || { echo "Keine Version X.Y.Z: $1" >&2; exit 2; }
}

# Von Hand, vor dem Tag.
bereit() {
  local ver="$1" tag
  versionsnummer "$ver"
  pruefe_stand "$ver"
  [ -z "$(git -C "$ROOT" status --porcelain)" ] || abweichung "Es gibt nicht committete Änderungen."
  for tag in "v$ver" "client-v$ver"; do
    ! git -C "$ROOT" rev-parse -q --verify "refs/tags/$tag" >/dev/null || abweichung "$tag gibt es schon."
  done
  [ "$FEHLER" = 0 ] || exit 1
  echo "$ver ist bereit."
}

# In `release.yml` und `publish-npm.yml`, bevor etwas veroeffentlicht ist.
pruefe_tag() {
  local tag="$1" ver="${1#client-}"
  if [ "${ver#v}" = "$ver" ]; then echo "Kein Release-Tag: $tag" >&2; exit 2; fi
  ver="${ver#v}"
  versionsnummer "$ver"
  pruefe_stand "$ver"
  if [ "$FEHLER" != 0 ]; then
    cat >&2 <<TEXT
Der Stand passt nicht zum Tag $tag. Dieser Lauf hat nichts veröffentlicht.
Was zu tun ist, steht in docs/veroeffentlichen.md unter «Wenn etwas schiefgeht».
TEXT
    if [ "${GITHUB_ACTIONS:-}" = true ]; then
      echo "::error title=$tag nicht veröffentlicht::Der Stand passt nicht zum Tag. Einzelheiten im Protokoll, Vorgehen in docs/veroeffentlichen.md."
    fi
    exit 1
  fi
  echo "$tag passt zum Stand."
}

case "${1:-}" in
  notes)          notes "${2:?Version fehlt}" ;;
  aus-changelog)  aus_changelog ;;
  naechste)       naechste "${2:?Bump fehlt}" ;;
  bereit)         bereit "${2:?Version fehlt}" ;;
  pruefe-tag)     pruefe_tag "${2:?Tag fehlt}" ;;
  unreleased-leer) unreleased_leer ;;
  ist-vorab)      ist_vorab "${2:?Version fehlt}" ;;
  npm-tag)        npm_tag "${2:?Version fehlt}" ;;
  ist-neueste)    ist_neueste "${2:?Version fehlt}" ;;
  *) sed -n '3,20p' "${BASH_SOURCE[0]}" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
