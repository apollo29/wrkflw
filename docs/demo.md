# Demo

Es gibt zwei Demos: die Angular-App (`frontend/projects/demo`) mit Admin-Oberfläche, Runner und
Bausteinen und die [Seiten ohne Framework](#ohne-framework) (`backend/demo/host`) mit den Web
Components.

> **Nur für die Entwicklung.** Beide Demos laufen ohne echte Anmeldung. Nie so betreiben, dass andere
> sie erreichen; die Befehle unten binden deshalb an `127.0.0.1`.

## Angular, mit Ersatz-Backend (ohne PHP)

```bash
cd frontend && npm ci && npx ng serve demo
```

Ein Interceptor (`fake-api.ts`) beantwortet alle Aufrufe im Browser und speichert im
`localStorage`. So laufen auch die E2E-Tests in `frontend/e2e/`.

Oben wählst du eine Person. Für `/freigaben` liegen drei eingereichte Spesen bereit: Kim (Leitung) gibt Stufe 1
frei, Robin (Finanzen) Stufe 2; eine davon hat Kim selbst eingereicht. «Ohne Anmeldung» sieht alles übrige.

## Angular, mit echtem Backend

Voraussetzungen: PHP 8.4 mit `pdo_mysql` und `sodium`, Composer, Node 22, Docker (oder eine eigene
MariaDB). Jeder Block beginnt im Wurzelverzeichnis des Repos.

```bash
# 1. Datenbank auf Port 3307, mit der leeren Datenbank workflow_demo
docker compose -f docker/docker-compose.yml up -d --wait mariadb
export WF_DB_DSN='mysql:host=127.0.0.1;port=3307;dbname=workflow_demo;charset=utf8mb4' WF_DB_USER=root WF_DB_PASS=root

# 2. Schema und Beispieldaten 9.13 (ersetzt alle Daten dieser Datenbank)
cd backend && composer install && php demo/seed.php

# 3. Engine
WF_API_BOOTSTRAP=$PWD/demo/api.php WF_API_OPEN=1 php -S 127.0.0.1:8080 -t api

```

```bash
# 4. Demo, in einem zweiten Terminal: http://localhost:4200
cd frontend && npm ci && npx ng serve demo -c echt
```

Die Datenbanken entstehen beim ersten Start mit leerem Volume. Meldet der Seed «Unknown database», ist
das Volume älter oder die MariaDB eine eigene; dann einmal `CREATE DATABASE workflow_demo` ausführen
(im Container: `docker exec wrkflw-mariadb mariadb -uroot -proot -e 'CREATE DATABASE workflow_demo'`).

Die Datenbank muss «demo» im Namen tragen, sonst bricht der Seed ab
(`WF_DEMO_SEED_FORCE=1` setzt ihn trotzdem). Die Konfiguration `echt` lässt das
Ersatz-Backend weg und leitet `/api` an `127.0.0.1:8080` weiter (`proxy.echt.json`).

Die gewählte Person geht als Header `X-Demo-Person` an `demo/api.php`. Das ist keine Anmeldung: Jede Anfrage
kann jede Person nennen. Die Admin-Seiten brauchen «Ohne Anmeldung». Um etwas zum Freigeben zu haben, unter
«Durchspielen» den Ablauf `spesen` einreichen.

**Was die Demo-Host-App (`backend/demo/services.php`) verdrahtet:**
- Ablage, Vorlagen und Datenquellen in MariaDB
- Datenmodell `antrag` auf der Tabelle `demo_antraege`
- Ablauf `spesen` mit zwei Freigaben (Rollen `leitung` und `finanzen`)
- Aktionen `send_email`, `check_data`, `write_data`, `start_workflow`
- Datei-Prüfung `pdf_max_5mb`
- Mails landen als JSON-Zeilen in `WF_DEMO_MAIL_LOG` (Standard
  `/tmp/wrkflw-demo-mails.jsonl`).

Wartende Timer weckt `bin/run-workflows.php` (siehe `docs/crontab.example`); die Demo
braucht das für die Abnahme nicht.

## Ohne Framework

Eine kleine Host-App in PHP, wie sie auch in Blade stehen könnte: Seiten, API und Bundles aus einem
Server. Voraussetzungen wie oben.

```bash
docker compose -f docker/docker-compose.yml up -d --wait mariadb
export WF_DB_DSN='mysql:host=127.0.0.1;port=3307;dbname=workflow_demo;charset=utf8mb4' WF_DB_USER=root WF_DB_PASS=root

cd frontend && npm ci && npm run build:elements
cd ../backend && composer install && php demo/seed.php
php -S 127.0.0.1:8081 demo/host/index.php   # http://127.0.0.1:8081
```

Oben auf der Seite wählst du die Person, ohne Passwort:

| Person | Kann |
| --- | --- |
| Alex (Team) | Spesen erfassen |
| Kim (Leitung) | dazu Stufe 1 freigeben |
| Robin (Finanzen) | dazu Stufe 2 freigeben |
| Sascha (Administration) | dazu die ganze Verwaltung: Workflows, Instanzen, Vorlagen, Veröffentlichungen und Datenquellen; aber nichts freigeben |

Zum Abschauen für die eigene Host-App: Import-Map und Einstellungen (`app.js`), strenge
Content-Security-Policy mit Nonce, CSRF-Schutz mit 419, Rechte je Seite und je Route
(`ApiFactory::mount()` mit Guard) und Adressen, die den Ereignissen der Elemente folgen. Die Seiten der
Verwaltung verbindet `<wf-admin-nav>`; jede bleibt eine eigene Seite der Host-App.

«Ohne JavaScript erfassen» öffnet denselben Ablauf als gewöhnliches Formular (`/formular/{id}`, mit
[`StepForms`](formulare-ohne-javascript.md)). Auch wer `/durchlauf/{id}` ohne JavaScript öffnet, findet
den Link dorthin. Freigaben und Verwaltung brauchen JavaScript.

**Wem gehört ein Durchlauf?** Das prüft die Engine nicht, es ist Sache des Hosts. Ohne diese Prüfung kann
jede angemeldete Person mit der ID ein fremdes offenes Formular lesen, samt heiklen Werten, und
absenden. Die Demo merkt sich die Person beim Start (`subjectType`, `subjectId`) und antwortet auf
fremde Durchläufe mit 404, auf der Seite und in der API, auch für die Administration. Wer freigibt,
braucht den Durchlauf nicht: `/approvals` prüft die Rolle selbst.

Für den echten Betrieb fehlen der Demo unter anderem eine Anmeldung, HTTPS mit `Secure`-Cookie und
eine Ablage für Dateien; hochgeladene speichert sie nicht.

## Abnahme

Die Abnahme gegen das echte Backend startet beide Demos samt `php -S` selbst:

```bash
cd frontend && npx playwright test -c playwright.echt.config.ts
```
