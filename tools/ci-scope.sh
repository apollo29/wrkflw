#!/usr/bin/env bash
# Scope-Entscheid der CI (Issue #49): was läuft bei welchem Ereignis?
#
# Eingabe (Umgebungsvariablen):
#   EVENT        pull_request | push | schedule | workflow_dispatch
#   DRAFT        true | false          (nur pull_request)
#   NEW_COMMITS  true | false          (nur schedule: Commits seit dem letzten grünen Lauf?)
#   CHANGED      geänderte Dateien, eine pro Zeile (nur pull_request)
#
# Ausgabe (stdout, Zeilen key=value, geeignet für $GITHUB_OUTPUT):
#   scope     docs | fast | full | packages | skip | unknown
#   backend   true | false   Backend-Jobs laufen
#   frontend  true | false   Frontend-Jobs laufen
#   tests     true | false   volle Prüfungen (Vitest, Playwright, E2E) statt nur Build
#   matrix    JSON für strategy.matrix des Backend-Jobs
set -euo pipefail

EVENT="${EVENT:-}"
DRAFT="${DRAFT:-false}"
NEW_COMMITS="${NEW_COMMITS:-true}"
CHANGED="${CHANGED:-}"

MATRIX_FULL='{"include":[{"php":"8.4","symfony":"7.4","db":"mariadb:11.4"},{"php":"8.4","symfony":"8","db":"mariadb:11.4"},{"php":"8.5","symfony":"7.4","db":"mariadb:11.4"},{"php":"8.5","symfony":"8","db":"mariadb:11.4"},{"php":"8.4","symfony":"8","db":"mysql:8.4"}]}'
MATRIX_FAST='{"include":[{"php":"8.4","symfony":"8","db":"mariadb:11.4"}]}'

emit() {
    printf 'scope=%s\nbackend=%s\nfrontend=%s\ntests=%s\nmatrix=%s\n' "$1" "$2" "$3" "$4" "$5"
}

# Nur Doku: alles unter docs/ oder *.md im Wurzelverzeichnis. Eine leere Liste gilt nicht
# als Doku (im Zweifel prüfen).
only_docs() {
    [ -n "$CHANGED" ] || return 1
    local f
    while IFS= read -r f; do
        [ -n "$f" ] || continue
        case "$f" in
            docs/*) ;;
            */*) return 1 ;;
            *.md) ;;
            *) return 1 ;;
        esac
    done <<<"$CHANGED"
    return 0
}

touches() {
    local pattern="$1"
    [ -n "$CHANGED" ] && grep -Eq "$pattern" <<<"$CHANGED"
}

pr_flags() {
    BACKEND=false
    FRONTEND=false
    touches '^(backend/|composer\.|\.github/|tools/|tests/|scripts/)' && BACKEND=true
    touches '^(frontend/|\.github/)' && FRONTEND=true
    return 0
}

case "$EVENT" in
    pull_request)
        if only_docs; then
            emit docs false false false "$MATRIX_FAST"
            exit 0
        fi
        pr_flags
        if [ "$DRAFT" = "true" ]; then
            emit fast "$BACKEND" "$FRONTEND" false "$MATRIX_FAST"
        else
            emit full "$BACKEND" "$FRONTEND" true "$MATRIX_FULL"
        fi
        ;;
    push)
        # Nach dem Squash-Merge (oder bei einem Tag): nur bauen. Der PR war voll geprüft.
        emit packages false true false "$MATRIX_FAST"
        ;;
    schedule)
        if [ "$NEW_COMMITS" = "true" ]; then
            emit full true true true "$MATRIX_FULL"
        else
            emit skip false false false "$MATRIX_FAST"
        fi
        ;;
    workflow_dispatch)
        emit full true true true "$MATRIX_FULL"
        ;;
    *)
        emit unknown false false false "$MATRIX_FAST"
        ;;
esac
