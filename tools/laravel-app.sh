#!/usr/bin/env bash
# Frische Laravel-13-App mit der Engine aus diesem Checkout und dem Beispiel aus laravel/example (#46).
# Aufruf: tools/laravel-app.sh [--ohne-beispiel] <ordner>
# Steht im Ordner schon eine App mit der Engine, kommt nur das Beispiel dazu.
set -euo pipefail
REPO="$(cd "$(dirname "$0")/.." && pwd)"
EXAMPLE=true
if [ "${1:-}" = "--ohne-beispiel" ]; then EXAMPLE=false; shift; fi
APP="${1:?Aufruf: tools/laravel-app.sh [--ohne-beispiel] <ordner>}"

if [ ! -f "$APP/artisan" ]; then
    composer create-project laravel/laravel "$APP" "^13.0" --no-interaction --no-progress --prefer-dist
fi
cd "$APP"
if [ ! -d vendor/apollo29/workflow-engine ]; then
    # Ohne vendor/ und node_modules/ des Checkouts, die Composer sonst mitkopierte. `export-ignore`
    # aus .gitattributes wendet Composer selbst an, wie beim echten Paket.
    mkdir -p packages/workflow-engine
    (cd "$REPO" && git ls-files -z --cached --others --exclude-standard --deduplicate | tar --null -T - --ignore-failed-read -cf -) | tar -xf - -C packages/workflow-engine
    composer config repositories.wrkflw '{"type":"path","url":"packages/workflow-engine","options":{"symlink":false,"versions":{"apollo29/workflow-engine":"3.99.0"}}}'
    composer require apollo29/workflow-engine:3.99.0 --no-interaction --no-progress -W
fi
if [ "$EXAMPLE" = false ]; then exit 0; fi

php artisan optimize:clear
cp -R "$REPO"/laravel/example/{app,config,database,resources,routes} .
php artisan migrate:fresh --force --seed
php artisan vendor:publish --tag=wrkflw-assets --force
php artisan optimize
