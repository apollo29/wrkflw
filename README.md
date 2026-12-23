# Workflow Engine

Eingebettete Workflow-Engine als PHP-Library mit REST-API (framework-frei, Adapter für
Slim), MariaDB-Ablage und Angular-Client. Abläufe werden als Daten beschrieben und ohne Programmierung in einem
visuellen Editor gepflegt; die Engine führt sie aus, auch über Wochen, und hält fest,
was passiert ist. Hintergrundausführung über Cron + DB-Polling.

> **Status:** 4.1.1 (Tags `vX.Y.Z` und `client-vX.Y.Z` auf Branch `v4`). Umstieg:
> [von 4.0](docs/migration-v4.1.md), [von 3.x](docs/migration-v4.md), [von 2.x](docs/migration-v3.md). 3.x liegt auf Branch `v3`; 2.x
> bleibt auf `main`, bis die Coach-Admin umgestellt hat.

## Pakete

| Paket | Inhalt | Release |
| --- | --- | --- |
| `apollo29/workflow-engine` (Composer) | Engine, REST-API (Kern ohne Framework, Slim-Adapter über `suggest`), Ablage, Datenmodelle | Tag `vX.Y.Z` |
| `@apollo29/workflow-client` (npm, GitHub Packages) | Angular: Übersicht, Editor, Runner, Freigaben, Vorlagen, Datenquellen | Tag `client-vX.Y.Z` |
| `@apollo29/workflow-elements` (npm, GitHub Packages; Bundle am Release) | Web Components ohne Framework: `<wf-runner>`, `<wf-approvals>`, `<wf-approval>`, `<wf-overview>`, `<wf-templates>`, `<wf-editor>`, `<wf-instances>`, `<wf-publication-manager>`, `<wf-source-manager>`, `<wf-admin-nav>` | mit dem Client |

## Installieren

```bash
# Engine (Composer, aus dem Git-Repository)
composer config repositories.wrkflw vcs https://github.com/apollo29/wrkflw
composer require apollo29/workflow-engine:^4.1.1
```

```bash
# Client (GitHub Packages; .npmrc mit @apollo29:registry=https://npm.pkg.github.com)
npm install @apollo29/workflow-client@^4.1.1
```

Die Engine bringt Slim nicht mit (ADR 16). Wer die REST-API über Slim anbietet
(`ApiFactory`), verlangt es selbst: `composer require slim/slim:^4.14 slim/psr7:^1.7`.
In Laravel 13 meldet sich die Integration selbst an: [`docs/laravel.md`](docs/laravel.md).
Andere Hosts ohne Slim nutzen `WorkflowEngine\Api\WorkflowApi`
([Migration 3.x → 4.0](docs/migration-v4.md)).

Einbinden des Clients: [`frontend/projects/workflow-client/README.md`](frontend/projects/workflow-client/README.md).
Web Components für Hosts ohne Angular (Blade, Hotwire):
[`frontend/projects/workflow-elements/README.md`](frontend/projects/workflow-elements/README.md);
Formulare ganz ohne JavaScript: [`docs/formulare-ohne-javascript.md`](docs/formulare-ohne-javascript.md).
Verdrahten der Engine in einer Host-App: Vorlage `backend/demo/services.php` (nur im
Repository, nicht im Composer-Paket).

## Demo

```bash
cd frontend && npm ci && npx ng serve demo          # mit Ersatz-Backend im Browser
```

Mit Engine und MariaDB (Beispieldaten 9.13) und ohne Framework, nur Web Components:
[`docs/demo.md`](docs/demo.md).

## Entwickeln

```bash
# Backend
cd backend && composer install
composer test && composer stan && composer cs
bash ../tools/check-core.sh   # Kern ohne Slim (ADR 16)

# Laravel-Integration (nach `composer install` in backend/; SQLite im Speicher)
cd laravel && composer install
composer test && composer stan
WF_LARAVEL_DB=mariadb WF_LARAVEL_DB_PORT=3307 WF_LARAVEL_DB_PASS=root composer test

# MariaDB für Integrationstests (Port 3307)
docker compose -f docker/docker-compose.yml up -d --wait mariadb
WF_DB_DSN='mysql:host=127.0.0.1;port=3307;dbname=workflow_test;charset=utf8mb4' WF_DB_PASS=root composer test

# Frontend
cd frontend && npm ci         # baut auch die Web Components, die der Angular-Client braucht
npm run build:elements        # nach Änderungen an den Web Components
npm test                      # Vitest
npx ng build workflow-client && npm run api:check   # öffentliche API unverändert?
npx ng build demo
npx playwright test           # E2E gegen die Demo (Ersatz-Backend)
npx playwright test -c playwright.echt.config.ts   # E2E gegen Engine + MariaDB

# Abnahme in einer frischen Laravel-App (laravel/example), ohne JavaScript und im Browser
tools/laravel-app.sh /tmp/spesen && tools/laravel-abnahme.sh /tmp/spesen
cd frontend && WF_LARAVEL_APP=/tmp/spesen npx playwright test -c playwright.laravel.config.ts
```

Voraussetzungen: PHP 8.4 (mit `pdo_mysql`, `sodium`), Composer 2, Node 22.

## Dokumentation

- [`docs/abnahme.md`](docs/abnahme.md) — Abnahme 9.14–9.16 mit Belegen
- [`docs/migration-v3.md`](docs/migration-v3.md) — Umstieg von 2.x
- [`docs/migration-v4.1.md`](docs/migration-v4.1.md) — Umstieg von 4.0 auf 4.1
- [`docs/migration-v4.md`](docs/migration-v4.md) — Umstieg von 3.x auf 4.0
- [`docs/demo.md`](docs/demo.md) — Demo mit Ersatz- oder echtem Backend
- [`docs/laravel.md`](docs/laravel.md) — Laravel-13-Integration
- [`docs/betrieb.md`](docs/betrieb.md) — Daten und Betrieb: Inhalte verschlüsseln
- [`docs/freigaben.md`](docs/freigaben.md) — Freigaben einrichten, Beispiel «Formular mit Freigabe»
- [`docs/aufgaben.md`](docs/aufgaben.md) — Schritt mit mehreren gleichzeitig offenen Aufgaben
- [`docs/editor-vorgaben.md`](docs/editor-vorgaben.md) — Aktionen abschalten, Rollen vorgeben, nur Entwürfe, nur ansehen
- [`docs/veroeffentlichen.md`](docs/veroeffentlichen.md) — Eine Version veröffentlichen
- [`docs/schritt-ui.md`](docs/schritt-ui.md) — Vertrag der Schritt-UI für Oberflächen (JSON Schema)
- [`docs/formulare-ohne-javascript.md`](docs/formulare-ohne-javascript.md) — Formulare in PHP, ohne JavaScript
- [`docs/openapi.yaml`](docs/openapi.yaml) — HTTP-API
- [`PLAN.md`](PLAN.md) — Phasen des Neubaus
- [`CLAUDE.md`](CLAUDE.md) — Konventionen
- [`docs/adr/`](docs/adr/) — Architekturentscheide
- [`CHANGELOG.md`](CHANGELOG.md)

## Lizenz

MIT
