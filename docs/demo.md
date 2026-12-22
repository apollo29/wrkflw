# Demo

Es gibt zwei Demos: die Angular-App (`frontend/projects/demo`) mit Admin-Oberfläche, Runner und
Bausteinen und die [Seiten ohne Framework](#ohne-framework) (`backend/demo/host`) mit den Web
Components.

## Angular, mit Ersatz-Backend (ohne PHP)

```bash
cd frontend && npm ci && npx ng serve demo
```

Ein Interceptor (`fake-api.ts`) beantwortet alle Aufrufe im Browser und speichert im
`localStorage`. So laufen auch die E2E-Tests in `frontend/e2e/`.

## Angular, mit echtem Backend

Voraussetzungen: PHP 8.4 mit `pdo_mysql` und `sodium`, Composer, Node 22, MariaDB.

```bash
# 1. Datenbank (Port 3307 aus docker-compose; lokal installierte MariaDB geht ebenso)
docker compose -f docker/docker-compose.yml up -d
export WF_DB_DSN='mysql:host=127.0.0.1;port=3307;dbname=workflow_demo;charset=utf8mb4' WF_DB_USER=root WF_DB_PASS=root

# 2. Schema und Beispieldaten 9.13 (ersetzt alle Daten dieser Datenbank)
cd backend && composer install && php demo/seed.php

# 3. Engine
WF_API_BOOTSTRAP=$PWD/demo/api.php WF_API_OPEN=1 php -S 127.0.0.1:8080 -t api

# 4. Demo (zweites Terminal)
cd frontend && npx ng serve demo -c echt
```

Die Datenbank muss «demo» im Namen tragen, sonst bricht der Seed ab
(`WF_DEMO_SEED_FORCE=1` setzt ihn trotzdem). Die Konfiguration `echt` lässt das
Ersatz-Backend weg und leitet `/api` an `127.0.0.1:8080` weiter (`proxy.echt.json`).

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
Server. Datenbank und Seed wie oben (Schritte 1 und 2), dann:

```bash
cd frontend && npm ci && npm run build:elements
cd ../backend && php -S 127.0.0.1:8081 demo/host/index.php   # http://127.0.0.1:8081
```

Oben auf der Seite wählst du die Person, ohne Passwort:

| Person | Kann |
| --- | --- |
| Alex (Team) | Spesen erfassen |
| Kim (Leitung) | dazu Stufe 1 freigeben |
| Robin (Finanzen) | dazu Stufe 2 freigeben |
| Sascha (Administration) | dazu Workflows und Vorlagen bearbeiten, aber nichts freigeben |

Zum Abschauen für die eigene Host-App: Import-Map und Einstellungen (`app.js`), strenge
Content-Security-Policy mit Nonce, CSRF-Schutz mit 419, Rechte je Seite und je Route
(`ApiFactory::mount()` mit Guard) und Adressen, die den Ereignissen der Elemente folgen. Die Demo
speichert hochgeladene Dateien nicht.

## Abnahme

Die Abnahme gegen das echte Backend startet beide Demos samt `php -S` selbst:

```bash
cd frontend && npx playwright test -c playwright.echt.config.ts
```
