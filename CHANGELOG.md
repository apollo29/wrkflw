# Changelog

Alle nennenswerten Änderungen an diesem Projekt. Format nach
[Keep a Changelog](https://keepachangelog.com/de/1.1.0/), Versionen nach
[SemVer](https://semver.org/lang/de/). Jede Änderung an einem Port oder an der Form der
HTTP-API ist eine neue Hauptversion (Q-10).

Die Einträge bis 2.3.1 stehen im CHANGELOG auf `main`.

## [Unreleased 4.0]

Hauptversion «host-neutral» (#47) auf dem Integrationsbranch `v4`. Umstieg:
[`docs/migration-v4.md`](docs/migration-v4.md).

### Geändert (Bruch)

- **Paket, Kern ohne Slim (#42, ADR 16):** `slim/slim` und `slim/psr7` sind keine
  Abhängigkeiten mehr, sondern stehen unter `suggest` (Untergrenzen über `conflict`). Der
  Kern installiert sich ohne `slim/*` und ohne PSR-7, etwa in Laravel 13. Slim-Hosts
  verlangen Slim selbst (`composer require slim/slim slim/psr7`).
- **REST-API als Adapter (#42):** Zugriff (401/403, Admin-Bereiche, Guard), Prüfung der
  Eingaben und Fehlerformat (ADR 11) liegen in der framework-freien Anwendungsschicht
  `WorkflowEngine\Api`; der Slim-Adapter (`WorkflowEngine\Http\ApiFactory`) übersetzt
  nur noch PSR-7 ⇄ DTO. Routen und Antworten (`docs/openapi.yaml`) sind unverändert.
- **Verwaltung nur mit Admin-Recht (#83, ADR 11):** Setzt der Host keinen Guard, antwortet die REST-API Personen
  ohne Admin-Recht mit 403, ausser bei Start, Durchlauf, Seitenvorlage und Freigaben
  (`Routes::WITHOUT_ADMIN`). Bisher durfte jede angemeldete Person Abläufe und Vorlagen ändern, alle Durchläufe
  auflisten und abbrechen. Auch den Verlauf sehen ohne Guard nur Admins. Mit Guard entscheidet weiterhin er allein. `ApiFactory::create()` nimmt neu auch einen
  Guard. Umstieg: Leitfaden, Kapitel 1.
- **Unlesbare Anfragen ergeben 422 (#88):** Schreibende Routen lehnen einen Body ab, der kein JSON-Objekt ist oder in
  einem bekannten Feld den falschen Typ trägt, statt ihn still als leer oder das Feld als fehlend zu behandeln. Die
  Antwort nennt die Felder, nie den Inhalt; Rechte gelten zuerst. HTML-Formulare nimmt der Slim-Adapter nicht mehr als
  Body. Neu: `ApiRequest::decodeBody()` für eigene Adapter. Umstieg: Leitfaden, Kapitel 1.
- **Entfallen (#42):** die Controller in `WorkflowEngine\Http`, `AccessMiddleware`,
  `RequireAdminMiddleware`, `RouteGuardMiddleware`, die Lesehilfen in `JsonIo` und das
  Request-Attribut `wf.access`. `ConflictException` und `RequestValidationException`
  liegen in `WorkflowEngine\Api`.
- **Ablage über den Query-Builder (#43, ADR 17):** Neue Abhängigkeit `illuminate/database`
  (^12 oder ^13, ohne `laravel/framework`). Die Ablage schreibt kein SQL mehr von Hand; die
  Klassen heissen `Database*` und nehmen eine `Illuminate\Database\Connection` (in Laravel
  die der App). `SchemaMigrator` nimmt eine `Connection` (oder ein `\PDO`); die
  Schema-Pfade aus 3.x entfallen. `migrate()` liefert `['schema']` statt `['schema.sql']`
  und Migrationsnamen ohne `.sql`.
- **Entfallen (#43):** `backend/schema.sql` und `backend/migrations/*.sql`. Schema und
  Migrationen stehen im Schema-Builder (`Persistence\Schema\{Tables,Migrations}`);
  `bin/migrate.php` legt an bzw. hebt 2.x- und 3.x-Datenbanken (3.x: nur, was 4.0 neu dazubringt).
- **Laravel 12 (#46):** Die Engine lässt sich nur noch ab Laravel 13 installieren (`conflict`). Die
  Laravel-Integration meldet sich selbst an; wer 4.0 schon selbst verdrahtet hat, beachtet
  `docs/laravel.md`. Ohne Laravel ändert sich nichts.
- **Neue Enum-Fälle (#50):** `InstanceStatus::Rejected`, `StepType::Approval` und drei Fälle in
  `HistoryKind`; ein `match` ohne `default` in der Host-App muss sie kennen.
- **REST-API (#50):** `POST /workflows/{def}/instances` entfernt Schlüssel mit `__` aus
  `context`; sie gehören der Engine.

- **Eigene Ablage der Vorlagen (#45):** `TemplateRepositoryInterface` verlangt `createTemplate()` und
  `replaceTemplate()` (Migrationsleitfaden Kapitel 6).
- **Eigene Ablage der Definitionen (#45):** `DefinitionRepositoryInterface` verlangt `saveIf()`
  (Kapitel 6).
- **Angular-Client, Runner (#45, ADR 19):** `<wf-workflow-runner>` zeigt `<wf-runner>` aus
  `@apollo29/workflow-elements` an. Selektor, Eingabe und Ausgaben bleiben; eigenes CSS und Tests, die in den
  Runner greifen, sind anzupassen (Migrationsleitfaden Kapitel 7).
- **Angular-Client, Übersicht und Vorlagen (#45, ADR 19):** `<wf-workflow-overview>` und
  `<wf-template-manager>` zeigen `<wf-overview>` und `<wf-templates>`. Exporte, Routen und Adressen bleiben;
  eigenes CSS und eigene Tests für ihren Inhalt anpassen (Migrationsleitfaden Kapitel 7).
- **Angular-Client, Editor (#45, ADR 19):** `<wf-workflow-editor>` zeigt `<wf-editor>`. Er bearbeitet damit
  Freigaben und heikle Felder und fragt, bevor er eine fremde Änderung ersetzt. Eigenes CSS und eigene Tests
  für seinen Inhalt anpassen (Migrationsleitfaden Kapitel 7).
- **Angular-Client, Instanzen (#76, ADR 19):** `<wf-instance-list>` zeigt `<wf-instances>`. Selektor, Route und
  `?status=…` bleiben; eigenes CSS und eigene Tests für den Inhalt anpassen (Migrationsleitfaden Kapitel 7).
- **Angular-Client, Veröffentlichungen (#76, ADR 19):** `<wf-publications>` zeigt `<wf-publication-manager>`.
  Selektor, Route und `?name=…` bleiben; eigenes CSS und eigene Tests für den Inhalt anpassen
  (Migrationsleitfaden Kapitel 7).
- **Veraltet (#45):** `EditorStore` und `WfHtmlEditor` im Angular-Client; sie entfallen in 5.0. `EditorStore`
  schützt nicht vor fremden Änderungen.

### Neu

- **Laravel-Integration, Fundament (#46, ADR 20):** Das Paket meldet sich in Laravel 13 selbst an und bringt
  Konfiguration (`config/wrkflw.php`), Ablage auf der Verbindung der App, Migrationen, die Kommandos
  `wrkflw:run`, `wrkflw:migrate` und `wrkflw:rotate-secrets` samt Scheduler, Mails über die Queue und
  Zugangsdaten mit dem `APP_KEY` mit. `start()` in einer offenen Transaktion der App läuft erst nach dem
  Commit; Ereignisse, Entscheide und Abbrüche lehnt die Engine dort ab. Anleitung: `docs/laravel.md`.
- **Laravel-Integration, API und Rechte (#46, ADR 20):** Die REST-API liegt unter `/wrkflw/api`. Rechte setzt
  die App mit den Gates `wrkflw.admin`, `wrkflw.start`, `wrkflw.view` und `wrkflw.continue`. Ohne Regel ist die
  Verwaltung und jeder Start gesperrt; einen Durchlauf sieht und bearbeitet nur, wer ihn gestartet hat, andere
  bekommen 404.
- **Laravel-Integration, Oberfläche (#46, ADR 20):** Blade-Komponenten für alle Elemente (`<x-wrkflw::runner>`,
  `<x-wrkflw::editor>`, `<x-wrkflw::admin-nav>` …) und `<x-wrkflw::scripts>` für den `<head>`. Die Skripte liegen fertig im Paket
  (`vendor:publish --tag=wrkflw-assets`), ohne Node, Import-Map und Inline-Skript; Nonce und Turbo sind
  berücksichtigt. Dazu Formulare ohne JavaScript im Layout der App, Datei-Upload und eigene Texte (`forms`, `files`,
  `messages`). Seitenvorlagen brauchen dort `symfony/html-sanitizer`. Anleitung: `docs/laravel.md`.
- **Upload für den Runner (#46):** `StepForms::upload()` nimmt eine einzelne Datei an und liest die Datei-Prüfung aus der
  Definition.
- **Wer hat gestartet (#46):** `WorkflowEngine::start()` und `prepareStart()` nehmen `startedBy`,
  `WorkflowInstance::startedBy()` nennt die Actor-ID. Die REST-API setzt sie selbst. `WorkflowApi` nimmt eine
  Funktion `report` für Fehler, die zu 500 werden.
- **Laravel-Integration, Beispiel und Abnahme (#46):** `laravel/example` ist eine kleine App mit Formular in Blade,
  Wartezeit über den Scheduler und Mail über die Queue. `tools/laravel-app.sh` setzt sie in eine frische
  Laravel-13-App; die CI spielt den Ablauf ohne JavaScript und im Browser durch.
- **Bestätigung nach dem Absenden (#46):** Darf eine Person den Durchlauf nach dem eigenen Absenden nicht mehr sehen,
  zeigen `<wf-runner>` und die Formulare ohne JavaScript in Laravel «Gespeichert» statt «Nicht gefunden». Neue Texte
  `runner.sent.title` und `runner.sent.text`; eigene Hosts nutzen `StepForms::sent()` und `wasSent()`.
- **Person entfernen (#46, ADR 21):** `ActorEraser::forget()`, in Laravel `php artisan wrkflw:forget user:7`, entfernt
  eine gelöschte Person aus Durchläufen, Verlauf, Freigaben und Protokoll: Die startende Person entfällt, sonst
  stehen ein Pseudonym und «Gelöschte Person». Kommentare nur auf Wunsch. Eigene Ablagen erfüllen dafür
  `ActorEraserInterface`. Umstieg: Leitfaden, Kapitel 8.
- **Laravel, ID der Person (#46):** Die Vorgabe besteht aus dem Morph-Namen des Benutzermodells und dem Schlüssel
  (`user:7` mit Morph-Map, sonst `App\Models\User:7`). Zwei Benutzertabellen teilen sich keine ID mehr. Kann
  eine Person zwei IDs oder eine ID zwei Personen haben, lehnt die Integration ohne eigenen `actor` ab.
- **Start in zwei Teilen (#46):** `WorkflowEngine::prepareStart()` legt einen Durchlauf an, ohne eine
  Aktion auszuführen; `continueStart()` lässt ihn nach dem Commit laufen. So kann eine Host-App in ihrer
  eigenen Transaktion starten, ohne dass Mails vor dem Commit hinausgehen. `start()` bleibt unverändert.
- **Freigaben im Angular-Client (#45, ADR 18, 19):** `workflowApprovalRoutes`, `<wf-my-approvals>`,
  `<wf-approval-detail>`, `WorkflowApi.approvals` und die Einstellungen `fileUrl` und `fileOrigins`
  (ohne sie werden Dateien nur auf der eigenen Herkunft verlinkt). Die Angular-Demo zeigt sie unter
  `/freigaben`, mit Auswahl der Person.
- **Öffentliche API des Clients (#45):** `npm run api:check` vergleicht Exporte, Selektoren, Ein- und
  Ausgaben, Routen und CSS-Variablen mit `public-api.txt`, auch in der CI.
- **`<wf-runner>` (#45):** Methoden `send()`, `back()` und `focus()`.
- **Seitenvorlagen (#45):** `HtmlSanitizerInterface` nennt die erlaubten Elemente und Attribute, dieselben
  wie in `<wf-runner>`; anwenden muss sie die Host-App. Links bekommen immer `rel="noopener"`.
- **Freigaben (#50, ADR 18):** Schrittart `approval` mit Rolle und Frist, in höchstens zwei
  Stufen (einstellbar am `DefinitionValidator`). `WorkflowEngine::approve()` und `reject()`
  sperren den Durchlauf, sind bei Doppelklick ohne Wirkung und setzen Rolle und
  Vier-Augen-Prinzip durch: Wer eingereicht oder eine andere Stufe entschieden hat, darf nicht.
  Rollen liefert die Host-App (`ApproverResolverInterface`). Ablehnen beendet den Durchlauf mit
  dem neuen Status `rejected`. Entscheide stehen in Verlauf und Protokoll.
- **Freigaben, API (#50):** `GET /approvals`, `GET /approvals/{id}`,
  `POST /approvals/{id}/approve` und `/reject`; Fehlercode `approval_denied`; `approvals` in
  `/capabilities`. Die Routen gibt es nur, wenn die Engine ein `ApprovalGate` hat.
- **Freigaben, Datenschutz (#50):** Werte von Feldern mit `sensitive: true` gibt die API nicht
  aus, auch nicht über verknüpfte Abläufe. Person und Kommentar eines Entscheids zeigt der
  Verlauf nur Berechtigten; fremde Freigaben antworten mit 404.
- **Überlappende Einreichungen (#50):** `handleEvent()` setzt einen unterdessen weitergeführten
  Durchlauf nicht mehr zurück, sondern meldet 409.
- **Freigaben, Schema (#50):** Tabelle `wf_approval` (Migration `4.0.0-001-approval`).
- **Freigaben, Muster und Erweiterung (#50):** `FormWithApproval` erzeugt «Formular mit
  Freigabe»; `ApprovalListenerInterface` meldet Anfrage und Entscheid (für Mails).
- **Client (#50):** kennt den Status `rejected` und die Verlaufseinträge der Freigaben.
- **Doku (#50):** `docs/freigaben.md`, ADR 18, Migrationsleitfaden Kapitel 4.
- **Vertrag der Schritt-UI (#45):** `docs/schema/step-ui.v1.json` (JSON Schema, Version 1.0)
  beschreibt `ui`, Felder, aktuellen Schritt, Ereignisse, abgelehnte Eingaben und Freigaben;
  Bedeutung und Regeln in `docs/schritt-ui.md`. Tests halten API und Editor dagegen.
  `docs/openapi.yaml` verweist darauf; die API selbst ist unverändert.
- **Web Components (#45):** Paket `@apollo29/workflow-elements` mit `<wf-runner>`: ein Durchlauf
  für Endnutzer ohne Framework, als fertiges ESM-Bundle (npm und GitHub-Release, mit SHA-256).
  Einstellungen über `configureWorkflowElements()`, Ereignisse `wf-step-change` und
  `wf-finished`, Gestaltung über `--wfb-*` und `::part`; läuft mit Turbo und strenger CSP.
- **Formulare ohne JavaScript (#45):** `WorkflowEngine\Form\StepForms` zeigt Schritte als
  HTML-Formulare und nimmt sie an, mit denselben Prüfungen wie die REST-API. CSRF-Schutz
  (Pflicht), Upload, Bereinigung von Seitenvorlagen und das Aussehen liefert die Host-App über
  Schnittstellen. Anleitung: `docs/formulare-ohne-javascript.md`.
- **Runner (#45):** Anzeigefelder zeigen die Beschriftung aus `options`. An einer Freigabe steht
  «Wartet auf eine Freigabe» statt «Wartet auf einen Unter-Ablauf».
- **Vertrag, `options` (#45):** Ein einfacher Text in einer Liste gehört zum Wert seiner Position.
  Damit bleibt `{"0": "Nein", "1": "Ja"}` eindeutig, das die API als `["Nein", "Ja"]` ausgibt.
- **Freigaben, Oberfläche (#45):** `<wf-approvals>` («Meine Freigaben») und `<wf-approval>`
  (eingereichte Angaben, frühere Entscheide, Entscheid mit Rückfrage und Kommentar). Wer
  entscheiden darf und was verborgen bleibt, bestimmt der Server. Ereignis `wf-approval-decided`;
  Adressen eingereichter Dateien liefert die Host-App mit `fileUrl`.
- **Editor ohne Angular (#45, ADR 19):** `<wf-editor>` mit eigenem Einstieg `wf-editor.js`: Ablauf,
  Schritte aller Arten, Felder, Übergänge, JSON-Ansicht und Schreibschutz für ältere Versionen.
  Neu gegenüber dem Angular-Editor: Freigaben anlegen (Rolle, Frist), heikle Felder markieren,
  Beschriftungen (`options`) ansehen. Eine vergebene ID überschreibt er nicht,
  und vor dem Ersetzen einer fremden Änderung fragt er.
  Felder und Übergänge lassen sich mit Knöpfen umordnen, auch nur mit der Tastatur.
- **Instanzen ohne Angular (#76, ADR 19):** `<wf-instances>` mit eigenem Einstieg `wf-admin.js` für die
  Verwaltung, ohne TipTap: Filter nach Status, Verlauf und Abbrechen mit Rückfrage. Braucht das
  Admin-Recht oder einen Guard, der die Routen freigibt (#83). Ereignis `wf-instances-change`.
- **Veröffentlichungen ohne Angular (#76, ADR 19):** `<wf-publication-manager>` in `wf-admin.js`: anlegen,
  Startangaben festlegen, Adresse kopieren, löschen, mit Schutz vor ungespeicherten Änderungen. Ereignis
  `wf-publication-change`.
- **Datenquellen ohne Angular (#76, ADR 19):** `<wf-source-manager>` in `wf-admin.js` mit Verbindungen,
  Datenmodellen, Endpunkten und Triggern: Verbindung testen, Zugangsdaten ersetzen, Beispiel abrufen, Trigger
  prüfen, Verwendung und Protokoll. Zugangsdaten zeigt es nie, nur ob welche hinterlegt sind. Ereignis
  `wf-source-change`. Die Seite im Angular-Client nutzt es; öffentliche API und Adressen bleiben.
- **Datenquellen, Fehler behoben (#76):** Wer in ein neues Feld «id2» tippte, verschob damit das ID-Feld des
  Modells. Lassen sich die Modelle nicht laden, macht Speichern aus Zahlen in Trigger-Bedingungen keinen Text
  mehr. Lässt sich der Startkontext nicht laden, steht das da, statt «erwartet keine Eingaben».
- **Navigation der Verwaltung ohne Angular (#76, ADR 19):** `<wf-admin-nav>` in `wf-admin.js`, gewöhnliche Links
  zu den Seiten des Hosts; nicht eingerichtete Teile lässt es weg. Die Demo ohne Framework (`backend/demo/host`)
  zeigt damit die ganze Verwaltung. Das Skript für Laravel lädt sie mit, und «Zurück» führt dort bei den
  Datenquellen zum vorigen Bereich.
- **Wechsel der API bei offenen Eingaben (#76):** Zeigt ein Element auf eine andere API (`api-base`, `config`),
  verwirft es offene Eingaben mit einem Hinweis. Bisher schickte «Speichern» sie an die neue und konnte dort einen
  gleichnamigen Eintrag ersetzen. Eine offene Rückfrage, etwa zum Löschen, schliesst sich. Neuer Text `state.discarded`.
- **Rückfrage bei «Zurück» (#76):** Wechselt der Host während der Rückfrage zum offenen Eintrag zurück, schliesst
  sie sich, und die Eingaben bleiben.
- **Wechsel während des Speicherns (#76):** Er wartet auf das Ergebnis. Bisher bot die Rückfrage «Verwerfen» an,
  gespeichert wurde trotzdem. `save()` während eines laufenden Speicherns liefert dessen Ergebnis.
- **Composer-Paket (#45):** ohne `backend/demo`; die Demo startet nur im Repository.
- **Demo ohne Framework (#45):** `backend/demo/host`, eine kleine Host-App mit allen Web Components,
  CSRF-Schutz, strenger Content-Security-Policy und Rechten je Route. Der Seed bringt den Ablauf `spesen`
  mit zwei Freigaben mit; das Formular gibt es auch ohne JavaScript. Anleitung: `docs/demo.md`.
- **Kontrast (#45):** `--wfb-primary` ist im dunklen Thema neu `#6a60ee` statt `#6d63f0`, damit weisse
  Schrift darauf 4,5:1 erreicht.
- **Abläufe gleichzeitig bearbeiten (#45):** `POST /workflows/{id}` nimmt freiwillig `create` und
  `revision` wie die Vorlagen (409 `exists` bzw. `stale`); Definitionen nennen ihre `revision`.
- **Übersicht und Vorlagen (#45):** `<wf-overview>` (Suche, Status, ältere Versionen ansehen und
  entfernen) und `<wf-templates>` (Vorlagen mit HTML-Editor, Vorschau und Verwendung). Letzteres hat
  einen eigenen Einstieg `wf-templates.js`, weil der Editor gross ist. Beide laufen unter strenger
  Content-Security-Policy. Neue Einstellung `uploadImage`, Ereignis `wf-template-change`.
- **HTML-Editor (#45):** Die Ausrichtung geht im Angular-Client unter strenger
  Content-Security-Policy beim Laden nicht mehr verloren.
- **HTML-Editor, Baustein «Button» (#45):** Eine gespeicherte oder eingefügte Adresse mit
  `javascript:` wird zu `#`; bisher lief sie beim Klick im Editor, wenn die Policy des Hosts es
  zuliess. Ein Button bleibt beim nächsten Öffnen ein Button statt eines einfachen Links.
  Bilder mit `javascript:` oder `data:` entfallen beim Lesen.
- **Vorlagen (#45):** Lädt die Verwendung nicht, steht das da, auch in der Rückfrage beim Löschen;
  bisher hiess es «von keinem Workflow verwendet».
- **Vorlagen, gleichzeitig bearbeitet (#45):** `POST /templates/{id}` kennt `create` (409 `exists`
  bei vergebener ID) und `revision` (409 `stale`, wenn jemand die Vorlage geändert oder gelöscht hat);
  ohne beides bleibt es beim Ersetzen. `<wf-templates>` und der Angular-Client überschreiben damit
  nichts mehr ungefragt. Dieselbe Anfrage zu wiederholen ist gefahrlos.
  Die offene Vorlage in der Liste nochmals zu wählen, lädt ihren aktuellen Stand.
- **Barrierefreiheit (#45):** Das Inhaltsfeld des HTML-Editors nennt Screenreadern seinen Namen,
  und `--wfb-text-muted` ist im hellen Thema etwas dunkler (Kontrast mindestens 4,5:1).
- **Doku (#45):** Migrationsleitfaden Kapitel 5 zur festen Bedeutung von `options`.
- **«Zurück» (#45):** `goBack()` und `POST /instances/{id}/back` nehmen einen Idempotenz-Schlüssel;
  ein Doppelklick geht nur einen Schritt zurück, auch bei gleichzeitigen Anfragen, und beide Runner
  wiederholen ihn nach einem Netzfehler. Führt «Zurück» aus einem Unter-Ablauf, zeigen
  beide Runner den Eltern-Ablauf (Angular: Ausgang `instanceChange`).
- **Formulare ohne JavaScript (#45):** Eine abgelehnte Datei hält «Abbrechen» nicht mehr auf, und
  ein Doppelklick speichert eine Datei nur einmal.
- **Sperre (#45):** Port `InstanceLockInterface`; `DatabaseWorkflowRepository` erfüllt ihn. Ereignis,
  «Zurück» und Abbruch sperren damit auch ohne Freigaben gegeneinander.
- **Fehlermeldungen (#45):** Eigene Meldung bei abgelaufener Sitzung (419) in Client und Elementen.
- **Release (#45):** Ein neuer Lauf überspringt bereits veröffentlichte npm-Pakete. Das Paket der
  Web Components enthält die Lizenztexte der mitgelieferten Bibliotheken.
- **Release:** Scheitert der Vergleich der Versionen, bricht der Lauf ab, statt das Release als «Latest» zu markieren.
  Ein Vorab-Tag wie `v4.0.0-rc1` wird ein Prerelease und nie «Latest»; auf npm bekommt er das Dist-Tag `next`.
- **Doku (#45):** ADR 19 (Client-Architektur 4.x: Web Components mit Lit, Angular-Wrapper,
  Formulare ohne JavaScript).

- **API (#42):** `WorkflowApi` (Routen, `handle()`), Eingabe-DTO `ApiRequest`,
  Ergebnis-DTO `ApiResult`, Fehlerobjekt `ApiError` (mit `fromThrowable()`), Routentabelle
  `Routes`/`Route`, Handler je Bereich in `WorkflowEngine\Api\Handler`. Damit kann ein
  Host ohne Slim (Laravel, #46) die Endpunkte über eigene Routen anbieten.
- **API (#42):** `WorkflowEngine\Http\AccessResolverInterface`, der PSR-7-Port des
  Adapters (bisher in `Contracts`).
- **CI (#42):** Schritt «Kern ohne Slim» im Backend-Job (eine Kombination, Scope `fast`
  und `full`): `tools/check-core.sh` entfernt `slim/*` aus einer Kopie und lässt PHPStan
  (`phpstan-core.neon`) und PHPUnit (`phpunit-core.xml`) über den Kern laufen. Der Job
  «Laravel 13» prüft, dass kein `slim/*` mitkommt, und lädt die API-Schicht.
- **Doku:** ADR 16 (Kern ohne Slim, Paketschnitt), Nachträge zu ADR 1 und 11,
  Migrationsleitfaden 3.x → 4.0 (Kapitel 1).
- **Ablage (#43):** `DatabaseConnection` (`create()` über Capsule, `fromDsn()`, `fromPdo()`)
  für Hosts ohne Laravel. Unterstützt sind MariaDB ≥ 10.6, MySQL ≥ 8.4 und SQLite.
  `ClaimStrategy`: SKIP LOCKED auf MariaDB/MySQL, sonst «Vergleichen und Setzen» (ADR 4,
  Nachtrag).
- **Ablage (#43):** Test `NoRawSqlTest` verhindert neues Roh-SQL in `backend/src`;
  `ClaimDueInstancesTest` prüft parallele Läufer in getrennten Prozessen.
- **CI (#43):** Integrationstests zusätzlich gegen SQLite (Schritt im Backend-Job); die
  kleine Datenbank-Kombination ist jetzt MariaDB 10.6. `tools/check-core.sh` prüft, dass aus
  Laravel nur `illuminate/database` und seine Abhängigkeiten mitkommen. Der Job «Laravel 13»
  legt das Schema über die App-Verbindung an.
- **Doku:** ADR 17 (Ablage über Query-Builder), Nachtrag zu ADR 4, Migrationsleitfaden
  Kapitel 2.
- **Schema (#44):** Das Tabellen-Präfix ist einstellbar (`Persistence\Schema\TableNames`,
  Standard `wf_`): letztes, optionales Argument von `SchemaMigrator` und den Klassen
  `Database*`, `WF_TABLE_PREFIX` für `bin/`.
- **Schema (#44):** Ein Host kann die Migrationen in seinen Ablauf einreihen:
  `SchemaMigrator::migrate($name)` hebt bis und mit einer Migration, `pending()` nennt die
  fehlenden. Die CI prüft das mit `php artisan migrate` in Laravel 13.
- **Schema (#44):** 2.x- und 3.x-Stände lassen sich auch auf SQLite heben; die Tests prüfen
  auf allen drei Datenbanken, dass jeder Wert erhalten bleibt.
- **Doku (#44):** Nachtrag zu ADR 17, Migrationsleitfaden Kapitel 3.

### Behoben

- **E-Mails, gefährliche Adressen (#97):** Beim Versand ersetzt die Engine Adressen mit `javascript:` und anderen nicht
  erlaubten Schemas durch `#`, auch in bestehenden Vorlagen, in Inhalten am Schritt und aus Platzhaltern. Im
  Quelltext-Modus des HTML-Editors gilt dieselbe Prüfung; bisher speicherte er sie ungeprüft. Ersetzt die Engine
  etwas, warnt sie im Log (`workflow.email_address_replaced`), und bei `send_email` nennt es der Verlauf. Erlaubte
  Schemas, Grenzen und eine Abfrage für den Bestand: Leitfaden, Kapitel 6.
- **`api/index.php` (#45):** Eine Bootstrap-Datei darf auch `WorkflowEngine\Http\AccessResolverInterface` liefern.
  Bisher galt nur der veraltete Name aus `Contracts`; der neue wurde übergangen. Liefert die Datei ein Array, muss
  es genau `[ApiServices, Resolver]` sein, sonst antwortet jede Anfrage mit 500 `configuration`. Bisher galt bei
  einem ungültigen Resolver still `WF_API_KEY` oder `WF_API_OPEN`.
- **Seitenvorlagen ohne JavaScript (#46):** Das Beispiel für `symfony/html-sanitizer` in der Doku schnitt Vorlagen nach
  20 000 Zeichen still ab. Wer es übernommen hat, ergänzt `withMaxInputLength(-1)`.
- **Slim-Adapter, vom Host gelesener Body (#88):** Sein Ergebnis gilt auch bei einem eigenen Format; ein Objekt statt eines
  Arrays ergibt 422 statt still «leer».
- **`api/index.php`, Fehler in der Bootstrap-Datei (#46):** Gibt sie etwas aus oder scheitert sie, bleibt die
  Antwort sauberes JSON mit dem richtigen Statuscode. Bisher kam nach einer Ausgabe 200 statt 500, und mit
  `display_errors=1` standen Pfad und Aufrufliste in der Antwort. Der Grund steht nun nur im Log.
- **Vorlagen (#45):** Zu lange ID (über 64 Zeichen), Name (255) oder Betreff (1024) ergibt 422 mit
  Meldung am Feld statt eines Datenbankfehlers. Bestehende Vorlagen bleiben lesbar.
- **HTML-Editor, Baustein «2 Spalten» (#45):** Bleibt beim nächsten Öffnen zweispaltig, statt zur
  gewöhnlichen Tabelle mit Rahmen zu werden.
- **Workflows (#45):** Eine ID über 64 oder ein Name über 255 Zeichen ergibt 422 am Feld statt 500.
- **Editor (#45):** Beim Speichern gingen `role`, `dueDays` und `ui` einer Freigabe sowie
  `sensitive` und `options` an Feldern verloren. Ohne `sensitive` hätte die API den Wert danach
  ausgegeben. Ebenso verschwanden `until` an Timern, `ui` an Hintergrundschritten ohne `public`
  und alle Angaben, die der Editor nicht kennt; er reicht sie jetzt unverändert durch. Eine im
  Editor gesetzte Dauer ersetzt `until`; die Engine nimmt `delaySeconds` zuerst, der Ausdruck
  bliebe sonst wirkungslos stehen.
- **Schema (#44):** Eine abgebrochene Erstinstallation galt beim nächsten Lauf als
  2.x-Datenbank und blieb unvollständig; der nächste Lauf legt jetzt die restlichen Tabellen
  an, samt Indizes und Fremdschlüssel. Auf SQLite läuft jede Migration in einer
  Transaktion. Ein Abbruch beim Heben von 2.x lässt `updated_at` nicht mehr auf dem Zeitpunkt des Laufs.
- **`bin/migrate.php`, `bin/rotate-secret-key.php` (#44):** laufen auch aus
  `vendor/apollo29/workflow-engine/` (der Autoloader des Hosts wurde nicht gefunden).
- **Hintergrundlauf (#43):** Parallele Läufer auf InnoDB konnten sich beim Belegen mit
  `SKIP LOCKED` gegenseitig in einen Deadlock bringen; der Lauf brach mit einer Ausnahme ab
  (nie doppelt belegt). `claimDue()` wiederholt die Transaktion jetzt bis zu fünfmal.
- **Abbruch (#62):** Ein Abbruch, der Erfolg meldet, gilt jetzt immer. Bisher lief ein Eltern-Ablauf oft
  weiter, wenn gleichzeitig sein Unter-Ablauf abgebrochen wurde, fertig wurde oder scheiterte; ebenso
  ein Ablauf, der während einer Aktion abgebrochen wurde (ADR 18, Nachtrag). Das gilt auch, wenn der
  Host die Engine in seiner eigenen Transaktion aufruft.
- **Unter-Ablauf (#66):** Endete er, bevor der Eltern-Ablauf auf ihn wartete, blieb dieser dauerhaft stehen.

### Veraltet

- `WorkflowEngine\Http\{Access,ApiServices,DataSources,Publications}` und
  `WorkflowEngine\Contracts\AccessResolverInterface`: bleiben bis 5.0 als Unterklassen
  bzw. Unterschnittstellen der neuen Namen in `WorkflowEngine\Api` und
  `WorkflowEngine\Http`.
- `WorkflowEngine\Persistence\Pdo*` (#43): bleiben bis 5.0 als Unterklassen der
  `Database*`-Klassen und nehmen weiter ein `\PDO`.

## [3.7.0] – 2026-12-22

Zwei Sicherheitskorrekturen, Symfony 8 / Laravel 13 (#41) und Migrationen unter MySQL 8.
Keine Änderung an Ports oder an der Form der HTTP-API.

### Sicherheit

Beide Fehler stecken in allen Versionen von 3.0.0 bis 3.6.0. **Engine und Client aktualisieren**,
jede Korrektur steckt nur in einem der beiden Pakete.

- **Client, HTML-Editor, Baustein «Button» (#63):** Eine gespeicherte oder eingefügte Adresse mit
  `javascript:` lief beim Klick im Editor in der Seite der Host-App, wenn deren
  Content-Security-Policy es zuliess oder keine da war. Solche Adressen werden jetzt zu `#`.
  Erlaubt sind `http:`, `https:`, `mailto:`, `tel:`, `sms:`, relative Adressen und Platzhalter.
  - **Betroffen:** Host-Apps mit dem HTML-Editor des Clients, also für Vorlagen **oder** für den
    E-Mail-Inhalt direkt im Schritt (Workflow-Editor, «Inhalt (HTML)»), wenn mehrere Personen die
    Inhalte bearbeiten oder fremdes HTML übernehmen.
  - **Vor dem Update prüfen:** Auch `ftp:`, `callto:`, `webcal:` und `host:port` ohne `https://`
    werden in Buttons zu `#`, sobald der Inhalt (Vorlage oder Schritt) im Editor geändert und
    gespeichert wird. Das Update selbst ändert nichts Gespeichertes. Diese beiden Abfragen listen
    alle Vorlagen und alle Workflow-Versionen mit einem Button; laufende Durchläufe bleiben auf
    ihrer Version, darum zählen auch alte:

    ```sql
    SELECT id, name, LOWER(body) LIKE '%javascript:%' AS klartext
      FROM wf_template WHERE LOWER(body) LIKE '%data-email-button%';

    SELECT id, version, name, LOWER(definition) LIKE '%javascript:%' AS klartext
      FROM wf_definition WHERE LOWER(definition) LIKE '%data-email-button%';
    ```

  - **Grenze:** Bei jedem Treffer die Adresse (`href`) des Buttons ansehen. `klartext = 1` ist
    verdächtig, `klartext = 0` heisst **nicht** unbedenklich: `javascript&#58;…`,
    `javascript&colon;…` oder ein Tabulator im Wort laufen im Browser genauso, enthalten aber
    nicht die Zeichenfolge `javascript:`. Liegen Vorlagen oder Definitionen in einer eigenen Ablage
    der Host-App, dort ebenso nach `data-email-button` suchen.
- **`api/index.php`, Zugriff (#75):** War der Resolver aus der Bootstrap-Datei ungültig (etwa ein
  Klassenname oder `null`), galt still `WF_API_KEY` oder `WF_API_OPEN`; mit `WF_API_OPEN=1` war
  die API ohne Anmeldung offen. Jetzt antwortet jede Anfrage mit 500 `configuration`.
  - **Betroffen:** nur Host-Apps, die `backend/api/index.php` als Einstieg nutzen und dort ein
    Array zurückgeben. Wer `ApiFactory::create()` oder `mount()` selbst aufruft, ist nicht betroffen.
  - **Vor dem Update prüfen:** Gibt die Bootstrap-Datei ein Array zurück, muss es genau
    `[ApiServices, AccessResolver]` sein. Wer `[$services]` oder `[$services, null]` zurückgibt
    und sich auf den Rückfall verlässt, gibt künftig nur `$services` zurück.

### Neu

- **Engine:** `symfony/expression-language` und `symfony/http-client` sind auf
  `^7.4 || ^8.0` geöffnet; die Engine lässt sich damit in Laravel-13-Apps (Symfony 8)
  installieren. Die Sandbox des `SymfonyExpressionEvaluator` (keine eingebauten Funktionen,
  kein `constant()`) ist unverändert und wird jetzt auch durch `check()` abgesichert.

### Behoben

- **Client, HTML-Editor:** Ein Button bleibt beim nächsten Öffnen ein Button statt eines
  einfachen Links, der Baustein «2 Spalten» bleibt zweispaltig, statt zur Tabelle mit Rahmen zu
  werden. Bereits umgewandelte Vorlagen stellt das nicht wieder her.
- **Migrationen laufen auch unter MySQL 8.** `001_wf_template_type.sql`,
  `002_wf_definition_status.sql` und `3.0.0-001-v3.sql` nutzten `ADD COLUMN IF NOT EXISTS`
  bzw. `ADD INDEX IF NOT EXISTS`, das nur MariaDB kennt (MySQL 8.4: SQLSTATE 42000/1064). Die
  SQL-Dateien enthalten nun einfaches `ADD COLUMN`/`ADD INDEX`; der `SchemaMigrator` prüft
  vorher über `information_schema`, ob Spalte bzw. Index schon da ist, und überspringt die
  Anweisung dann. **Wer die SQL-Dateien von Hand einspielt**, muss vorhandene Spalten und
  Indizes selbst auslassen; `php bin/migrate.php` erledigt das.

Von 3.6.0 her ist keine Migration nötig.

### Intern

- CI: Matrix PHP 8.4/8.5 × Symfony 7.4/8 gegen MariaDB, dazu MySQL 8.4, Installationstest mit
  Laravel 13, sparsamere Läufe (#49, `docs/branch-protection.md`, `tools/check-local.sh`).

### Bekannte Fehler in 3.x

Behoben werden sie mit 4.0 (noch nicht veröffentlicht), nicht in 3.x. Zu #62 und #66: 3.x sperrt
einen Durchlauf nicht, während er bearbeitet wird.

- **Verlorener Abbruch (#62):** `cancel()` meldet Erfolg, der Ablauf läuft aber weiter, wenn
  gleichzeitig sein Unter-Ablauf endet oder abgebrochen wird oder gerade eine Aktion läuft.
  Folgende automatische Schritte laufen dann samt Aktionen (etwa Mails) ab.
  - **Vorbeugen:** Nur den obersten Eltern-Ablauf abbrechen (der Unter-Ablauf wird mit
    abgebrochen), nie beide gleichzeitig, und möglichst erst, wenn keine Aktion und kein
    Ereignis in Arbeit ist. Das verkleinert das Risiko, schliesst es aber nicht aus.
  - **Erkennen:** Abgebrochene Durchläufe, die trotzdem einen anderen Status haben:

    ```sql
    SELECT DISTINCT i.id, i.status FROM wf_instance i
      JOIN wf_history h ON h.instance_id = i.id AND h.kind = 'cancelled'
     WHERE i.status <> 'cancelled';
    ```

  - **Danach:** Läuft oder wartet der Durchlauf noch, nochmals abbrechen. Ist er `completed` oder
    `failed`, geht das nicht mehr; dann die ausgelösten Aktionen von Hand prüfen.
- **Unter-Ablauf endet sehr früh (#66):** Beendet ihn ein zweiter Prozess, bevor der
  Eltern-Ablauf auf ihn wartet, wartet dieser dauerhaft.
  - **Erkennen** (ein Treffer, der nach einer Minute noch da ist):

    ```sql
    SELECT p.id AS eltern_id, c.id AS kind_id, c.status FROM wf_instance p
      JOIN wf_instance c ON c.id = JSON_UNQUOTE(JSON_EXTRACT(p.context, '$.__awaitWorkflow'))
     WHERE p.status = 'waiting_event' AND c.status IN ('completed', 'failed', 'cancelled');
    ```

  - **Umgehung:** Den Eltern-Ablauf abbrechen und neu starten. Das Ergebnis des Unter-Ablaufs
    geht dabei nicht automatisch an den neuen Durchlauf, und frühere Aktionen laufen erneut.
    **Ist der wartende Eltern-Ablauf selbst ein Unter-Ablauf,** den obersten Ablauf abbrechen: Wird
    nur der mittlere abgebrochen, läuft der darüber mit «abgebrochen» weiter, samt Aktionen.
- **Parallele Hintergrundläufe (#43):** Sie können sich beim Belegen gegenseitig in einen Deadlock
  bringen; ein Lauf bricht dann mit einer Ausnahme ab. Belegt wird nichts doppelt, der nächste
  Lauf holt die fälligen Durchläufe nach.

### Installieren und zurück

- Der Client kommt aus GitHub Packages; auch zum Abfragen (`npm view`, `npm install`) braucht es
  ein Token mit `read:packages`.
- Zurück auf 3.6.0 ist ohne Datenbank-Änderung möglich, öffnet aber beide Sicherheitslücken
  wieder. **Laravel-13-Apps können nicht zurück**: 3.6.0 verlangt Symfony `^7.4`.

## [3.6.0] – 2026-12-04

Pflichtfelder an interaktiven Schritten (ADR 15).

### Neu

- **Engine:** Ein Feld in `ui.fields` mit `required: true` muss beim Ereignis gefüllt sein,
  eine Checkbox (`boolean`) angehakt (`=== true`), ein Datei-Feld im Kontext belegt. Sonst
  bleibt der Schritt stehen, und die Engine wirft `InputRejectedException` mit Feld →
  Meldung («Bitte bestätigen.», «Bitte eine Datei hochladen.», «Bitte ausfüllen.»). Die
  API antwortet wie bei ADR 13 mit 422 `input_rejected`. Geprüft wird vor einer Aktion des
  Schritts; im Verlauf steht ein Eintrag `event` mit `rejected`.
- **Engine:** `skipRequired: true` am Übergang nimmt ein Ereignis von der Prüfung aus
  (etwa «Abbrechen»). Ohne Ereignis ist es ein Fehler in der Definition.
- **Client, Editor:** Schalter «Pflichtfeld» je Feld; an den Knöpfen «ohne Pflichtprüfung»,
  sobald der Schritt ein Pflichtfeld hat.
- **Client, Runner:** Pflichtfelder tragen ein `*`; die Meldung erscheint auch an Checkbox
  und Datei-Feld.
- **Editor: Freigabe heikler Felder je Schritt** (aus der Coach-Admin übernommen). Ein
  Eingabe-Schritt (und ein sichtbarer Hintergrundschritt) trägt im Feld «Heikle Felder
  freigeben» die Kontext-Schlüssel, die er auf der öffentlichen Seite zeigen darf
  (`ui.showSensitive`). Welche Felder heikel sind, entscheidet die Host-App. Leer bleibt der
  Schlüssel aus der Definition heraus.

### Behoben

- **Editor: `ui.showSensitive` ging beim Speichern verloren.** `toDefinition` baut das `ui`
  eines Eingabe-Schritts neu auf und kannte den Schlüssel nicht.
- **E2E:** Abnahme 9.15-14 las die Aktionsliste, bevor der Schritt gewechselt hatte, und
  scheiterte gelegentlich.

Keine Änderung an Ports oder an der Form der HTTP-API. Host-Apps mit eigener Oberfläche
sollten die Meldung auch an Checkbox und Datei-Feld zeigen.

## [3.5.1] – 2026-12-04

### Behoben

- **Demo-Backend** (`backend/demo/services.php`): Der Schritt «API-Aufruf» (`api_call`,
  `ApiCallStepRule`), der Endpunkt-Speicher (`DataSourceAdmin`, `DataSources`) und die
  Verwaltung der Veröffentlichungen waren nicht verdrahtet. Mit der Konfiguration «echt»
  fehlten deshalb der Bereich «Endpunkte», der Reiter «Veröffentlichungen» und die Aktion
  im Editor. Basis-Adresse der Veröffentlichungen über `WF_DEMO_PUBLIC_URL`.
- **Seed** leert auch `wf_rest_endpoint` und `wf_publication`.
- **E2E (echtes Backend):** neuer Test für Fähigkeiten, Aktion `api_call`, Endpunkt anlegen
  und Reiter «Veröffentlichungen».

Keine Änderung an Engine, Ports oder HTTP-API; die Host-App muss nichts tun.

## [3.5.0] – 2026-12-04

Veröffentlichungen (öffentliche Start-Adressen) und eine Bremse für Bestätigungscodes je
Anfragendem. Beides entstand in der Coach-Admin (apollo29/wrkflw#36) und kommt hier ohne
deren Historie nach `v3`.

### Neu: Veröffentlichungen

- Öffentliche Adressen, über die Unbekannte einen Workflow starten, etwa
  `https://…/w/anmeldung`.
- **Engine:** Tabelle `wf_publication` (Migration `3.3.0-002-publication.sql`, auch in
  `schema.sql`), neuer Port `PublicationRepositoryInterface` mit
  `PdoPublicationRepository`, Regeln in `PublicationAdmin` (Name als Teil der Adresse,
  Pflichtangaben fest belegt oder aus der Adresse erlaubt) und `PublicationStarter` für die
  Host-App. Über `$protectedInputs` (an beiden) nennt die Host-App Angaben, die sie als
  Kennung liest; sie dürfen einen festen Wert haben, aber nie aus der Adresse kommen. Der
  Start lässt sie auch bei älteren Veröffentlichungen weg. Aus der Adresse kommen nur
  erlaubte Angaben, feste Werte gewinnen, der Kontext der Host-App (etwa `link`) über
  beide. Durchläufe tragen das Subjekt `publication`, jeder Start erhöht einen Zähler.
- **API, nur Admin:** `GET`/`POST /publications`, `GET`/`PUT`/`DELETE /publications/{name}`.
  Die Routen gibt es nur, wenn die Host-App `ApiServices::$publications` mit dem Präfix der
  Adressen liefert; `GET /capabilities` meldet dann `publications: true`.
- **Client:** Reiter «Veröffentlichungen» mit Startangaben, fertiger Adresse samt
  «Kopieren» und einem Hinweis, wenn der Workflow Daten schreibt.
- Den Start selbst, mit Captcha und Ratenbegrenzung, bietet die Host-App an.

### Sicherheit

- **Bestätigungscodes: niemand sperrt eine Person mehr aus.** Bisher galt «je Adresse
  höchstens fünf Mails pro Stunde» für alle zusammen. Wer die Kennung einer Person kannte,
  konnte also fünfmal «Code senden» drücken und sie für eine Stunde aussperren. Jetzt
  zählt die Grenze je Adresse und Anfragendem (`MAX_PER_HOUR`, 5); je Adresse gehen
  insgesamt höchstens `MAX_PER_HOUR_OVERALL` (20) Mails pro Stunde hinaus. Nach aussen
  sieht es weiter gleich aus (ADR 13, Nachtrag 3.5).
  - Neuer Port `RequestOriginInterface`: Die Host-App nennt den Anfragenden, etwa die IP.
    Neuer letzter Konstruktor-Parameter `$origin` von `OtpRequestAction`, optional.
  - Neuer Port `RequesterAwareOtpThrottleInterface` (erweitert `OtpThrottleInterface`
    um `acquireFrom`). `PdoOtpThrottle` setzt ihn um; Spalte `requester_key` in
    `wf_otp_throttle` (Migration `3.4.0-001-otp-requester.sql`, auch in `schema.sql`).
  - Abwärtskompatibel: `OtpThrottleInterface` bleibt unverändert. Eigene Bremsen von 3.3
    und Host-Apps ohne `$origin` behalten das Verhalten von 3.3.

### Migration

- Neu: `3.3.0-002-publication.sql` und `3.4.0-001-otp-requester.sql`. Die Dateien tragen
  die Nummern aus der Coach-Admin, wo sie schon laufen; der Migrator merkt sich Dateinamen
  und holt fehlende in Reihenfolge nach, auch neben `3.4.0-001-rest-endpoint.sql`.
- Host-App: für Veröffentlichungen `ApiServices::$publications` setzen; für die Bremse je
  Anfragendem `RequestOriginInterface` an `OtpRequestAction` übergeben.

## [3.4.0] – 2026-12-04

Neuer Schritt «API-Aufruf»: Endpunkte an REST-Verbindungen mit JSON Schema für den
Payload, Zuordnung der Felder im Editor, leere optionale Teile werden nicht gesendet
(ADR 14).

### Engine

- **Endpunkte** (`RestEndpoint`, Tabelle `wf_rest_endpoint`, Migration
  `3.4.0-001-rest-endpoint.sql`): Name, Verbindung, Methode, relativer Pfad mit
  `{parametern}`, JSON Schema des Payloads (nur POST/PUT/PATCH) und Felder der Antwort
  (Name → Punkt-Pfad). Neuer Port `RestEndpointRepositoryInterface` (PDO und In-Memory);
  Verwaltung über `DataSourceAdmin` mit Protokoll. Eine Verbindung mit Endpunkten lässt
  sich nicht löschen; ohne Schreiberlaubnis sind nur GET-Endpunkte möglich.
- **Schema-Prüfung** mit `opis/json-schema` (Draft 2020-12). Erlaubt sind `type`,
  `properties`, `required`, `items`, `enum`, `format`, Grenzen und interne `$ref`; Varianten
  (`oneOf`, `anyOf`, `allOf`, `not`, `if`, …) werden mit klarer Meldung abgewiesen.
- **`PayloadBuilder`**: baut den Payload aus Schema und Zuordnung. `{{variable}}` übernimmt
  den Wert mit Typ, sonst wird Text gefüllt und in den Schema-Typ umgewandelt. Arrays mit
  festen Einträgen (`items`) oder je Element einer Liste (`each` + `item`). Leere optionale
  Felder, Objekte, Arrays und Array-Einträge fallen weg; `false` und `0` bleiben; `default`
  wird nicht eingesetzt. Danach Prüfung gegen das Schema; Fehler nennen nur Pfad und Regel,
  keine Werte (`PayloadInvalidException`, kein erneuter Versuch).
- **Aktion `api_call`** (`ApiCallAction`): Endpunkt, Pfad- und Query-Parameter, Payload,
  Ergebnis unter `as` (Standard `api`): `<as>Status`, `<as>Ok` und `<as>_<feld>` aus den
  Antwort-Feldern. 404 ist ein Ergebnis (`Ok` = false); andere 4xx scheitern dauerhaft,
  408/425/429/5xx und Netzfehler werden wiederholt. Prüfregel `ApiCallStepRule`
  (Endpunkt, Pfad-Parameter, Pflichtfelder).
- **API:** `GET /api-endpoints` (Katalog für den Editor), `GET|POST /data-sources/endpoints`,
  `GET|PUT|DELETE /data-sources/endpoints/{name}`; `capabilities.apiEndpoints`; die
  Verwendung einer Verbindung nennt ihre Endpunkte. OpenAPI 3.4.0.

### Client

- **Datenquellen → Endpunkte:** neuer Bereich mit Editor (Methode, Pfad mit erkannten
  Parametern, Schema als Text mit Prüfung im Browser und Serverfehlern am Feld,
  Antwort-Felder, Protokoll). Die Verbindung zeigt verwendende Endpunkte und sperrt das
  Löschen.
- **Schritt «API-Aufruf»:** neue Karte und Art. Das Formular zeigt das Schema als Baum
  (Typ, Format, Auswahlwerte, Beschreibung, «Pflicht»); je Feld eine Variable, ein eigener
  Wert oder nichts. Objekte verschachtelt; Arrays als feste Einträge, aus einer Liste
  (`item`/`item.<feld>`) oder als ganze Variable. Vorschau des Payloads mit denselben
  Weglass-Regeln; die Ergebnis-Variablen stehen Folgeschritten zur Verfügung.
- **Prüfungen im Editor:** `api_endpoint_missing`, `api_param_missing`,
  `api_required_unmapped` (Fehler), `api_unknown_field` (Hinweis).
- **Demo:** Verbindung «Demo-CRM» mit Endpunkt «Kontakt anlegen» (verschachtelte Adresse,
  optionale Telefonliste) und Ablauf «Kontakt im CRM anlegen»; Speicher-Schlüssel
  `wrkflw-demo-v3.14`.
- **E2E:** Endpunkt anlegen und Schritt «API-Aufruf» belegen (`e2e/api-call.spec.ts`).
  Editor-Tests warten vor dem Umbenennen auf den Wechsel des Schritts.

### Migration

- `backend/migrations/3.4.0-001-rest-endpoint.sql` ausführen (siehe `docs/migration-v3.md`).
- Host-App: `ApiCallAction` und `ApiCallStepRule` registrieren, den Endpunkt-Speicher an
  `DataSourceAdmin` (`endpoints:`) und `DataSources` übergeben.

## [3.3.0] – 2026-12-04

Startkontext im Schritt «Workflow», Bremse für Bestätigungscodes über Durchläufe hinweg,
Reiter «Datenquellen» nur bei Bedarf und Korrekturen im Editor.

### Startkontext im Schritt «Workflow» (F-39)

- **Engine:** `start_workflow` kennt `config.inputs` (Feld → `{{variable}}` oder Text mit
  Platzhaltern). Genau eine Variable übernimmt den Wert mit seinem Typ; leer heisst
  «nicht gesetzt»; Zuordnungen gehen gleichnamigen Werten des Eltern-Ablaufs vor. Das Kind
  erhält weiter den ganzen öffentlichen Kontext.
- **API:** Die Struktur in `GET /workflows` nennt den Startkontext (`inputs`: Name,
  Beschriftung, Pflicht).
- **Editor:** Der Schritt «Workflow» zeigt den Startkontext des gewählten Ablaufs; je Feld
  eine verfügbare Variable oder ein eigener Wert. Ein Pflichtfeld ohne Zuordnung und ohne
  gleichnamige Variable ist ein Fehler (`workflow_input_missing`). Beim Wechsel des Ziels
  fallen Zuordnungen zu unbekannten Feldern weg.
- **Demo:** «Archivierung» verlangt ein Aktenzeichen; «Antrag prüfen» ordnet es zu.

### Weitere Änderungen

- **Sicherheit:** Die Bremse für Bestätigungscodes liess sich umgehen. Die Sperre «keine
  zweite Mail in 60 s» stand nur im Kontext des Durchlaufs und galt nur für die zuletzt
  eingegebene Kennung. Wer zwischen Kennungen wechselte (A, B, A …) oder neue Durchläufe
  startete, löste jedes Mal eine Mail an A aus, und eine Obergrenze pro Stunde fehlte.
  Jetzt fragt `otp_request` vor jeder Mail den neuen Port `OtpThrottleInterface`: je
  Kennung und je Adresse eine Mail pro Minute, je Adresse höchstens fünf pro Stunde
  (`OtpRequestAction::MAX_PER_HOUR`), über Anfragen und Durchläufe hinweg. Der Port sieht
  nur Hashes. Gebremst sieht es nach aussen aus wie eine unbekannte Kennung (ADR 13,
  Nachtrag 3.3).
  - `PdoOtpThrottle` legt die Sendungen in der neuen Tabelle `wf_otp_throttle` ab
    (Migration `3.3.0-001-otp-throttle.sql`, auch in `schema.sql`).
  - Der neue letzte Konstruktor-Parameter `$throttle` von `OtpRequestAction` ist
    optional. Ohne ihn gilt die Sperre wie in 3.2.0 nur im Durchlauf; Host-Apps mit
    öffentlichen Links sollten ihn setzen.
- **Neu:** `GET /capabilities` meldet, welche optionalen Teile die Host-App eingeschaltet
  hat, bisher nur `dataSources`. Die Route kommt hinzu, bestehende Antworten bleiben gleich.
  Im Client lädt `WfCapabilities` die Angabe einmal und teilt sie.
- **Korrektur Oberfläche:** Ohne eingeschaltete Datenquellen fehlen die Routen unter
  `/data-sources`, der Reiter «Datenquellen» erschien aber trotzdem und zeigte beim Öffnen
  «404 Not Found». Jetzt erscheint er nur, wenn `dataSources` gilt. Wer die Seite direkt
  aufruft, liest eine Erklärung, und es gehen keine Anfragen an die fehlenden Routen.

- **Korrektur Editor:** Laden und unverändert Speichern änderte Text-Vergleiche. Der
  Assistent liest `ja`, `true` und Zahlen als Boolean bzw. Zahl (E-27), und 3.1.1 nahm
  jedes Literal auf: aus `context['a'] == 'ja'` wurde `== true`, aus `'nein'` ein
  `false`, aus `'5'` die Zahl 5. Im Assistenten öffnet sich jetzt nur, was er unverändert
  zurückschreiben kann (`assistantCondition()`); alles andere steht wortgleich unter
  «Erweitert». Schon so gespeicherte Versionen repariert das nicht.
- **Korrektur Editor:** Die Sonst-Zeile ist ein eigener Zustand (`mode: 'else'`) und wird
  nicht mehr aus dem leeren Feld abgeleitet. Bisher blieb nur eine per «Bedingung…»
  geöffnete Karte stehen; jede andere fiel beim Leeren des Felds und bei «Assistent» auf
  einen Ausdruck, den der Assistent nicht abbildet, zur Sonst-Zeile zurück, und auch die
  geöffnete verschwand beim Umbenennen des Schritts (9.14). Die Knopf-Ausgänge, die die
  Karte «Bestätigungscode» anlegt, sind entsprechend Sonst-Zeilen.
- **Korrektur Editor:** Der Wechsel nach «Erweitert» schrieb einen leeren Assistenten als
  `true` über den Ausdruck. Er nimmt die Bedingung jetzt nur mit, wenn sie eine hat, und
  der Weg zurück übernimmt einen Ausdruck, der in den Assistenten passt.
- `EditorTransition.mode` kennt zusätzlich `'else'`; ohne Bedingung gespeicherte
  Übergänge laden als `'else'` statt als `'raw'` mit `true`.

## [3.2.0] – 2026-12-03

Neuer Schritt «Bestätigungscode» (ADR 13).

- **Aktion an interaktiven Schritten:** Ein interaktiver Schritt darf eine `action`
  tragen; sie läuft beim Ereignis (nur bei den in `actionOn` genannten) nach dem
  Übernehmen der Eingaben und vor der Wahl des Übergangs.
  - `ActionResult::reject()` lehnt die Eingabe ab: Kontext gespeichert, Schritt bleibt,
    API 422 `input_rejected` mit `details.fields`.
  - Ein technischer Fehler lässt den Durchlauf unverändert: 503 `action_failed`.
- **Bestätigungscode:** `otp_request` sucht zur eingegebenen Kennung einen Datensatz und
  schickt einen 6-stelligen Code an dessen E-Mail-Feld (Vorlage mit `{{otpCode}}` oder
  Standardtext). `otp_verify` prüft ihn und liest wie der Datencheck ID und gewählte
  Felder in den Kontext.
  - Unbekannte oder mehrdeutige Kennung: keine Mail, gleiches Verhalten nach aussen.
  - Nur ein Hash im internen Kontext; keine zweite Mail innerhalb 60 s; Ablauf und
    Versuche je Code.
- **Editor:** Karte «Bestätigungscode» legt «Code anfordern» und «Code prüfen» verbunden
  an; Formulare für Tabelle, Suchfeld, E-Mail-Feld, Vorlage, Gültigkeit, weitere Felder
  und Versuche; eigene Farbe und Symbole; Prüfungen und Kontext-Variablen.
- **Runner:** Eine abgelehnte Eingabe erscheint am Feld statt im Fehler-Banner; das
  Code-Feld hat `autocomplete="one-time-code"`.
- **Verlauf:** nennt keine internen Ergebnis-Namen mehr.
- **Demo:** Ablauf «Bestätigung per Code» (Code 123456).

## [3.1.1] – 2026-11-06

Korrekturen aus der Umstellung der Coach-Admin.

- **Korrektur:** `ApiFactory::mount()` scheiterte in Host-Apps mit DI-Container
  (`AppFactory::create(null, $container)`, etwa PHP-DI): Slim bindet Gruppen-Closures an
  den Container, und die Gruppen der API waren statische Closures. Sie sind jetzt
  aufrufbare Objekte (`RouteGroup`); Test in `MountTest`.
- **Korrektur Editor:** Eine zusammengesetzte Bedingung wie
  `context['a'] == true and context['b'] == true` landete im Assistenten, der Wert
  verschluckte den Rest des Ausdrucks, und beim Speichern wurde daraus
  `context['a'] == 'true and …'`. `parseCondition()` nimmt jetzt nur ein Literal als
  Wert (Text, Zahl, `true`/`false`); alles andere bleibt im Modus «Ausdruck».
- **Korrektur Editor:** Ein automatischer Schritt ohne Aktion und ohne Ausgang gilt als
  Ende des Ablaufs, wie in der Engine, und nicht mehr als Fehler «Keine Aktion gewählt».
  Abläufe aus 2.x enden so (`done`) und liessen sich nicht aktiv speichern.

## [3.1.0] – 2026-11-05

Für die Umstellung der Coach-Admin.

- **`ApiFactory::mount()`** hängt die API als Gruppe in eine bestehende Slim-Anwendung
  (z. B. unter `/api/v1/wf`).
  - Zugriff, Body-Parsing und Fehlerformat gelten nur dort (`ErrorBoundaryMiddleware`).
  - Ein optionaler Guard entscheidet je Route nach den Rollen der Host-App
    (`RouteGuardMiddleware`, 403 `forbidden`).
  - ADR 11, Nachtrag.
- **Korrektur:** `WorkflowEngine\Version::ENGINE` meldet die echte Version (3.0.0 meldete
  noch `3.0.0-dev`); `docs/openapi.yaml` trägt 3.1.0.
- **HTML-Editor:** hebt auch Bausteine der Host-App `{{>name}}` hervor
  (`placeholderMatches()`), nicht nur Werte `{{feld}}`.

## [3.0.0] – 2026-11-05

Neubau von Engine und Client. Wer von 2.x kommt, folgt [`docs/migration-v3.md`](docs/migration-v3.md).

**Neu**
- **Datenmodelle** statt Lese- und Schreib-Ports.
  - Abläufe lesen und schreiben nur freigegebene Felder.
  - Ablage in der Datenbank, über REST, im Arbeitsspeicher oder eigen (ADR 9).
- **REST-Datenquellen ohne Code:**
  - Verbindungen mit verschlüsselten Zugangsdaten
  - SSRF-Schutz
  - Beispielabruf
  - Trigger mit Sperrfrist
  - Protokoll (ADR 10)
- **HTTP-API v3:**
  - Zugriff über einen Port mit Admin-Recht
  - ein Fehlerformat (ADR 11)
  - Abbrechen von Durchläufen
  - Zähler und Struktur für die Übersicht
- **Client 3.0** (ADR 12): Übersicht, Editor, Instanzen, Runner, Vorlagen mit
  E-Mail-tauglichen Tabellen, Datenquellen.
  - standalone und zoneless
  - Tokens, 12er-Raster, hell und dunkel
  - alle Texte aus einem Katalog
- **Demo** mit Ersatz-Backend oder mit Engine und MariaDB (`backend/demo/`, Beispieldaten
  9.13, `docs/demo.md`).
- **Abnahme** 9.14–9.16 als Playwright-Suiten, gegen beide Backends
  (`docs/abnahme.md`).

**Bricht gegenüber 2.x**
- **Engine und Ablage:**
  - Die Ports `DataProviderInterface`, `DataCatalogInterface`, `DataWriterInterface` und
    `DataWriteCatalogInterface` entfallen; Datenmodelle ersetzen sie.
  - Neues Schema über `bin/migrate.php`.
  - `WF_SECRET_KEY` für Datenquellen.
- **HTTP-API:** Fehler überall als `{error: {code, message, details?}}`;
  `/data-catalog` heisst `/data-models`; Statuscodes und Codes siehe Migration Kapitel 5.
- **Client:** neue API (`provideWorkflowAdmin`, `workflowAdminRoutes`,
  `<wf-workflow-runner>`); Angular ≥ 22.2.

### Neubau 3.0 – Phase 12: Demo, Abnahme, Release

- **Abnahme 9.15** (Punkte 1–14) als `e2e/abnahme.spec.ts`, breit und bei 375 px.
  `docs/abnahme.md` ordnet jedem Punkt aus 9.14–9.16 seinen Beleg zu.
- **Echtes Backend für die Demo:**
  - Host-App `backend/demo/services.php`: Ablage in MariaDB, Datenmodell `antrag` auf
    `demo_antraege`, Mail-Log, Datenquellen
  - Seed `backend/demo/seed.php` mit den Beispieldaten 9.13
  - Demo-Konfiguration `echt` mit Proxy
  - Suite `e2e-echt/` als eigener CI-Job mit MariaDB
- **Trigger:** wählbar sind alle Datenmodelle mit «Suchen», auch die der Host-App (bisher
  nur REST-Modelle).
- **Doku:** ADR 12 «Client-Architektur v3»; Migrationsleitfaden um Client und Coach-Admin
  ergänzt; README mit Installation und Demo.

### Neubau 3.0 – Phase 11: Datenquellen-UI

- **Reiter «Datenquellen»** (9.16) mit den Bereichen Verbindungen, Datenmodelle und Trigger.
  Bereich und Auswahl stehen in der Adresse (`?bereich=modelle&id=antrag`).
- **Verbindungen** (F-133 bis F-139):
  - Basis-URL nur `https://`; die Begründung der Engine erscheint am Feld
  - Anmeldung: keine, Bearer-Token, API-Schlüssel mit Kopfzeile, Benutzername und Passwort
  - Zugangsdaten nur «Hinterlegt»/«Ersetzen», nie angezeigt; Ersetzen speichert sofort
  - «Verbindung testen» zeigt nur Statuscode und Dauer
- **Datenmodelle** (F-140 bis F-143):
  - Vorgänge Laden/Suchen/Ändern/Anlegen mit erlaubten Methoden; leerer Pfad = aus
  - Trefferliste, Teilmenge
  - «Beispiel abrufen» als Baum; ein Klick übernimmt einen Wert als Feld
  - «schreibbar» nur mit Ändern oder Anlegen; «×» beim ID-Feld und bei verwendeten Feldern
    gesperrt, mit Grund
- **Trigger** (F-144, F-145):
  - nur Datenmodelle mit «Suchen», nur aktive Abläufe
  - Bedingungen (UND) mit Werten nach Feldtyp
  - Startkontext aus den Eingaben des Ablaufs, Pflichtangaben geprüft
  - Takt in Minuten oder Stunden (mindestens 5 Minuten), Sperrfrist, Schalter «Aktiv»
  - «Jetzt prüfen» zählt Treffer und startet nichts
- **Gemeinsam:**
  - Löschen gesperrt, solange verwendet
  - Feldfehler der Engine am Feld
  - Schutz vor ungespeicherten Änderungen auch beim Wechsel von Auswahl und Bereich
  - Protokoll je Objekt mit den letzten 5 Einträgen
- **Behoben:** Der Umschalter (Datenquellen-Bereiche, Vorlagen-Art) springt zurück, wenn
  der Wechsel wegen ungespeicherter Änderungen abgelehnt wird.
- **Demo:** Ersatz-Backend für `/data-sources/*` mit Verbindung `antrag-api`,
  REST-Modell `antrag`, Trigger `offene-antraege` und Protokoll.

### Neubau 3.0 – Phase 10: Vorlagen und HTML-Editor

- **Reiter «Vorlagen»** (9.11, E-40 bis E-43):
  - Liste je Art (E-Mail/Seite), Auswahl in der Adresse, «+ Vorlage»
  - ID (nach dem ersten Speichern fest), Name, Betreff, Inhalt mit Vorschau
  - Verwendung «Ablaufname · vN · Schritt» mit Link in den Editor
  - Löschen mit Rückfrage samt Anzahl Verwendungen; 409 `in_use` zeigt den Grund
  - Pill und Rückfrage bei ungespeicherten Änderungen, auch beim Wechsel der Vorlage (E-08)
- **HTML-Editor** (E-44 bis E-48, F-70 bis F-72):
  - Werkzeuggruppen Text, Struktur, Ausrichtung, Bearbeiten, Platzhalter, Einfügen, Ansicht
  - E-Mail-Tabellen (3×3 mit Kopfzeile, Zeile/Spalte ±): Inline-Rahmen und -Abstände,
    Breiten in Prozent; «2 Spalten» als Layout-Tabelle
  - Bild-URL inline, Bild-Upload über `provideWorkflowAdmin({ uploadImage })`; keine Daten-URLs
  - eigener Platzhalter, Vorschläge aus den verwendenden Abläufen
  - HTML-Quelltext und Vorschau mit Beispielwerten im abgeschotteten `iframe`
- **Sicherheit (Engine):** `send_email` escapt Kontextwerte im HTML-Inhalt; der Betreff
  bleibt Klartext. `PlaceholderRenderer::render()` hat dafür die Option `html`.
- **Demo:** Vorlagen speichern, löschen und Verwendung im Ersatz-Backend; neue Vorlage
  `antrag-ok` mit Tabelle und Button für den Schritt `bestaetigung`; Demo-Bildupload.

### Neubau 3.0 – Phase 9: Runner

- **`<wf-workflow-runner [instanceId]>`** stellt Durchläufe generisch dar (F-50, F-85):
  - Titel, Beschreibung und Seitenvorlage; Platzhalter werden escaped
  - Text-, Ja/Nein-, Anzeige- und Datei-Felder, vorbelegt aus dem Kontext
  - ein Knopf je Ereignis mit seiner Beschriftung (F-52)
  - «Ein Schritt zurück», nur wenn möglich (F-56)
  - Warte-, Lauf-, End- und Fehlerzustände in Klartext (F-22, F-23)
  - Ausgänge `finished` und `stepChange`
- **Doppelklicksicher (Q-04):** jedes Absenden mit `Idempotency-Key`; nach einem Netzfehler
  sendet «Erneut versuchen» denselben Schlüssel.
- **Datei-Upload über die Host-App** (F-54): `provideWorkflowAdmin({ uploadFile })`.
  - Eine Ablehnung erscheint mit Grund am Feld, und der Schritt bleibt offen.
  - Bei Erfolg geht der zurückgegebene Wert mit dem Ereignis.
  - Ohne Funktion erscheint ein Hinweis.
- **Admin:** «Bearbeiten» im Reiter «Instanzen» öffnet wartende Durchläufe unter
  `instanzen/:id`. Editor, Instanzen und Runner werden erst bei Bedarf geladen.
- **Demo:** Seite «Durchspielen» (Workflow starten und durchspielen). Das
  Ersatz-Backend startet Durchläufe, verarbeitet Ereignisse samt Idempotenz und «zurück».
  Der Demo-Upload nimmt PDF bis 5 MB an.

### Neubau 3.0 – Phase 8: Übersicht und Instanzen

- **Übersicht «Workflows»** (9.2, E-60 bis E-68):
  - eine Zeile je Workflow mit Vorschaubild (gleiche Berechnung wie die Ablauf-Vorschau,
    verkleinert statt abgeschnitten), Name, ID, Version, Status, Schritten, Durchläufen und
    Änderungsdatum
  - Suche und Statusfilter; Zeile öffnet den Editor, auch per Tastatur
  - ältere Versionen im Aufklapper: «Ansehen» öffnet schreibgeschützt, «×» entfernt nach
    Rückfrage, gesperrte Versionen mit Grund
  - leere Zustände; auf schmalen Flächen Karten mit dem Bild oben
- **Instanzen:**
  - Statusfilter (in der Adresse), Tabelle mit Workflow und Version, Subjekt, Schritt in
    der Farbe seiner Art, Status mit Fehlergrund, nächstem Lauf und Aktualisierung
  - «Verlauf» klappt den Verlauf in Sätzen auf, nur mit Feldnamen (F-90, F-91)
  - **Durchlauf abbrechen** mit Rückfrage (offener Punkt 4); «Weitere laden» in Schritten
    von 50
- **API:** `GET /workflows` liefert `olderRunning`, die laufenden Durchläufe auf älteren
  Versionen («1 laufend auf v2», E-66).
- **Demo:** Beispieldurchläufe nach 9.13 mit Verlauf, Fehlschlag, Timer und Abbrechen;
  `antrag-pruefung` in drei Versionen, `mahnung` als Entwurf.
- **Korrekturen:**
  - Linkfarbe der Grundstile überschreibt keine Knöpfe mehr.
  - Breite Tabellen scrollen in ihrer Zone statt der ganzen Seite.

### Neubau 3.0 – Phase 7: Editor

- **Editor als eigene Seite** (`workflows/neu`, `workflows/:id`, `workflows/:id/v/:version`
  schreibgeschützt):
  - Kopfleiste mit Status und Ansicht, Meldungen, Ablauf-Vorschau, Seitenspalte und Detail
    (3/9 von 12 Spalten), «Schritt hinzufügen» mit sechs Karten
  - Store mit Signals (`EditorStore`) statt mutierter Objekte
- **Ablauf-Vorschau:** Verzweigungen mit Spuren, Zusammenführung und einspurigem Rest
  (Port aus 2.x); Knopftext statt «SONST», wenn ein Ausgang nur an einem Knopf hängt;
  einklappbar mit Speicherung.
- **Schritte:**
  - Formulare je Art: Interaktiv mit Eingabefeldern und Datei-Prüfung, Automatisch mit
    Aktionsfeldern nach Typ, Timer, Workflow, Datencheck, Daten schreiben mit Bedingung
    «Nur wenn / Sonst»
  - Umbenennen zieht Übergänge und Start-Schritt mit; doppelte Namen sind gesperrt.
  - Löschen schliesst die Lücke und lässt sich rückgängig machen.
  - Schrittliste per Tastatur bedienbar.
- **Übergänge:** Sonst-Zeile und Bedingungskarte; «Bedingung…» öffnet den Assistenten
  (sechs Vergleiche, Ausdruck sichtbar), «Erweitert» für eigene Ausdrücke, Knopftext und
  Vorschau der Knöpfe an interaktiven Schritten.
- **Laufende Prüfung:** lokal sofort und beim Server (`/workflows/validate`, entprellt);
  Hinweise erscheinen am Schritt, in der Liste und im roten Kasten. «Aktiv» speichert nur
  ohne Hinweise, Entwurf und Inaktiv auch mit.
- **Weitere Funktionen:**
  - JSON-Ansicht mit Übernahme; ungültiges JSON bleibt mit Meldung stehen.
  - Speichern in der JSON-Ansicht speichert den Text.
  - Schutz vor Verlust beim Verlassen.
- **HTML-Editor** (TipTap 3) für E-Mail-Inhalte:
  - Formatierung, Listen, Link und Knopf mit Adresse im Editor statt Browser-Dialog
  - Platzhalter aus den Kontext-Variablen
  - wird erst bei Bedarf geladen (`@defer`)
- **Definition wie v3 sie liest:** Knopftext am Übergang (`label`), Seitenvorlage in
  `ui.template`, kein `ui.events`; die 2.x-Schlüssel `ui.eventLabels` und `ui.templateId`
  werden weiter gelesen.
- **Demo:** Ersatz-Backend im Browser mit dem Beispiel `antrag-pruefung`; E2E-Tests für den
  Editor.

### Neubau 3.0 – Phase 6: Client-Fundament

- **Gestaltung:** `styles/wf.css` mit Tokens `--wfb-*` nach dem Design-Canvas (hell und
  `data-theme="dunkel"`), 12er-Raster mit Container Queries (breit, mittel, schmal mit
  44-px-Touch-Zielen) und Grundstilen. Wird als Asset der Library ausgeliefert.
- **Bausteine:** `wf-icon` (sechs Schritt-Arten und Werkzeug-Icons), `button[wfButton]`,
  `wf-segment` (Radiogruppe mit Pfeiltasten), `wf-pill` mit Statusfarben, `wf-field`
  (verknüpft Label, Hinweis und Fehler per ARIA), `wf-banner`, Rückfrage-Dialog auf
  `<dialog>`, Meldungen mit «Rückgängig» (`WfToastService`), Darstellung hell/dunkel/System.
- **Texte:** Katalog `MESSAGES_DE` mit `WfI18n`/`wfT`; die Host-App ersetzt Texte über
  `provideWorkflowAdmin({ messages })`. Ein Test sucht feste Texte in Templates.
- **Konfiguration und API:** `provideWorkflowAdmin({ apiBaseUrl, apiKey | authToken,
  messages, theme })`; `WorkflowApi` für alle Routen der API v3 mit Fehlern als
  `WfApiError`; Listen als `httpResource` (`WorkflowResources`). Der Anmelde-Header geht
  nur noch an `apiBaseUrl` (der Interceptor aus 2.x schickte ihn an jede Adresse).
- **Shell und Routen:** `workflowAdminRoutes` mit den Reitern Workflows, Instanzen, Vorlagen
  und Datenquellen (vorerst Platzhalter). Schutz vor Verlust ungespeicherter Änderungen
  (E-08): `wfUnsavedChangesGuard` mit «Verwerfen / Im Editor bleiben / Speichern und
  verlassen» und `wfBeforeUnload()`.
- **Demo:** Admin-Oberfläche unter `/admin`, alle Bausteine unter `/bausteine`; E2E für
  Reiter, Tastatur, Dialog, Dunkelmodus und 375 px.

### Neubau 3.0 – Phase 5: HTTP-API

- **Routen** (`WorkflowEngine\Http`, ADR 11):
  - aus 2.x übernommen: starten, anzeigen, aktueller Schritt, Ereignis, zurück, Verlauf,
    Definitionen, Aktionen, Vorlagen
  - neu: `GET /instances` mit Filtern und Anzahl je Status, `POST /instances/{id}/cancel`,
    `GET /workflows` mit Struktur und Zählern, `GET /workflows/{id}/versions[/{v}]`,
    `POST /workflows/validate`, `GET /data-models` (ersetzt `/data-catalog`),
    `GET /upload-handlers` (endlich registriert, neuer Port `UploadHandlerCatalogInterface`)
  - `/data-sources/{connections,models,triggers,audit}` mit Test, Beispielabruf,
    «Jetzt prüfen» und Verwendung; nur mit Admin-Recht
- **Zugriff über einen Port:** `AccessResolverInterface` liefert Person und Admin-Recht
  (F-104); mitgeliefert `ApiKeyAccessResolver` (`WF_API_KEY`) und `OpenAccessResolver`
  (nur Entwicklung). Ohne Zugriff 401, Datenquellen ohne Admin-Recht 403.
- **Ein Fehlerformat** `{error: {code, message, details?}}` überall, auch beim Löschen
  einer Version; Übersetzung der Ausnahmen an einer Stelle (`ErrorMapper`), 500 ohne
  Einzelheiten.
- **Speichern:** «Aktiv» nur fehlerfrei; Entwurf und Inaktiv mit Prüffehlern möglich
  (`validation` in der Antwort).
- **Zugangsdaten** erscheinen in keiner Antwort; Tests prüfen alle Datenquellen-Antworten
  und das Protokoll.
- `api/index.php` lädt die Verdrahtung der Host-App über `WF_API_BOOTSTRAP`.
- `docs/openapi.yaml` v3 (OpenAPI 3.1); ein Test gleicht sie mit den Routen ab.
- `InMemoryWorkflowRepository` setzt jetzt auch Definitionsverwaltung und Instanzliste um
  (gleiche Regeln wie die PDO-Ablage).

### Neubau 3.0 – Phase 4: REST-Datenquellen und Sicherheit

- **REST-Datenmodelle** (`WorkflowEngine\Rest`, ADR 10): `RestConnection` und
  `RestModelSpec` (Vorgänge Laden/Suchen/Ändern/Anlegen mit Pfad, Trefferliste, Teilmenge,
  Feldpfade) werden zu einem `DataModel` mit Persistenz `rest`. `RestPersistence` liest und
  schreibt verschachteltes JSON; Abläufe sehen keinen Unterschied zur Datenbank.
- **Zugangsdaten:** `SodiumSecretStore` (secretbox, `WF_SECRET_KEY`, alte Schlüssel in
  `WF_SECRET_KEYS_OLD`), `Secret` erscheint nie im Klartext in Logs, Dumps oder JSON;
  `bin/rotate-secret-key.php` für Schlüssel erzeugen und wechseln (F-135).
- **SSRF-Schutz:** `UrlGuard` (nur HTTPS, interne Adressbereiche gesperrt, Allowlist) und
  `SafeHttpClient` (angeheftete IP, geprüfte Weiterleitungen, Zeit- und Grössenlimit,
  F-136, F-144).
- **Fehlerarten:** 404 = nicht gefunden, 429/5xx/Netz = technisch mit Wiederholung, andere
  4xx = dauerhaft; Meldungen ohne Antworttext.
- **Verwaltung:** `DataSourceAdmin` mit allen Prüfungen und Sperren, Verbindungstest,
  Beispielabruf, Trigger-Prüfung und Protokoll (`AuditLogInterface`, F-145). Neue Ports
  `RestConnectionRepositoryInterface`, `RestModelRepositoryInterface`,
  `AdminTriggerRepositoryInterface`, `ModelUsageQueryInterface`, `TriggerSourceInterface`.
- **Admin-Trigger:** `AdminTriggerSource` liefert dem Runner fällige Trigger mit Takt und
  Sperrfrist (`WorkflowRunner::addTriggerSource()`).
- **Ablage:** Migration `3.0.0-002-rest.sql` (`wf_rest_connection`, `wf_rest_model`,
  `wf_trigger`, `wf_audit`), `PdoDataSourceStore`; Integrationstests prüfen, dass keine
  Zugangsdaten im Klartext in der Datenbank stehen.

### Neubau 3.0 – Phase 3: Ablage, Hintergrundlauf, Migration

- **Ablage in MariaDB:** `PdoWorkflowRepository` für Engine, Definitionsverwaltung,
  Instanzliste und Warteschlange des Hintergrundlaufs; `PdoTemplateRepository`.
  Zeitpunkte kommen aus der Uhr, auch `updated_at` und der Verlauf.
- **Neue Ports nach Nutzer:** `DefinitionRepositoryInterface` (speichern, Übersicht mit
  Zählern und Struktur fürs Vorschaubild, Versionen, Entfernen mit Grund,
  Vorlagenverwendung inkl. Seitenvorlagen), `InstanceQueryInterface` (Liste mit Filter,
  Anzahl je Status), `InstanceQueueInterface` (fällige Durchläufe belegen) und
  `TriggerLockInterface` (Sperrfrist).
- **Speichern:** «Entwurf»/«Inaktiv» überschreibt nur, solange kein Durchlauf auf die
  aktuelle Version verweist; sonst entsteht eine neue Version (ADR 3, Nachtrag).
  Abgebrochene Durchläufe zählen nicht als laufend.
- **Hintergrundlauf:** `WorkflowRunner::tick()` weckt fällige Durchläufe, nimmt hängende nach
  der Lease wieder auf und startet Trigger mit Sperrfrist je Datensatz (`PdoTriggerLock`,
  F-143, offener Punkt 2). Fehler betreffen nur ihren Durchlauf. `bin/run-workflows.php`
  lädt den Runner der Host-App über `WF_BOOTSTRAP`.
- **Migration:** `SchemaMigrator` und `bin/migrate.php` legen eine leere Datenbank an oder
  ziehen eine 2.x-Datenbank nach (`migrations/3.0.0-001-v3.sql`). Laufende 2.x-Durchläufe
  und 2.x-Definitionen funktionieren danach unverändert. Leitfaden: `docs/migration-v3.md`.
- **Doppelklick:** Ein bereits angewendetes Ereignis ist auch dann ein No-op, wenn der
  Durchlauf inzwischen beendet ist.
- Integrationstests gegen MariaDB: Repository, `SKIP LOCKED` mit zweiter Verbindung, Lease,
  Vorlagen, Sperrfrist, Migration aus 2.x und der Beispielablauf 9.13 Ende-zu-Ende mit
  Runner.

### Neubau 3.0 – Phase 2: Datenmodelle

- **Datenmodelle** (`WorkflowEngine\Model`, ADR 9) ersetzen die Ports `DataProviderInterface`,
  `DataCatalogInterface`, `DataWriterInterface` und `DataWriteCatalogInterface`. Ein Modell
  beschreibt Felder mit Typ (Text, Zahl, Ja/Nein, Datum, Zeitpunkt) und Zuordnung zur
  Ablage, Freigaben je Feld und Vorgang, eine feste Teilmenge und Regeln (F-110 bis F-128).
  Die Host-App legt Modelle im Code fest: `DataModel::define('antrag', 'Anträge')->…->build()`.
- **DataGateway** mit genau vier Vorgängen (laden, suchen, ändern, anlegen): prüft Freigaben
  und Typen, wendet Regeln an, schreibt nur Geändertes und gibt die Herkunft (Ablauf,
  Version, Durchlauf, Schritt) an die Persistenz weiter. «Nicht gefunden» und «nichts
  geändert» sind Antworten, keine Fehler.
- **Persistenzen** über `PersistenceInterface`: `PdoTablePersistence` für Tabellen der
  Host-App (quotierte Bezeichner, gebundene Werte, Teilmenge bei jedem Vorgang, Typumwandlung
  für MariaDB) und `InMemoryPersistence`. Eigene Persistenzen registriert die Host-App.
- **check_data / write_data** neu auf Datenmodellen, Definitionsformat unverändert (F-114).
  `write_data` schreibt nur Geändertes; `<as>Count` zählt die tatsächlich geänderten Felder.
  Ein Wert, der nur aus einem Platzhalter besteht, behält seinen Typ.
- **Dauerhafte Fehler** (`PermanentFailureInterface`): ungültige Werte, Regelfehler, fehlende
  Freigaben und unbekannte Modelle lassen den Durchlauf sofort fehlschlagen, ohne die
  Wiederholungen nach Q-01.
- **Prüfung beim Speichern:** `DataModelStepRule` (Modelle, Felder, Freigaben, kein «alle
  Felder») und `KnownActionRule` (nur registrierte Aktionen) melden Fehler am Schritt (F-118).
- **Katalog** für Editor und API, abgeleitet aus den Modellen (`DataCatalog`).
- **Trigger:** Port `TriggerInterface` mit `TriggerStart`; `ModelSearchTrigger` startet je
  Treffer einer Suche einen Durchlauf mit zugeordnetem Startkontext.
- Der Beispielablauf `antrag-pruefung` aus 9.13 läuft jetzt vollständig, mit Datencheck und
  Daten schreiben gegen das Modell `antrag` aus 5.6. 157 Unit-Tests, dazu
  Integrationstests der Tabellen-Persistenz gegen MariaDB.

### Neubau 3.0 – Phase 1: Engine-Kern

- **Definitionen:** `DefinitionParser` liest das 2.x-Format unverändert (F-114) und erkennt
  doppelte Schrittnamen schon im JSON, statt sie stillschweigend zu überschreiben.
  Schritt-Arten, Instanz-Status und Verlaufsarten sind Enums mit den Werten aus 2.x.
- **Prüfung:** `DefinitionValidator` liefert einen `ValidationReport` mit Fehlern je
  Schritt und Übergang (Code, Text), alle auf einmal (F-05, F-06). Neu: negative
  Wartezeit. Erweiterungspunkt `StepRuleInterface` für Prüfungen der Host-App (F-118).
- **Engine:** aufgeteilt in `TransitionSelector`, `EventPayloadFilter`, `RetryPolicy`,
  `IdempotencyGuard`, `WakeTimeCalculator` und `BackTargetFinder`. Zeit kommt über
  PSR-20 (`psr/clock`); Einstellungen über `EngineOptions`.
- **Abbrechen:** `WorkflowEngine::cancel()` (offener Punkt 4). Ein abgebrochenes Kind weckt
  den wartenden Eltern-Ablauf mit `subWorkflow.status = cancelled`; ein abgebrochener
  Eltern-Ablauf bricht sein erwartetes Kind mit ab. Der Rücksprung (F-56) bleibt wie in 2.x.
- **Eingabefilter:** Standard ist jetzt `Enforce` (ADR 6, offener Punkt 1).
- **Robuster:** Ereignisse werden nur an wartenden interaktiven Schritten angenommen, nicht
  an Durchläufen, die auf ein Kind warten; ein zu früh geweckter Durchlauf bleibt
  unverändert; eine Mail ohne Empfänger oder mit fehlender Vorlage ist ein technischer
  Fehler mit Wiederholung statt eines stillen Versands.
- **Bedingungen:** nur `context`, `now` (aus der Uhr), `days()`, `hours()`, `minutes()` und
  Funktionen, die die Host-App über `ExpressionFunctionProviderInterface` freigibt (F-100).
- **Platzhalter:** `PlaceholderRenderer` für alle Aktionen, mit Pfaden (`{{subWorkflow.status}}`)
  und `{{now}}`, `{{now.datetime}}`, `{{now.year}}`.
- **Aktionen:** `send_email` und `start_workflow` mit lesbarer Bezeichnung für den Editor;
  `ActionResult` statt magischer Rückgabeschlüssel.
- 93 Unit-Tests mit In-Memory-Fakes und eingefrorener Uhr, darunter der Beispielablauf
  `antrag-pruefung` aus 9.13 auf beiden Pfaden.

### Neubau 3.0 – Phase 0: Fundament

- Neues Gerüst für Engine und Client auf dem Branch `v3` (ADR 8).
- Backend: PHP ≥ 8.4, Slim 4, Symfony ExpressionLanguage/HttpClient 7.4, libsodium;
  PHPUnit 12, PHPStan Level max, php-cs-fixer (PSR-12). `WorkflowEngine\Version` mit
  Engine- und API-Version.
- Integrationstests gegen MariaDB über `WF_DB_DSN`; die Basisklasse räumt die
  Test-Datenbank vor jedem Test vollständig auf.
- Frontend: Angular 22 zoneless, Library `@apollo29/workflow-client` 3.0.0-dev und
  Demo-App; Unit-Tests mit Vitest, End-to-End mit Playwright (breit und 375 px).
- CI für `main` und `v3`: Backend gegen PHP 8.4 und 8.5 mit MariaDB, Frontend mit
  Builds, Vitest und Playwright.
