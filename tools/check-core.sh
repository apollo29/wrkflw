#!/usr/bin/env bash
# Kern ohne Slim (#42, ADR 16): Der Kern installiert und testet sich ohne slim/* und ohne
# PSR-7. Arbeitet auf einer Kopie von backend/ (samt vendor/), des Leitfadens und docs/schema/ (Vertrag der
# Schritt-UI, von Tests gelesen), entfernt dort slim/* und prüft dann:
#   1. das veröffentlichte Paket (composer.json im Wurzelverzeichnis) verlangt kein slim/*
#       und enthält Engine, API und Skripte, aber nicht die Demo (.gitattributes);
#   2. nach dem Entfernen ist weder slim/* noch psr/http-* installiert;
#   3. ausserhalb des HTTP-Adapters nutzt kein Code Slim oder PSR-7;
#   3b. von Laravel kommt nur, was illuminate/database braucht (#43, ADR 17): keine
#       laravel/framework, keine weiteren illuminate/*-Pakete;
#   4. PHPStan (Level max) über den Kern: phpstan-core.neon;
#   5. PHPUnit über den Kern: phpunit-core.xml (Integrationstests nur mit WF_DB_DSN).
# Voraussetzung: `composer install` in backend/ ist gelaufen. Entfernen braucht kein Netz.
# Aufruf: tools/check-core.sh
set -euo pipefail
cd "$(dirname "$0")/.."
ROOT="$(pwd)"

if [ ! -f backend/vendor/autoload.php ]; then
    echo "backend/vendor fehlt: zuerst (cd backend && composer install)." >&2
    exit 1
fi

echo "== Kern ohne Slim: Paket =="
php -r '
$c = json_decode(file_get_contents($argv[1]), true, 512, JSON_THROW_ON_ERROR);
$bad = array_filter(array_keys($c["require"] ?? []), static fn (string $p): bool => str_starts_with($p, "slim/") || str_starts_with($p, "psr/http-"));
if ($bad !== []) { fwrite(STDERR, "composer.json verlangt: " . implode(", ", $bad) . "\n"); exit(1); }
echo "composer.json verlangt kein slim/* und kein PSR-7.\n";
' "$ROOT/composer.json"
# Composer lädt dasselbe Archiv, das `git archive` baut; es gilt der letzte Commit.
ARCHIVE="$(git archive HEAD | tar -t)"
for path in backend/src/Engine/WorkflowEngine.php backend/api/index.php backend/bin/run-workflows.php composer.json \
    laravel/src/WrkflwServiceProvider.php laravel/config/wrkflw.php; do
    if ! grep -qx "$path" <<<"$ARCHIVE"; then
        echo "Im Paket fehlt ${path}." >&2
        exit 1
    fi
done
if grep '^backend/demo/' <<<"$ARCHIVE"; then
    echo "Die Demo steckt im Paket (siehe oben); .gitattributes prüfen." >&2
    exit 1
fi
if grep '^laravel/\(tests\|composer\)' <<<"$ARCHIVE"; then
    echo "Tests des Laravel-Pakets stecken im Paket (siehe oben); .gitattributes prüfen." >&2
    exit 1
fi
echo "Das Archiv enthält Engine, API und Skripte, nicht die Demo."

WORK="$(mktemp -d)"
trap 'rm -rf "$WORK"' EXIT
mkdir -p "$WORK/backend" "$WORK/docs"
cp -R docs/schema "$WORK/docs/schema"
# Der Integrationstest führt die Abfrage aus dem Leitfaden aus.
cp docs/migration-v4.md "$WORK/docs/"
tar -C backend --exclude=./.phpstan.cache --exclude=./.phpunit.cache --exclude=./.phpstan-core.cache \
    --exclude=./.phpunit-core.cache -cf - . | tar -C "$WORK/backend" -xf -
cd "$WORK/backend"

echo "== Kern ohne Slim: slim/* entfernen =="
composer remove --dev slim/slim slim/psr7 --no-interaction --no-progress --no-audit
if composer show --name-only | grep -E '^(slim/|psr/http-)'; then
    echo "Nach dem Entfernen sind noch slim/* oder psr/http-* installiert (siehe oben)." >&2
    exit 1
fi

echo "== Kern ohne Slim: nur illuminate/database aus Laravel =="
# Was illuminate/database (Query- und Schema-Builder, Capsule) selbst verlangt.
ALLOWED_LARAVEL='^(illuminate/(collections|conditionable|container|contracts|database|macroable|reflection|support)|laravel/serializable-closure)$'
EXTRA="$(composer show --name-only | grep -E '^(laravel|illuminate)/' | grep -vE "$ALLOWED_LARAVEL" || true)"
if [ -n "$EXTRA" ]; then
    echo "Mehr von Laravel installiert als für illuminate/database nötig:" >&2
    echo "$EXTRA" >&2
    exit 1
fi
composer show --name-only | grep -E '^(laravel|illuminate)/' | tr '\n' ' '
echo

echo "== Kern ohne Slim: Abhängigkeiten im Code =="
LEAKS="$(grep -rlE 'Slim\\|Psr\\Http\\' src --include='*.php' | grep -vE '^src/Http/' || true)"
if [ -n "$LEAKS" ]; then
    echo "Slim oder PSR-7 ausserhalb von src/Http:" >&2
    echo "$LEAKS" >&2
    exit 1
fi

# Der Kern kennt das Laravel-Paket nicht (ADR 20), auch nicht dessen Klassen aus Laravel.
LEAKS="$(grep -rhoE 'WorkflowEngine\\Laravel|Illuminate\\[A-Za-z]+' src --include='*.php' | grep -vE '\\Database$' | sort -u || true)"
if [ -n "$LEAKS" ]; then
    echo "Laravel ausserhalb von illuminate/database im Kern:" >&2
    echo "$LEAKS" >&2
    exit 1
fi

echo "== Kern ohne Slim: PHPStan =="
vendor/bin/phpstan analyse -c phpstan-core.neon --memory-limit=1G --no-progress

echo "== Kern ohne Slim: PHPUnit =="
vendor/bin/phpunit -c phpunit-core.xml

echo "Kern ohne Slim grün."
