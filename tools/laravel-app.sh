#!/usr/bin/env bash
# Frische Laravel-13-App mit der Engine aus diesem Checkout und dem Beispiel aus laravel/example (#46).
# Aufruf: tools/laravel-app.sh [--ohne-beispiel] <ordner>
# Der Ordner ist neu oder stammt von diesem Skript. In einer solchen App LÖSCHT ein weiterer Lauf alle
# Tabellen und überschreibt die Dateien des Beispiels; jeden anderen Ordner lehnt das Skript ab.
set -euo pipefail
# Es gilt nur die .env der App, nie eine Datenbank aus der Umgebung.
unset ${!DB_@}
REPO="$(cd "$(dirname "$0")/.." && pwd)"
EXAMPLE=true
if [ "${1:-}" = "--ohne-beispiel" ]; then EXAMPLE=false; shift; fi
APP="${1:?Aufruf: tools/laravel-app.sh [--ohne-beispiel] <ordner>}"

MARKER=.wrkflw-beispiel
if [ ! -f "$APP/$MARKER" ]; then
    if [ -e "$APP" ] && [ -n "$(ls -A "$APP")" ]; then
        echo "Abgebrochen: «$APP» ist nicht leer und stammt nicht von diesem Skript. Bitte einen neuen Ordner nennen." >&2
        exit 1
    fi
    composer create-project laravel/laravel "$APP" "^13.0" --no-interaction --no-progress --prefer-dist
    touch "$APP/$MARKER"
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
