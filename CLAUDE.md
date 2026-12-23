# CLAUDE.md — Workflow Engine

Dauerhafte Konventionen für dieses Repo. Kein Ausführungsplan (der steht in `PLAN.md`).
Claude liest diese Datei zu Beginn jeder Session.

## Wo dieser Code lebt (IMPORTANT)

Engine, Client und Web Components leben **hier**, in `apollo29/wrkflw`, eigenständig, mit Demo-App und
eigener CI. Je Hauptversion ein Branch: `v4` (4.x, aktuell), `v3` (3.x, der Neubau) und `main` (2.x). Die
Coach-Admin (`fclaenggasse/coach-admin`, git subtree unter `packages/wrkflw/`) ist noch auf 2.x.

- Fachliche Grundlage: `docs/wrkflw-anforderungen.md` in coach-admin (F-, Q-, E-Nummern).
- Visuelle Vorgabe: Design-Canvas «wrkflw Editor» (Link in `PLAN.md`).
- Code aus `main` (2.x) wird gezielt übernommen: `git show main:<pfad>`, dann anpassen.
- Releases nur über Tags `vX.Y.Z` (Engine samt Laravel-Integration, Composer) und `client-vX.Y.Z` (npm: Client
  und Web Components in derselben Version). Anleitung: `docs/veroeffentlichen.md`.

## Was das Projekt ist

Eingebettete Workflow-Engine als PHP-Library. Eine **Definition** (JSON, versioniert) ist
ein Graph aus **Steps** und **Transitions**; eine **Instanz** ist ein laufender Durchlauf
mit eigenem Kontext. Steps sind `automatic`, `interactive`, `timer`, `approval` oder `tasks`. Daten der
Host-App erreicht die Engine nur über **Datenmodelle** (Persistenz: Datenbank, REST-API,
Arbeitsspeicher oder eigene der Host-App).

## Stack

- PHP ≥ 8.4, Symfony ExpressionLanguage und HttpClient 7.4 oder 8, libsodium
- Adapter: Slim 4 (freiwillig, ADR 16), Laravel ≥ 13 (ADR 20)
- MariaDB ≥ 10.6 / MySQL ≥ 8.4 / SQLite (Definitionen & Kontext als JSON), Zugriff über
  den Query- und Schema-Builder von `illuminate/database`, nie über Roh-SQL (ADR 17)
- Web Components mit Lit 3 (ADR 19); Angular ≥ 22.2 als Rahmen, zoneless, standalone Components, Signals;
  TipTap 3 für den HTML-Editor
- Eigenes CSS mit Custom Properties `--wfb-*` und 12er-Raster (Container Queries), kein CSS-Framework
- Hintergrund: Cron + DB-Polling, **keine** Message-Queue

## Architektur-Grenzen (IMPORTANT)

- **YOU MUST** die Engine frei von Host-App-Abhängigkeiten halten. Die Engine definiert
  Ports (Interfaces in `backend/src/Contracts/`); die Host-App liefert Adapter.
- **NEVER** `eval()` oder direkte Ausführung von Ausdrücken — Bedingungen laufen
  ausschliesslich über den `ExpressionEvaluatorInterface`.
- Datenzugriff der Engine nur über Datenmodelle, nie direkt auf App-Tabellen.
- **NEVER** Slim oder PSR-7 ausserhalb von `backend/src/Http`: Regeln der REST-API
  (Zugriff, Eingaben, Fehlerformat) gehören in die Anwendungsschicht `backend/src/Api`,
  der Adapter übersetzt nur (ADR 16).
- Zugangsdaten nie in Definitionen, Logs, Verlauf oder API-Antworten.

## Code-Konventionen

- PHP: immer `declare(strict_types=1);`, PSR-12 (php-cs-fixer), PHPStan Level max,
  sprechende Exceptions in `WorkflowEngine\Exception`, Value-Objects `readonly`.
- Bezeichner englisch; Kommentare, Doku und ADRs deutsch.
- Oberfläche deutsch, aber jeder Text über den Nachrichtenkatalog (`WF_MESSAGES`), nie
  fest im Template.
- Farben, Abstände, Radien nur über Tokens; Spaltenbreiten nur über das 12er-Raster.

## Build- & Testbefehle

- Backend (`cd backend`): `composer install`, `composer test`, `composer stan`,
  `composer cs` / `composer cs:fix`
- Laravel-Paket (`cd laravel`, ADR 20): `composer install`, `composer test`, `composer stan`; den Stil
  prüft `composer cs` in `backend/` mit
- MariaDB für Integrationstests: `docker compose -f docker/docker-compose.yml up -d`,
  dann `WF_DB_DSN=…` setzen (siehe `.env.example`); ohne Docker geht SQLite
  (`WF_DB_DSN=sqlite:/tmp/wf_test.db`), einzelne Tests verlangen MariaDB/MySQL
- Alles vor dem PR: `tools/check-local.sh` (CS, PHPStan, PHPUnit, Kern ohne Slim,
  Frontend-Build; `--ohne-frontend` lässt den Build aus). Scope-Test der CI:
  `bash tests/ci-scope-test.sh`. Kern ohne Slim allein: `tools/check-core.sh` (ADR 16)
- Frontend (`cd frontend`): `npm ci`, `npm test` (Vitest), `npx ng build workflow-client`,
  `npm run api:check` (öffentliche API des Clients), `npm run build:elements` (Web Components,
  ADR 19; `npm ci` baut sie mit, nach Änderungen daran nötig, denn der Client liest `dist/`),
  `npx ng build demo`, `npx playwright test` (E2E; lokales Chromium per `PW_CHROMIUM_PATH`)

## Test-Erwartungen (IMPORTANT)

- **YOU MUST** für Engine-Logik die Tests **vor** der Implementierung schreiben.
- Engine-Unit-Tests nutzen In-Memory-Fakes (`backend/tests/Support/`).
- Persistenz wird mit Integrationstests gegen echtes MariaDB geprüft.
- Die Abnahme 9.15/9.16 läuft als Playwright-Suite in `frontend/e2e/`.
- Eine Phase aus `PLAN.md` ist erst fertig, wenn Backend (`test`, `stan`, `cs`) und
  Frontend (`npm test`, Builds, E2E) grün sind.

## Workflow-Gewohnheiten

- **CI-Budget:** auf einem Branch entwickeln (Pushes ohne PR lösen keine CI aus); den PR erst
  öffnen, wenn die Arbeit fertig ist, direkt als «ready for review» (Entwürfe laufen nur im
  kleinen Scope `fast`). Zusammengehörige Arbeit in einen PR, reine Doku getrennt (läuft dann
  kaum). Vor dem PR lokal `tools/check-local.sh` ausführen. Scope-Regeln und Branch-Schutz:
  `docs/branch-protection.md`.
- Pro `PLAN.md`-Phase eine Session; Plan zeigen, dann ausführen.
- Am Ende jeder Phase ein Commit (Conventional Commits) und ein `CHANGELOG.md`-Eintrag.
- Architekturentscheide als ADR in `docs/adr/`.
- Bei Unsicherheit: zuerst Anforderungen und `PLAN.md` lesen, dann fragen, statt zu raten.

## Projektlayout

```
backend/   src/{Contracts,Definition,Instance,Engine,Approval,Task,Action,Model,Persistence,Rest,Security,Trigger,Api,Form,Http,Privacy,Publication,Exception}
           bin/  tests/{Unit,Integration,Support,Fixtures}
laravel/   src/  config/  database/migrations/  tests/      Laravel-Integration
frontend/  projects/workflow-client/  projects/workflow-elements/  projects/demo/  e2e/
docker/    docker-compose.yml
docs/      adr/  schema/  schritt-ui.md  formulare-ohne-javascript.md  migration-v3.md  migration-v4.md  migration-v4.1.md  freigaben.md  aufgaben.md  betrieb.md  editor-vorgaben.md  veroeffentlichen.md  branch-protection.md  laravel.md  crontab.example  openapi.yaml
tools/     ci-scope.sh  check-local.sh  check-core.sh        tests/  ci-scope-test.sh
```
