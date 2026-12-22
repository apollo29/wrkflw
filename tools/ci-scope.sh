#!/usr/bin/env bash
# Scope-Entscheid der CI (Issue #49): was läuft bei welchem Ereignis?
#
# Seit Issue #53 gilt: auf PRs nur die tiefste und die höchste Kombination, die volle Matrix
# nur nachts und manuell; Frontend nur bei Frontend- oder API-Änderungen.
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
#   engine    true | false   Prüfungen der Engine im Backend-Job; false, wenn nur laravel/ betroffen ist
#   frontend  true | false   Frontend-Jobs laufen
#   tests     true | false   volle Prüfungen (Vitest, Playwright, E2E) statt nur Build
#   echt      true | false   Abnahme gegen das echte Backend (im Frontend-Job)
#   projects  Playwright-Argument für die Mock-E2E: auf PRs nur der Desktop-Viewport, nachts
#             und manuell leer (alle Viewports, auch «schmal»)
#   matrix    JSON für strategy.matrix des Backend-Jobs; «kern» (tiefste Kombination) und
#             «laravel» (höchste) markieren, wo «Kern ohne Slim» bzw. der Laravel-13-Test laufen
set -euo pipefail

EVENT="${EVENT:-}"
DRAFT="${DRAFT:-false}"
NEW_COMMITS="${NEW_COMMITS:-true}"
CHANGED="${CHANGED:-}"

# Tiefste Kombination: PHP 8.4, Symfony 7.4 (prefer-lowest), MariaDB 10.6 (#43). Höchste: PHP 8.5,
# Symfony 8, MySQL 8.4. Beide stehen auch in der vollen Matrix.
LOW='{"php":"8.4","symfony":"7.4","db":"mariadb:10.6","kern":true,"laravel":false}'
HIGH='{"php":"8.5","symfony":"8","db":"mysql:8.4","kern":false,"laravel":true}'
MATRIX_PR="{\"include\":[$LOW,$HIGH]}"
MATRIX_FULL="{\"include\":[$LOW,{\"php\":\"8.4\",\"symfony\":\"8\",\"db\":\"mariadb:11.4\",\"kern\":false,\"laravel\":false},{\"php\":\"8.5\",\"symfony\":\"7.4\",\"db\":\"mariadb:11.4\",\"kern\":false,\"laravel\":false},{\"php\":\"8.5\",\"symfony\":\"8\",\"db\":\"mariadb:11.4\",\"kern\":false,\"laravel\":false},$HIGH]}"
MATRIX_FAST='{"include":[{"php":"8.4","symfony":"8","db":"mariadb:11.4","kern":true,"laravel":false}]}'

emit() {
    # echt: Abnahme gegen das echte Backend, nur mit vollen Prüfungen und wenn Engine oder
    # Frontend betroffen sind.
    local echt=false engine="${7:-$2}"
    if [ "$4" = "true" ] && { [ "$engine" = "true" ] || [ "$3" = "true" ]; }; then echt=true; fi
    printf 'scope=%s\nbackend=%s\nengine=%s\nfrontend=%s\ntests=%s\necht=%s\nprojects=%s\nmatrix=%s\n' "$1" "$2" "$engine" "$3" "$4" "$echt" "${6:-}" "$5"
}

# Nur Doku: alles unter docs/ oder *.md im Wurzelverzeichnis, ausser den Verträgen
# docs/openapi.yaml und docs/schema/ (Schritt-UI). Eine leere Liste gilt nicht als Doku (im Zweifel prüfen).
only_docs() {
    [ -n "$CHANGED" ] || return 1
    local f
    while IFS= read -r f; do
        [ -n "$f" ] || continue
        case "$f" in
            docs/openapi.yaml | docs/schema/*) return 1 ;;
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
    ENGINE=false
    FRONTEND=false
    # docs/openapi.yaml und docs/schema/ sind die Verträge zwischen Backend und Frontend:
    # sie betreffen beide.
    touches '^(backend/|composer\.|\.gitattributes$|\.github/|tools/|tests/|scripts/|docs/openapi\.yaml$|docs/schema/)' && ENGINE=true
    # Das Laravel-Paket (ADR 20) prüft derselbe Job. Es hängt von der Engine ab, nicht umgekehrt.
    { [ "$ENGINE" = "true" ] || touches '^laravel/'; } && BACKEND=true
    # laravel/resources/dist/: Dort liegen die Bundles; der Frontend-Job vergleicht sie mit dem Quellstand.
    touches '^(frontend/|laravel/resources/dist/|\.github/|docs/openapi\.yaml$|docs/schema/)' && FRONTEND=true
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
            emit fast "$BACKEND" "$FRONTEND" false "$MATRIX_FAST" "" "$ENGINE"
        else
            emit full "$BACKEND" "$FRONTEND" true "$MATRIX_PR" "--project=chromium" "$ENGINE"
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
