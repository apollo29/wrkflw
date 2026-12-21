#!/usr/bin/env bash
# Test für tools/ci-scope.sh (Issue #49). Läuft in der CI im Job «Scope».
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
    'matrix={"include":[{"php":"8.4","symfony":"8","db":"mariadb:11.4"}]}' -- \
    EVENT=pull_request DRAFT=true CHANGED=$'backend/src/A.php'
check "ready for review: full, volle Matrix" scope=full tests=true \
    'matrix={"include":[{"php":"8.4","symfony":"7.4","db":"mariadb:11.4"},{"php":"8.4","symfony":"8","db":"mariadb:11.4"},{"php":"8.5","symfony":"7.4","db":"mariadb:11.4"},{"php":"8.5","symfony":"8","db":"mariadb:11.4"},{"php":"8.4","symfony":"8","db":"mysql:8.4"}]}' -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "nur Frontend: kein Backend" backend=false frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'frontend/projects/demo/a.ts'
check "nur Backend: kein Frontend" backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'backend/src/A.php'
check "composer.* zählt zum Backend" backend=true frontend=false -- \
    EVENT=pull_request DRAFT=false CHANGED=$'composer.json'
check "CI-Änderung prüft beides" backend=true frontend=true -- \
    EVENT=pull_request DRAFT=false CHANGED=$'.github/workflows/ci.yml'
check "Push (nach Squash-Merge): nur Pakete" scope=packages backend=false tests=false -- EVENT=push
check "Nacht mit neuen Commits: full" scope=full backend=true frontend=true -- \
    EVENT=schedule NEW_COMMITS=true
check "Nacht ohne neue Commits: skip" scope=skip backend=false frontend=false -- \
    EVENT=schedule NEW_COMMITS=false
check "manuell: full" scope=full tests=true -- EVENT=workflow_dispatch
check "unbekanntes Ereignis: unknown" scope=unknown -- EVENT=issues
check "ohne Ereignis: unknown" scope=unknown -- X=1

if [ "$fail" -ne 0 ]; then
    exit 1
fi
echo "ci-scope-test: alles grün."
