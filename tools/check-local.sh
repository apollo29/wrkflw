#!/usr/bin/env bash
# Lokale Prüfung vor dem PR (Issue #49): CS, PHPStan, PHPUnit, Kern ohne Slim (#42) und
# Frontend-Build.
# Aufruf: tools/check-local.sh [--ohne-frontend]
# Die MariaDB-Integrationstests laufen nur, wenn WF_DB_DSN gesetzt ist (siehe .env.example).
set -euo pipefail
cd "$(dirname "$0")/.."

echo "== Scope-Test =="
bash tests/ci-scope-test.sh

echo "== Backend: Code-Style =="
(cd backend && composer cs)
echo "== Backend: PHPStan =="
(cd backend && composer stan)
echo "== Backend: PHPUnit =="
(cd backend && composer test)
if [ -d laravel/vendor ]; then
    echo "== Laravel-Paket: PHPStan und PHPUnit =="
    (cd laravel && composer stan && composer test)
else
    echo "== Laravel-Paket: übersprungen, zuerst (cd laravel && composer install) =="
fi
echo "== Backend: Kern ohne Slim =="
bash tools/check-core.sh

if [ "${1:-}" != "--ohne-frontend" ]; then
    echo "== Frontend: Build =="
    (cd frontend && npm ci && npm run check:laravel && npx ng build workflow-client && npm run api:check && npx ng build demo)
fi
echo "Lokale Prüfung grün."
