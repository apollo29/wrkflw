#!/usr/bin/env bash
# Test für tools/ci-scope.sh (Issues #49, #53). Läuft in der CI im Job «Scope».
set -uo pipefail
cd "$(dirname "$0")/.."

fail=0
run() { env -i PATH="$PATH" "$@" bash tools/ci-scope.sh; }
field() { grep "^$1=" <<<"$2" | cut -d= -f2-; }

# check <Name> <erwartet key=value ...> -- <Umgebung ...>
check() {
    local name="$1"; shift
    local expected=()
    while [ "$1" != "--" ]; do expected+=("$1"); shift; done
    shift
    local out; out="$(run "$@")"
    local e
    for e in "${expected[@]}"; do
        if [ "$(field "${e%%=*}" "$out")" != "${e#*=}" ]; then
            echo "FEHLER: $name: erwartet $e, erhalten $(field "${e%%=*}" "$out")"
            fail=1
        fi
    done
}

check "Doku-PR (docs/, *.md)" scope=docs backend=false frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'docs/adr/x.md\nREADME.md'
check "Doku-Entwurf bleibt docs" scope=docs -- \
    EVENT=pull_request DRAFT=true CHANGED=$'CHANGELOG.md'
check "*.md in Unterordner ausserhalb docs/ ist keine Doku" scope=full -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/README.md'
check "Doku plus Code ist full" scope=full backend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'README.md\nbackend/src/A.php'
check "leere Dateiliste prüft" scope=full -- EVENT=pull_request DRAFT=false CHANGED=
check "Entwurf: fast mit einer Kombination" scope=fast tests=false \
    'matrix={"include":[{"php":"8.4","symfony":"8","db":"mariadb:11.4","kern":true,"laravel":false}]}' -- \
    EVENT=pull_request DRAFT=true CHANGED=$'backend/src/A.php'
LOW='{"php":"8.4","symfony":"7.4","db":"mariadb:10.6","kern":true,"laravel":false}'
HIGH='{"php":"8.5","symfony":"8","db":"mysql:8.4","kern":false,"laravel":true}'
M_PR="matrix={\"include\":[$LOW,$HIGH]}"
M_FULL='matrix={"include":[{"php":"8.4","symfony":"7.4","db":"mariadb:10.6","kern":true,"laravel":false},{"php":"8.4","symfony":"8","db":"mariadb:11.4","kern":false,"laravel":false},{"php":"8.5","symfony":"7.4","db":"mariadb:11.4","kern":false,"laravel":false},{"php":"8.5","symfony":"8","db":"mariadb:11.4","kern":false,"laravel":false},{"php":"8.5","symfony":"8","db":"mysql:8.4","kern":false,"laravel":true}]}'

check "ready for review: full, nur tiefste und höchste Kombination" scope=full tests=true "$M_PR" -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "Nacht: volle Matrix" scope=full "$M_FULL" -- EVENT=schedule NEW_COMMITS=true
check "manuell: volle Matrix" scope=full "$M_FULL" -- EVENT=workflow_dispatch
check "Entwurf: nie die Abnahme gegen das echte Backend" scope=fast echt=false -- \
    EVENT=pull_request DRAFT=true CHANGED=$'backend/src/A.php\nfrontend/a.ts'
check "echt: Backend allein löst die Abnahme aus" echt=true backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "echt: Frontend allein löst die Abnahme aus" echt=true backend=false frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'frontend/projects/demo/a.ts'
check "openapi.yaml ist keine Doku: Backend und Frontend" scope=full backend=true frontend=true echt=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'docs/openapi.yaml'
check "docs/schema/ ist keine Doku: Backend und Frontend" scope=full backend=true frontend=true echt=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'docs/schema/step-ui.v1.json'
check "openapi.yaml plus Doku: kein docs-Scope" scope=full -- \
    EVENT=pull_request DRAFT=false CHANGED=$'docs/adr/x.md\ndocs/openapi.yaml'
check "Doku-PR: echt aus" scope=docs echt=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'docs/adr/x.md'
check "PR: Mock-E2E nur im Desktop-Viewport" projects=--project=chromium -- \
    EVENT=pull_request DRAFT=false CHANGED=$'frontend/a.ts'
check "Nacht: Mock-E2E in allen Viewports" projects= -- EVENT=schedule NEW_COMMITS=true
check "Push: kein echt" scope=packages echt=false -- EVENT=push
check "nur Frontend: kein Backend" backend=false frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'frontend/projects/demo/a.ts'
check "nur Backend: kein Frontend" backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "composer.* zählt zum Backend" backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'composer.json'
check "nur laravel/: ohne Engine-Tests, Angular-Abnahme und Frontend" scope=full backend=true engine=false echt=false frontend=false "$M_PR" -- \
    EVENT=pull_request DRAFT=false CHANGED=$'laravel/src/A.php'
check "Bundles im Laravel-Paket: auch das Frontend prüft" backend=true engine=false frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'laravel/resources/dist/wf-laravel.js'
check "laravel/ als Entwurf" scope=fast backend=true engine=false -- \
    EVENT=pull_request DRAFT=true CHANGED=$'laravel/src/A.php'
check "laravel/ und Engine: alles vom Backend" backend=true engine=true echt=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'laravel/src/A.php\nbackend/src/A.php'
check "Engine allein prüft auch das Laravel-Paket" backend=true engine=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "Frontend allein: keine Engine" backend=false engine=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'frontend/a.ts'
check "Nacht: Engine an" engine=true -- EVENT=schedule NEW_COMMITS=true
check ".gitattributes bestimmt das Composer-Paket" backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'.gitattributes'
check "CI-Änderung prüft beides" backend=true frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'.github/workflows/ci.yml'
check "Push (nach Squash-Merge): nur Pakete" scope=packages backend=false tests=false -- EVENT=push
check "Nacht mit neuen Commits: full" scope=full backend=true frontend=true -- \
    EVENT=schedule NEW_COMMITS=true
check "Nacht ohne neue Commits: skip" scope=skip backend=false frontend=false -- \
    EVENT=schedule NEW_COMMITS=false
check "manuell: full" scope=full tests=true echt=true -- EVENT=workflow_dispatch
check "unbekanntes Ereignis: unknown" scope=unknown -- EVENT=issues
check "ohne Ereignis: unknown" scope=unknown -- X=1

if [ "$fail" -ne 0 ]; then
    exit 1
fi
echo "ci-scope-test: alles grün."
