# Workflow Engine

Eingebettete Workflow-Engine als PHP-Library, mit Slim-REST-API, MariaDB-Persistenz
(JSON) und Angular-Client. Hintergrundausführung über Cron + DB-Polling, Integration in
die Host-App über klar definierte PHP-Interfaces (Dependency Inversion).

> **Wo entwickelt wird.** Die aktive Entwicklung läuft im Repo
> [fclaenggasse/coach-admin](https://github.com/fclaenggasse/coach-admin) unter
> `packages/wrkflw/` — dort liegt dieses Repo als **git subtree**, damit Engine und
> Host-App in einem Commit geändert werden können. Dieses Repo bleibt die
> veröffentlichte, eigenständige Library: Änderungen kommen per `git subtree push`
> hier an, Releases laufen unverändert über die Tags `vX.Y.Z` (PHP-Engine) und
> `client-vX.Y.Z` (npm-Client).
>
> Für eigenständige Arbeit an der Library ist dieses Repo weiterhin voll nutzbar
> (`composer install`, `cd frontend && npm ci`) — siehe «Tests & Qualität».

## Kernidee

Eine **Definition** (Template, versioniert) beschreibt einen gerichteten Graphen aus
**Steps** und **Transitions**. Eine **Instanz** ist ein laufender Durchlauf mit eigenem
Zustand (aktueller Step, Kontext, Status). Die Trennung ist bewusst: laufende Instanzen
bleiben stabil, auch wenn die Definition weiterentwickelt wird.

Engine-Step-Typen:

| Typ | Verhalten |
|-----|-----------|
| `automatic` | läuft im Hintergrund durch (führt eine Action aus, wertet dann Transitionen aus) |
| `interactive` | hält an und wartet auf ein Frontend-Event (führt den Benutzer) |
| `timer` | wartet bis zu einem Zeitpunkt; der Cron-Runner weckt die Instanz auf |

Damit deckt dasselbe Modell Hintergrund-Abläufe **und** benutzergeführte Abläufe ab.
Der visuelle Builder bietet darüber hinaus drei **Schritt-Karten als Komfort** an, die
intern automatische Schritte mit einer eingebauten Action sind: **Workflow**
(`start_workflow`), **Datencheck** (`check_data`) und **Daten schreiben**
(`write_data`).

## Eingebaute Actions

Automatische Schritte führen eine Action aus (Schlüssel in der `ActionRegistry`).
Mitgeliefert:

| Action | Zweck | Wichtige Config |
|--------|-------|-----------------|
| `send_email` | E-Mail versenden | `to`, `from` (leer = Standard-Mailbox), `cc`, `bcc`, `subject`, `body` (HTML); optional `templateId` (eine Vorlage überschreibt Betreff + Inhalt) |
| `start_workflow` | einen anderen Workflow **verknüpfen** | `workflowId`; `waitForCompletion` (true = Eltern wartet auf das Kind, dann Ergebnis unter `subWorkflow`; false = feuer-und-vergiss, ID unter `startedWorkflow`) |
| `check_data` | einen **Wert aus einer Tabelle** lesen | `entity`, `id` (mit `{{platzhalter}}`), `field`, `as` (Kontext-Key); schreibt `<as>` und `<as>Found` — der Vergleich läuft danach über die Übergangs-Bedingung |
| `write_data` | Werte **in eine Tabelle** schreiben | `entity`, `id` (mit `{{platzhalter}}`), `values` (Spalte => Wert, Wert mit `{{platzhalter}}`), `as` (Default `written`); schreibt `<as>` (ob geschrieben wurde) und `<as>Count`. Nur verfügbar, wenn die Host-App `DataWriterInterface` bindet |

Ein Eintrag in `values` darf statt eines Wertes auch eine **Bedingung** tragen:

```jsonc
"values": {
  "kodex_datum":  "{{now}}",
  "kodex_status": {
    "wert":  "unterzeichnet",
    "wenn":  "context['kodex_gelesen'] == true",
    "sonst": ""          // weglassen = Spalte bleibt unberührt
  }
}
```

`wenn` ist dieselbe Sprache und derselbe Geltungsbereich wie bei den
Übergangs-Bedingungen (`context[...]`, `now`) — ein Ausdruck bedeutet an beiden
Stellen dasselbe. Fehlt `sonst`, wird die Spalte im anderen Fall **gar nicht
angefasst**: «auf leer setzen» und «stehen lassen» sind verschiedene Dinge, und
beides kommt vor. Benutzt eine Definition `wenn` und bindet die Host-App keinen
`ExpressionEvaluatorInterface`, wirft die Aktion — eine ignorierte Bedingung
schriebe, wo gerade nicht geschrieben werden sollte.

In `write_data` gibt es neben den Kontext-Schlüsseln **eingebaute** Platzhalter
für die Uhr: `{{now}}` (Datum, ISO — `2026-10-25`), gleichbedeutend
`{{now.ymd}}` und `{{now.date}}`, dazu `{{now.datetime}}` und `{{now.year}}`. «Setze das Datum auf heute» ist der Normalfall eines
Schreib-Schritts, und ohne eingebaute Uhr müsste der Wert von aussen in den
Kontext kommen — bei einem Ablauf, der durch einen Timer weiterläuft, wäre das
der Zeitpunkt des *Starts*. `now` ist in den Übergangs-Bedingungen bereits ein
eingebauter Name; dass er hier dasselbe bedeutet, ist Absicht, und ein
Kontext-Schlüssel gleichen Namens wird verdeckt.

`write_data` ändert **einen** Datensatz. Mit `anlegen: true` entsteht er, wenn es
ihn noch nicht gibt — im Builder eine Checkbox am Schritt, Vorgabe aus; der Host
darf trotzdem ablehnen, denn nicht jede Tabelle lässt sich aus ID und ein paar
Werten sinnvoll füllen. Gelöscht wird nie, und `where` gibt es nicht — ein Tippfehler in einer Definition soll höchstens eine Zeile
treffen. Welche Entität und welche Spalte überhaupt beschreibbar ist, entscheidet
allein die Host-App; eine Spalte, die ihr Schreib-Katalog nicht nennt, steht im Editor
nicht zur Wahl und wird auch nicht geschrieben. `<as> == false` ist dabei eine
**Antwort** (nichts geschrieben, etwa weil es den Datensatz nicht gibt), auf die eine
Übergangs-Bedingung verzweigen kann — kein Abbruch.

Eigene Actions implementieren `ActionInterface`; für Editor-Felder zusätzlich optional
`ConfigurableActionInterface` (`configSchema()`), dann erscheinen sie im Action-Katalog
(`GET /actions`).

## Architektur (Ports & Adapters)

Die Engine kennt die Host-App nicht. Sie definiert **Ports** (Interfaces), die die
Host-App als **Adapter** implementiert:

- `DataProviderInterface` – Zugriff auf die Datenstruktur der App (Bedingungen, Trigger, `check_data`)
- `DataCatalogInterface` – Katalog abfragbarer Tabellen/Felder (für die Editor-Dropdowns des Datencheck)
- `DataWriterInterface` – **Schreiben** in die Datenstruktur der App (`write_data`); ein eigener Port, weil Lesen und Schreiben nicht dieselbe Erlaubnis sind. Ohne Bindung gibt es die Aktion nicht
- `DataWriteCatalogInterface` – Katalog **beschreibbarer** Tabellen/Felder (für die Dropdowns des Schreib-Schritts); bewusst eine engere Liste als der Lese-Katalog
- `MailerInterface` – E-Mail-Versand; erhält ein `EmailMessage`-Wertobjekt (to/from/cc/bcc/subject/body/vars)
- `ActionInterface` (+ optional `ConfigurableActionInterface`) – eigene Aktionen
- `ExpressionEvaluatorInterface` – Auswertung der Bedingungen (Default: Symfony ExpressionLanguage)
- `WorkflowRepositoryInterface` – Persistenz von Definitionen/Instanzen (Default: `PdoWorkflowRepository`)
- `TemplateRepositoryInterface` – wiederverwendbare Vorlagen (Default: `PdoTemplateRepository`, Tabelle `wf_template`)
- `WorkflowStarterInterface` – von der Engine implementiert; erlaubt `start_workflow`, weitere Workflows zu starten
- `TriggerInterface` – datengetriebene Start-Trigger, vom Cron-Runner gepollt

```
                ┌─────────────────────────────────────────┐
   API / Cron   │              WorkflowEngine               │
   ────────────▶│  start() · advance() · handleEvent()      │
                └───────┬───────────────┬──────────────┬────┘
                        │               │              │
                  Repository       ActionRegistry   Evaluator
                   (MariaDB)      (send_email,        (Symfony)
                                   start_workflow,
                                   check_data, …)
                        ▲               ▲
                        └─ Adapter der Host-App (DataProvider, Mailer, Katalog) ┘
```

## Workflow-Status (Lebenszyklus)

Jede Definition hat einen Status: **aktiv**, **inaktiv** oder **entwurf**.

- **aktiv:** Speichern legt eine **neue Version** an (wird ausgeliefert/getriggert).
- **inaktiv / entwurf:** Speichern legt **keine neue Version** an (die aktuelle Version
  wird in-place überschrieben) und die Definition wird **nicht** gestartet/getriggert.

Technisch markiert `active=1` die aktuelle (editierbare) Version; ausgeliefert wird nur
`active=1 AND status='active'`. Laufende Instanzen sind an ihre Version gebunden und
bleiben unberührt.

## Vorlagen (Templates)

Wiederverwendbare Vorlagen (Tabelle `wf_template`) mit einem Typ:

- **`email`** – Betreff + HTML-Body; von `send_email` über `templateId` referenziert.
- **`page`** – HTML-Seiteninhalt; von einem **interaktiven** Schritt über `ui.templateId`
  referenziert und vom Runner oberhalb der Felder gerendert.

Beide werden im selben WYSIWYG-Editor (`wf-html-editor`) mit `{{platzhalter}}` aus dem
Kontext gepflegt. API: `GET /templates?type=email|page`, `GET/POST/DELETE /templates/{id}`,
`GET /templates/{id}/usage` (welche Schritte referenzieren die Vorlage).

## Bedingungen (`when`)

Transitionen nutzen Ausdrücke der Symfony ExpressionLanguage. Der Scope enthält
`context` (die Instanz-Variablen) und `now` (Unix-Timestamp):

```
context['status'] == 'approved'
context['amount'] > 1000 and context['vip']
context['orderStatus'] == 'paid'        # z. B. Ergebnis eines check_data-Schritts
context['lastSeen'] < now - days(30)
```

**Sandbox:** Der `SymfonyExpressionEvaluator` läuft ohne eingebaute Funktionen – auch das
standardmäßige `constant()` ist deaktiviert, beliebige PHP-Funktionen sind nicht
erreichbar. Freigegeben sind nur die Zeitfunktionen `days(n)`, `hours(n)`, `minutes(n)`
(liefern Sekunden) sowie Funktionen, die die Host-App ausdrücklich übergibt
(`new SymfonyExpressionEvaluator([$ownFunction])`). Fehlende Kontext-Keys werten zu `null`
aus (kein Fehler); ungültige Ausdrücke werfen eine `ExpressionException` statt eines Fatals.

## Setup

```bash
cd backend
composer install

# MariaDB starten (Docker) — Port 3307, damit ein lokales MySQL auf 3306 nicht kollidiert:
docker compose -f ../docker/docker-compose.yml up -d

# Schema + inkrementelle Migrationen anwenden (idempotent):
DB_HOST=127.0.0.1 DB_PORT=3307 DB_USER=root DB_PASS=root DB_NAME=workflow php bin/migrate.php
```

`schema.sql` läuft bei einem frischen DB-Volume automatisch als Docker-Init-Skript;
`bin/migrate.php` wendet danach `migrations/*.sql` an und zieht so **bestehende**
Datenbanken (fehlende Tabellen/Spalten) nach.

Beispiele einspielen (Definitionen & Vorlagen):

```bash
php bin/seed-template.php   examples/welcome-page.template.json   # 'page'-Vorlage
php bin/seed-definition.php examples/onboarding.json
php bin/seed-definition.php examples/newsletter.json              # Seitenvorlage + verknüpfter Workflow
php bin/seed-demo-data.php                                        # Test-Tabellen orders/users/invoices
php bin/seed-definition.php examples/order-check.json             # Datencheck-Beispiel
```

Cron (jede Minute) für Timer & datengetriebene Trigger:

```
* * * * * php /pfad/backend/bin/run-workflows.php >> /var/log/wf.log 2>&1
```

## Demo starten

Den kompletten Stack (MariaDB → Migrationen/Seed → REST-API → Angular-Demo) startet ein
Skript:

```bash
bash scripts/demo.sh
# -> http://localhost:4200  (API über Dev-Proxy auf http://127.0.0.1:8080)
```

Voraussetzungen: Docker, PHP, Node. Strg-C stoppt API und MariaDB wieder. Die Demo hat
drei Tabs:

- **Runner** – Workflow aus der Liste wählen, Start-Kontext (JSON) bearbeiten und starten.
  Beispiele: `onboarding`, `newsletter` (Seitenvorlage + verknüpfter Onboarding-Workflow),
  `ordercheck` (Datencheck über die `orders`-Tabelle — `orderId=1` ist *paid*, `orderId=2`
  *pending*).
- **Editor** – visueller Builder: Schritt-Karten (Automatisch/Interaktiv/Timer/Workflow/
  Datencheck), Bedingungs-Assistent, Status (Aktiv/Entwurf/Inaktiv), Visuell/JSON-Umschalter.
- **Templates** – E-Mail- und Seiten-Vorlagen verwalten (WYSIWYG, Platzhalter,
  Verwendungs-Anzeige, Löschen).

## API-Überblick

| Methode & Pfad | Zweck |
|----------------|-------|
| `POST /workflows/{def}/instances` | Instanz starten (nur aktive Definitionen) |
| `GET /instances/{id}` · `/current-step` · `/history` | Zustand / aktueller Schritt / Verlauf |
| `POST /instances/{id}/events` | Event senden (Header `Idempotency-Key` optional) |
| `GET /workflows` · `GET /workflows/{def}` · `POST /workflows/{def}` | Definitionen listen/lesen/speichern (mit `status`) |
| `GET /actions` | Action-Katalog inkl. Config-Schema |
| `GET /templates` · `GET/POST/DELETE /templates/{id}` · `GET /templates/{id}/usage` | Vorlagen |
| `GET /data-catalog` | abfragbare Tabellen/Felder für den Datencheck |
| `GET /data-catalog/writable` | **beschreibbare** Tabellen/Felder für den Schreib-Schritt (leer, wenn die Host-App keinen Schreib-Katalog bindet) |

## Frontend (Angular-Client)

Die Library `@apollo29/workflow-client` (standalone Components, Signals) liefert:

- `WorkflowService` – schmaler API-Client (`start`, `currentStep`, `sendEvent`,
  `listDefinitions/getDefinition/saveDefinition`, `listActions`, Templates, `dataCatalog`)
- `wf-runner` (`WorkflowRunnerComponent`) – rendert interaktive Steps generisch aus
  `ui.fields`, zeigt eine referenzierte Seitenvorlage, pollt, solange der Workflow läuft
- `wf-builder` (`WorkflowBuilderComponent`) – der visuelle No-Code-Builder
- `wf-template-manager` (`WorkflowTemplateManagerComponent`) – Vorlagenverwaltung
- `wf-html-editor` (`HtmlEditorComponent`) – WYSIWYG-Editor (TipTap) mit Platzhaltern
- `workflow.status` – lesbare Bezeichnungen der Instanz-Status
  (`WORKFLOW_STATUS_LABELS`, `workflowStatusLabel()`, `workflowWaitingText()`,
  `workflowFinishedText()`)

```html
<wf-runner [instanceId]="id" />
```

### Status-Bezeichnungen

Die rohen Werte (`waiting_timer`) sind Feldnamen aus der Datenbank und gehören nicht
auf einen Bildschirm, den jemand benutzt: «Status: waiting_timer» sagt der Person
davor nichts darüber, ob sie etwas tun muss – und genau das ist die einzige Frage,
die sie hat. Der Runner übersetzt sie deshalb selbst.

Host-Apps, die daneben eine eigene Liste (Filter, Chips, Übersicht) zeigen, sollten
dieselben Bezeichnungen verwenden, statt eine zweite zu pflegen:

```ts
import { workflowStatusLabel } from '@apollo29/workflow-client';

label = workflowStatusLabel(instanz.status);   // 'Wartet auf den nächsten Termin'
```

Ein unbekannter Status fällt auf den rohen Wert zurück – hässlich, aber ehrlich: eine
neue Engine-Version soll keinen leeren Kasten hinterlassen.

Der interaktive Step liefert seine UI-Beschreibung (`ui.fields`, `events`, optional
`ui.templateId`) selbst mit – das Frontend muss die einzelnen Workflows nicht kennen.

## Als Library einbinden

`examples/bootstrap.php` zeigt das vollständige Wiring: die Host-App implementiert die
Ports (`MailerInterface`, `DataProviderInterface`/`DataCatalogInterface`, …), registriert
die eingebauten und eigene Actions und setzt `WorkflowEngine` + `WorkflowRunner` in einem
PSR-11-Container (php-di) zusammen; `api/index.php` baut daraus die Slim-App
(`ApiFactory::createFromContainer`).

### PHP-Engine (Composer)

Paket `apollo29/workflow-engine` (Namespace `WorkflowEngine\` → `backend/src`). Per Git/VCS
in der `composer.json` des Zielprojekts:

```json
{
  "repositories": [{ "type": "vcs", "url": "https://github.com/apollo29/wrkflw" }],
  "require": { "apollo29/workflow-engine": "^1.14" }
}
```

Auf Packagist veröffentlicht genügt `composer require apollo29/workflow-engine`. Die Tags
`vX.Y.Z` sind die Versionen. Schema: `backend/schema.sql` (+ `backend/migrations/`);
Wiring-Vorlage: `backend/examples/bootstrap.php`.

> Hinweis: GitHub Packages unterstützt **kein** Composer/PHP — die Engine wird per VCS
> oder Packagist bezogen.

### Angular-Client (npm, GitHub Packages)

Paket `@apollo29/workflow-client` (Angular ≥ 19.2), veröffentlicht in der **GitHub-
Packages npm-Registry**. Release über einen Tag `client-vX.Y.Z` — der Workflow
`publish-npm` baut und publisht via `GITHUB_TOKEN`.

Im Zielprojekt eine `.npmrc` anlegen (Scope auf GitHub Packages routen):

```
@apollo29:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` ist ein Personal Access Token mit `read:packages`. Dann:

```bash
npm install @apollo29/workflow-client@^1
```

Zur Engine 2.x gehört der Client 1.x. Ohne `@^1` holt npm `latest`, also die neuste Hauptversion. Releases von 1.x
erscheinen unter dem Dist-Tag `latest-1`, Vorabversionen unter `next-1`. Wer in der `package.json` eine Version wie
`^1.18.0` stehen hat, merkt davon nichts.

Ohne Registry (rein lokal): `cd frontend && ng build workflow-client` und im Zielprojekt
`npm install /pfad/zu/frontend/dist/workflow-client`.

## Nebenläufigkeit (mehrere Cron-Worker)

Der `WorkflowRunner` holt fällige Timer-Instanzen über
`WorkflowRepositoryInterface::claimDueInstances()` ab. Die PDO-Implementierung sperrt die
Zeilen mit `SELECT … FOR UPDATE SKIP LOCKED` in einer Transaktion und markiert sie atomar
als `running`. Dadurch verarbeiten parallele Cron-Läufe dieselbe Instanz nicht doppelt
(benötigt InnoDB; `SKIP LOCKED` ab MariaDB 10.6).

## Härtung: Payload-Grenze, Retry, Idempotenz, Versionierung

**Event-Payload-Grenze.** Ein Event-Payload ist Eingabe eines Aufrufers, und aus dem
Instanz-Kontext interpoliert `send_email` seinen Empfänger. Deshalb filtert `handleEvent()`
in zwei Ebenen (ADR 0006):

1. **Immer:** Schlüssel mit dem Prefix `__` werden verworfen. Der Namensraum gehört der
   Engine (`__appliedEventIds`, `__parent`, `__awaitWorkflow`); käme er aus einem Payload,
   liesse sich damit die Idempotenz aushebeln und eine fremde Instanz fortsetzen.
2. **Geschaltet** über den Konstruktor-Parameter `eventPayloadPolicy`:

   | Wert | Wirkung |
   |---|---|
   | `Allow` (Default) | nur Ebene 1 — rückwärtskompatibel |
   | `Report` | wie `Allow`, schreibt aber mit, was `Enforce` verwerfen würde |
   | `Enforce` | nur die in `ui.fields` deklarierten Feldnamen; deklariert ein Schritt keine, kommt nichts durch |

Für eine bestehende Anwendung ist der Weg `Allow` → `Report` → `Enforce`: erst eine Release
lang mitschreiben, dann scharf schalten. **In 2.0 wird `Enforce` der Default.**

Verworfene Schlüssel führen nicht zu einem Fehler — ein zusätzliches Feld aus einem älteren
Client soll den Schritt nicht blockieren. Sie stehen in der History unter
`event_payload_rejected`, und zwar **nur mit Namen, nie mit Werten**.

**Retry & Backoff.** Wirft die Action eines automatischen Schritts eine Exception, geht die
Instanz nicht sofort auf `failed`, sondern wird als `waiting_timer` mit exponentiell
wachsender Verzögerung (`baseRetryDelaySeconds * 2^(versuch-1)`) erneut eingeplant – bis zu
`maxAttempts` Versuchen (Konstruktor-Parameter von `WorkflowEngine`, Default 3 / 60 s).
Erst danach `failed`. Der Zähler `attempts` wird bei jedem erfolgreichen Schrittwechsel
zurückgesetzt.

**Idempotenz.** `handleEvent()` akzeptiert einen optionalen Idempotenz-Key; über die API
wird dieser aus dem Header `Idempotency-Key` gelesen. Ein bereits angewendeter Key ist ein
No-op (History-Eintrag `event_duplicate`). Angewendete Keys werden im Kontext unter dem
reservierten Schlüssel `__appliedEventIds` gehalten.

**Ein Schritt zurueck.** `goBack($instanceId)` setzt eine Instanz auf den letzten
**interaktiven** Schritt zurueck, den sie tatsaechlich durchlaufen hat — aus der History,
nicht aus dem Graphen. Automatische Schritte dazwischen werden uebersprungen, damit ihre
Aktion nicht ein zweites Mal laeuft. Freigegeben wird das je Schritt ueber `ui.back: true`;
`canGoBack($instance)` beantwortet dieselbe Frage, ohne etwas zu aendern, damit eine
Oberflaeche keinen Knopf zeigt, den die Engine anschliessend abweist.

Ist im eigenen Ablauf kein solcher Schritt mehr da, aber ein Eltern-Ablauf wartet auf
diesen hier (`__awaitWorkflow`), geht es **ueber die Ablauf-Grenze hinweg** weiter zurueck:
das Kind wird `cancelled`, das `__awaitWorkflow` faellt weg, und der Eltern-Ablauf landet
auf seinem letzten Eingabeschritt. `cancelled` ist ein Endzustand wie `completed` und
`failed` — ein abgebrochenes Kind weckt seinen Eltern-Ablauf nicht.

**Versionierung.** Eine Instanz speichert `definition_ver` und wird über
`findDefinition(id, version)` immer mit **genau dieser** Version ausgeführt. Nur **neue**
Instanzen nutzen die neueste aktive Version (`start()`); laufende Instanzen laufen stabil
auf ihrer Version weiter.

**Logging.** Der `WorkflowRunner` akzeptiert einen optionalen PSR-3-Logger und schreibt
strukturierte Einträge (`workflow.tick` mit Statistik, `workflow.advance_failed`,
`workflow.trigger_failed`).

## Tests & Qualität

```bash
cd backend
composer test    # PHPUnit (Unit + Integration gegen MariaDB via WF_DB_DSN)
composer stan    # PHPStan Level max
composer cs      # php-cs-fixer (PSR-12)

cd ../frontend
ng build workflow-client && ng build demo
ng test workflow-client --watch=false --browsers=ChromeHeadlessCI --karma-config=karma.conf.js
```

Integrationstests brauchen eine MariaDB (siehe `docker/`); die Verbindung kommt aus
`WF_DB_DSN` / `WF_DB_USER` / `WF_DB_PASS`. Ohne gesetzte DSN werden sie übersprungen.
