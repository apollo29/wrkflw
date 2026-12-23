# Umstieg von 3.x auf 4.0

Dieser Leitfaden beschreibt, was eine Host-App beim Umstieg auf Engine und Client 4.0 tun muss
und was unverändert bleibt. Der Abschnitt «Ablauf» nennt die Reihenfolge, die Kapitel 1 bis 8 die
Einzelheiten.

Wer noch auf 2.x ist, passt zuerst den Code nach [migration-v3.md](migration-v3.md) an und liest danach hier
weiter. Die Datenbank hebt 4.0 direkt von 2.x, der Zwischenhalt bei 3.x ist nicht nötig.

## Ablauf

### Voraussetzungen

| Was | 3.7 | 4.0 |
| --- | --- | --- |
| PHP | ≥ 8.4 | ≥ 8.4, neu mit `ctype`, `filter` und `mbstring` (wegen `illuminate/database`) |
| Symfony (ExpressionLanguage, HttpClient) | 7.4 oder 8 | gleich |
| `illuminate/database` | – | 12 oder 13, kommt mit |
| Slim | kommt mit | der Host verlangt selbst `slim/slim` ≥ 4.14 und `slim/psr7` ≥ 1.7 |
| Laravel | frei | ≥ 13; Laravel 12 lehnt Composer ab |
| Datenbank | MariaDB ≥ 10.6, MySQL 8 | MariaDB ≥ 10.6, MySQL ≥ 8.4, SQLite |
| Angular | ≥ 22.2 | gleich |

### Was betrifft mich?

| Ihre App … | … dann |
| --- | --- |
| bietet die REST-API über Slim an | Slim selbst verlangen, sonst entfernt Composer es (Kapitel 1) |
| setzt keinen Guard, und nicht alle angemeldeten Personen sind Admins | Admin-Recht oder Guard einrichten, **bevor** 4.0 live geht (Kapitel 1) |
| ruft die REST-API mit eigenem Code auf | Content-Type und Typen prüfen (Kapitel 1) |
| wertet `InstanceStatus`, `StepType` oder `HistoryKind` mit `match` aus, oder in TypeScript mit `Record<InstanceStatus, …>` | neue Fälle ergänzen (Kapitel 4) |
| setzt `TemplateRepositoryInterface` oder `DefinitionRepositoryInterface` selbst um | neue Methoden ergänzen (Kapitel 6) |
| verschickt E-Mails mit Links auf Apps (`msteams:`, `whatsapp:`, `webcal:`) oder `host:port` ohne `https://` | Vorlagen und Abläufe prüfen, solche Adressen werden zu `#` (Kapitel 6) |
| hat eigenes CSS oder eigene Tests für das Innere der Angular-Seiten | anpassen (Kapitel 7) |
| hat `options` von Hand in Definitionen geschrieben | Listen prüfen (Kapitel 5) |
| hat Felder mit `type` `date`, `number` oder `select` von Hand geschrieben (ab 4.1) | Werte prüft neu der Server (Kapitel 5) |
| hat einen eigenen vollständigen Textkatalog (`WfMessages`) | neue Schlüssel ergänzen (Kapitel 7) |
| lädt etwas aus `vendor/apollo29/workflow-engine/backend/demo` | eigene Kopie anlegen; der Ordner fehlt neu im Composer-Paket |
| setzt Trusted Types | Policy ergänzen (Kapitel 7) |
| vergleicht `Version::API`, `API_VERSION` oder nutzt `isCompatibleEngine()` | erwartet neu 4 statt 3; ein Client 4.0 meldet eine Engine 3.x als unpassend |

### Schritt für Schritt (Slim und Angular)

Engine und Client gehören in dasselbe Deployment. Zuerst auf einer Kopie der Datenbank durchspielen.

1. **Vorbereiten, noch mit 3.x:** Rechte klären. Wer ruft Verwaltungs-Routen auf, und liefert der Resolver für
   diese Personen `admin: true`? Definitionen nach `options` durchsuchen,
   Vorlagen und Abläufe nach nicht erlaubten Adressen (Abfrage in Kapitel 6).
2. **Anhalten:** den Cron des Hintergrundlaufs stoppen und die App in den Wartungsmodus setzen. Laufende
   Durchläufe dürfen warten; sie gehen mit 4.0 weiter.
3. **Datenbank sichern.**
4. **Engine:** Slim im selben Aufruf nennen.

   ```bash
   composer require apollo29/workflow-engine:^4.0 slim/slim:^4.14 slim/psr7:^1.7
   ```

5. **Datenbank heben.** Von 3.7.0 her erscheint `Angewendet: 4.0.0-001-approval`, ab 4.1 dazu
   `4.1.0-001-draft-off` (setzt Entwürfe über einer aktiven Version auf «Inaktiv», [ADR 3](adr/0003-definition-versioning.md)) und
   `4.1.0-002-definition-deleted` (neue Spalte `wf_definition.deleted_at`, überall leer); ein zweiter
   Aufruf meldet, dass nichts zu tun ist.

   ```bash
   php vendor/apollo29/workflow-engine/backend/bin/migrate.php
   ```

   Betroffene Abläufe waren schon vorher ausgeschaltet und bleiben es. Sie stehen in der Ausgabe von `migrate.php`
   und als `workflow.draft_switched_off` im Log. Wer sie vorher sehen will:

   ```sql
   SELECT d.id, d.version, d.name FROM wf_definition d
   WHERE d.status = 'draft' AND d.active = 1 AND 'active' = (
     SELECT g.status FROM wf_definition g WHERE g.id = d.id AND g.status <> 'draft' ORDER BY g.version DESC LIMIT 1
   );
   ```

   Einschalten: im Editor öffnen, prüfen und als «Aktiv» speichern.

   Eigene Abfragen auf `wf_definition`: Bis 4.0 trug die neueste Version `active` = 1, ab 4.1 jene, die über Starts
   bestimmt. Ein Entwurf daneben hat 0. Startbar ist die Version mit `active = 1 AND status = 'active'`.
   Wer Abläufe löscht (ab 4.1, Kapitel 6), ergänzt `deleted_at IS NULL`: Versionen mit beendeten Durchläufen bleiben
   gekennzeichnet stehen. Wer nichts löscht, merkt von der Spalte nichts.

   Zurück von 4.1 auf 4.0.1 geht ohne Eingriff in die Datenbank. Dort ist aber jeder Ablauf aus, der einen Entwurf
   neben der aktiven Version hat, bis ihn jemand «Aktiv» speichert oder 4.1 wieder läuft. Ein Entwurf, den 4.0.1 neu
   anlegt, schaltet den Ablauf auch danach unter 4.1 aus. Gelöschte Abläufe mit beendeten Durchläufen erscheinen auf
   4.0.1 wieder in der Übersicht, als «Inaktiv»: Sie starten nicht. Dort nicht wieder einschalten.

   Liegt das Paket als Subtree oder Symlink (`path`-Repository) im Projekt, findet das Skript den Autoloader der App
   unter Umständen nicht («Class … not found»). Dann vorgeben:

   ```bash
   php -d auto_prepend_file="$PWD/vendor/autoload.php" vendor/apollo29/workflow-engine/backend/bin/migrate.php
   ```

6. **Client:** Er bringt `@apollo29/workflow-elements` in derselben Version aus derselben Registry mit. Das
   Token braucht `read:packages`.

   ```bash
   npm install @apollo29/workflow-client@^4.0.0
   ```

7. **Prüfen,** bevor der Cron wieder läuft:
   - als Admin: Übersicht, ein Workflow im Editor, Instanzen, Vorlagen;
   - als gewöhnliche Person: `GET /workflows` ergibt 403, der eigene Durchlauf lässt sich öffnen und absenden;
   - einen wartenden Durchlauf aus 3.x weiterführen;
   - Seitenvorlagen im Runner ansehen (Kapitel 7).
8. **Cron starten.** Timer, die in der Pause fällig wurden, holen die nächsten Läufe nach (je Lauf bis zu 50).

Der alte PHP-Code läuft weiter: Die Namen aus 3.x und die Klassen `Pdo*` bleiben bis 5.0. Umstellen lässt er sich
danach in Ruhe (Kapitel 1 und 2).

### Zurück auf 3.7

Der sichere Weg ist der alte Code mit der Sicherung aus Schritt 3; was seither geschah, geht dabei verloren.

**Von 3.7.0 her geht es auch ohne die Sicherung,** solange niemand Neues aus 4.0 benutzt hat. Die Migration legt nur die
Tabelle `wf_approval` und einen Eintrag in `wf_schema_version` an, beides stört 3.7 nicht. Vorher
prüfen, beide Zahlen müssen 0 sein:

```sql
SELECT COUNT(*) FROM wf_instance WHERE status = 'rejected';
SELECT COUNT(*) FROM wf_definition WHERE definition LIKE '%"approval"%';
```

3.7 kennt weder den Status `rejected` noch die Schrittart `approval`: Schon ein abgelehnter Durchlauf lässt dort die
ganze Instanzliste scheitern. Danach Engine und Client gemeinsam zurücksetzen
(`composer require apollo29/workflow-engine:^3.7`, `npm install @apollo29/workflow-client@^3.7.0`). Geprüft ist
das nur für 3.7.0. Von einem älteren Stand und von 2.x her die Sicherung nehmen.

## 1. Kern ohne Slim, REST-API als Adapter (#42, ADR 16)

Der Vertrag der REST-API (`docs/openapi.yaml`) bleibt gleich: Routen, Fehlerformat und
Antworten. Neu verlangt die Verwaltung ohne Guard das Admin-Recht (nächster Abschnitt).
Neu dazu kommen Freigaben (Kapitel 4) und die freiwilligen Angaben `create` und `revision` (Kapitel 6).

### Verwaltung nur mit Admin-Recht (#83, ADR 11)

**Betrifft Hosts ohne Guard,** also mit `ApiFactory::create()`, `api/index.php` oder
`ApiFactory::mount()` ohne letztes Argument. Dort antwortet die API Personen ohne
Admin-Recht (`Access::$admin`) neu mit 403 `forbidden`, ausser bei diesen Routen
(`WorkflowEngine\Api\Routes::WITHOUT_ADMIN`):

| Ohne Admin-Recht | Routen |
| --- | --- |
| Starten | `POST /workflows/{def}/instances` |
| Ein Durchlauf | `GET /instances/{id}`, dazu `/current-step`, `/events`, `/back` |
| Vorlage eines Schritts | `GET /templates/{id}`, nur Seitenvorlagen; Vorlagen für Mails ergeben 404 |
| Freigaben | `/approvals*` (welche, entscheidet die Rolle) |

Was zu tun ist:

- **Alle, die Abläufe pflegen, sind Admins:** nichts. `ApiKeyAccessResolver` und
  `OpenAccessResolver` geben das Admin-Recht schon.
- **Personen lesen den Verlauf ihres Durchlaufs** (`GET /instances/{id}/history`, etwa den Grund einer
  Ablehnung): Das ging bisher ohne Guard. Neu gibt ihn der Guard frei.
- **Eigene Rollen dazwischen:** einen Guard setzen. Er entscheidet dann allein, wie in 3.x;
  Datenquellen und Veröffentlichungen verlangen das Admin-Recht weiterhin immer.
  `ApiFactory::create()` nimmt ihn neu als drittes Argument. `api/index.php` kennt keinen
  Guard; wer einen braucht, schreibt einen eigenen Einstieg mit `ApiFactory::create()`.

```php
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\Routes;

ApiFactory::create($services, $resolver, static fn (string $route, Access $access): bool => $access->admin
    || in_array($route, [...Routes::WITHOUT_ADMIN, 'GET /workflows', 'GET /instances'], true));
```

**Nicht abgedeckt, das prüft weiterhin der Host:**

- **Wem ein Durchlauf gehört.** Sonst kann jede angemeldete Person, die eine ID kennt, ein fremdes offenes
  Formular **samt heiklen Werten lesen und absenden**. Das betrifft `GET /instances/{id}`, `/current-step`,
  `/events` und `/back`.
- **Wer welchen Ablauf starten darf,** und für wen (`subjectType`, `subjectId`): Beides wählt der Browser.
- **Mit eigenem Guard:** welche Vorlagen offen sind. Der Guard kennt nur die Route.

Ein Beispiel steht in [`backend/demo/host/index.php`](https://github.com/apollo29/wrkflw/blob/v4/backend/demo/host/index.php)
(nur im Repository). In Laravel übernimmt es die Integration
([`docs/laravel.md`](laravel.md), «API und Rechte»). Wer gestartet hat, merkt sich die Engine neu
(`WorkflowInstance::startedBy()`); über die API von selbst, im eigenen Code mit `start(…, startedBy: $actor)`.

### Slim-Hosts (`ApiFactory::create()` oder `::mount()`)

1. **Slim selbst verlangen.** `apollo29/workflow-engine` bringt Slim nicht mehr mit; es
   steht nur unter `suggest`:

   ```bash
   composer require apollo29/workflow-engine:^4.0 slim/slim:^4.14 slim/psr7:^1.7
   ```

   Wer nur die Engine nennt, verliert Slim: Composer entfernt es, weil es niemand mehr verlangt. Ohne diese
   beiden Pakete scheitert das Laden von `WorkflowEngine\Http\ApiFactory`.
   Dasselbe gilt für den Einstieg `backend/api/index.php`.
2. **Ohne Guard:** den Abschnitt oben beachten. Sonst nichts Pflicht: `ApiFactory::create()`, `ApiFactory::mount()`, Guard,
   `ApiKeyAccessResolver`, `OpenAccessResolver` und die Konstanten `ApiFactory::*_ROUTES`
   bleiben, wie sie sind.
   Ausnahme `backend/api/index.php`: Gibt die Bootstrap-Datei ein Array zurück, muss es genau
   `[ApiServices, AccessResolver]` sein. Sonst antwortet jede Anfrage mit 500, statt auf `WF_API_KEY`
   oder `WF_API_OPEN` zurückzufallen.
3. **Empfohlen, bis 5.0 Pflicht:** die neuen Namen verwenden. Die alten bleiben als
   veraltete (`@deprecated`) Unterklassen bzw. Unterschnittstellen:

   | 3.x (veraltet) | 4.0 |
   | --- | --- |
   | `WorkflowEngine\Http\ApiServices` | `WorkflowEngine\Api\ApiServices` |
   | `WorkflowEngine\Http\DataSources` | `WorkflowEngine\Api\DataSources` |
   | `WorkflowEngine\Http\Publications` | `WorkflowEngine\Api\Publications` |
   | `WorkflowEngine\Http\Access` | `WorkflowEngine\Api\Access` |
   | `WorkflowEngine\Contracts\AccessResolverInterface` | `WorkflowEngine\Http\AccessResolverInterface` |

   Ein eigener Resolver darf schon jetzt `?WorkflowEngine\Api\Access` zurückgeben. Ein
   Guard mit dem Parametertyp `WorkflowEngine\Http\Access` funktioniert nur, solange auch
   der Resolver ein `Http\Access` liefert; am einfachsten wechseln Resolver und Guard
   zusammen auf `Api\Access`.

### Unlesbare und falsch getypte Anfragen (#88)

Schreibende Routen lehnen ab, was sie bisher still übergingen, und speichern dann nichts (422 `validation_error`):

- **Body ohne JSON-Objekt:** abgeschnittenes JSON, eine Liste, ein Text oder ein anderer Content-Type. Clients müssen
  `Content-Type: application/json` (oder `…+json`) schicken. HTML-Formulare nimmt die API nicht mehr an; bisher las der
  Slim-Adapter sie mit. Ein leerer Body und `{}` bleiben erlaubt, ebenso `[]`, das PHP aus einem leeren Array macht.
  Ein Objekt mit den Schlüsseln `0`, `1`, … ist nach dem Lesen nicht von einer Liste zu unterscheiden und gilt als solche.
- **Falscher Typ in einem bekannten Feld:** etwa `subjectId: 5` statt `"5"`, `active: "true"` statt `true` oder
  `context` als Text. `details.fields` nennt alle betroffenen Felder, in Listen als `fields.1.writable`, nie den Wert.
  `null` gilt weiter als «nicht angegeben», unbekannte Felder bleiben ohne Wirkung. Die Typen stehen in `openapi.yaml`.

Zuerst kommt immer das Recht (401, 403, bei Freigaben und in Laravel auch 404). Eigene Adapter lesen den Body am besten
mit `ApiRequest::decodeBody()`; was sie sonst übergeben und kein Objekt ist, ergibt ebenfalls 422.

### Entfallen oder verschoben

Nur relevant, wer diese Klassen direkt benutzt hat:

- Die Controller (`InstanceController`, `DefinitionController`, `CatalogController`,
  `TemplateController`, `DataSourceController`, `PublicationController`) sind entfallen.
  Ihre Logik steckt in `WorkflowEngine\Api\Handler\*`; aufgerufen wird sie über
  `WorkflowApi::handle()`.
- `AccessMiddleware`, `RequireAdminMiddleware` und `RouteGuardMiddleware` sind entfallen.
  401, 403 und der Guard laufen in `WorkflowApi::handle()`. Das Request-Attribut
  `wf.access` (`Access::ATTRIBUTE`) wird nicht mehr gesetzt.
- `JsonIo` schreibt nur noch Antworten (`@internal`); die Lesehilfen stehen als Methoden
  am `ApiRequest` (`arg()`, `intArg()`, `query()`, `queryInt()`, `string()`,
  `required()`, `object()`).
- `ConflictException` und `RequestValidationException` liegen jetzt in
  `WorkflowEngine\Api` statt in `WorkflowEngine\Http`.
- `ErrorMapper::respond()` gibt es weiter; die Übersetzung der Engine-Ausnahmen steckt in
  `ApiError::fromThrowable()`.

### Hosts ohne Slim (z. B. Laravel)

Für Laravel 13 bringt das Paket Ablage, Migrationen, Hintergrundlauf, Mail, API und Rechte fertig mit:
[`docs/laravel.md`](laravel.md). **Achtung:** Es meldet sich selbst an und trägt Migrationen, Scheduler
und Routen unter `/wrkflw/api` ein. Wer schon selbst verdrahtet hat, setzt vor dem nächsten `artisan migrate` dasselbe Präfix
(`WF_TABLE_PREFIX`) oder schaltet die Anmeldung ab. Laravel 12 ist nicht mehr möglich.

Die Engine lässt sich ohne `slim/*` und ohne PSR-7 installieren. Die Endpunkte bietet der
Host über eigene Routen an: je Eintrag aus `WorkflowApi::routes()` eine Route, die die
Anfrage in ein `ApiRequest` übersetzt und das Ergebnis als JSON schreibt. Zugriff,
Admin-Bereiche, Guard, Prüfung der Eingaben und Fehlerformat erledigt `WorkflowApi`.

Skizze für einen eigenen Adapter, hier mit den Mitteln von Laravel (dort besser die fertigen Routen nehmen). Wem
ein Durchlauf gehört, prüft sie nicht:

```php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Rest\Actor;

$api = new WorkflowApi($services, guard: fn (string $route, Access $access): bool => /* Rollen */ true);

Route::prefix('wf')->middleware('auth')->group(function () use ($api): void {
    foreach ($api->routes() as $route) {
        Route::match([$route->method], $route->path, function (Request $request) use ($api, $route) {
            $user = $request->user();
            $out = $api->handle($route->key, new ApiRequest(
                access: $user === null ? null : new Access(new Actor((string) $user->id, $user->name), $user->is_admin),
                args: $request->route()->parameters(),
                query: $request->query(),
                body: ApiRequest::decodeBody($request->getContent(), $request->headers->get('Content-Type') ?? ''),
                idempotencyKey: $request->header('Idempotency-Key'),
            ));
            $result = $out instanceof ApiError ? $out->toResult() : $out;

            return $result->payload === null
                ? response()->noContent($result->status, $result->headers)
                : response()->json($result->payload, $result->status, $result->headers, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
    }
});
```

Unbekannte Routen und falsche Methoden beantwortet das Routing des Hosts; für das
Fehlerformat der API gibt es `ApiError::notFound()` und `ApiError::methodNotAllowed()`.

## 2. Ablage über den Query-Builder, Schema über den Schema-Builder (#43, ADR 17)

Die Ablage schreibt kein SQL mehr von Hand. Sie läuft über den Query-Builder von
`illuminate/database` (^12 oder ^13), das Schema über dessen Schema-Builder. Unterstützt
sind MariaDB ≥ 10.6, MySQL ≥ 8.4 und SQLite (für Tests). Das Paket kommt als Abhängigkeit
mit, ohne `laravel/framework`.

### Datenbank heben (alle Hosts)

```bash
php vendor/apollo29/workflow-engine/backend/bin/migrate.php   # WF_DB_DSN oder DB_* wie bisher
```

- **3.x-Datenbank:** Der Lauf legt nur an, was seit 4.0 dazukam (Kapitel 4); bestehende
  Tabellen ändern sich nicht. Die Buchführung in `wf_schema_version` (Namen mit `.sql`) gilt weiter.
- **2.x-Datenbank:** Alle Migrationen seit 2.x laufen wie in 3.x, jetzt über den
  Schema-Builder und auch unter MySQL 8.4 (keine MariaDB-Syntax mehr).
- **Leere Datenbank:** Alle Tabellen werden angelegt.
- Eigenes Tabellen-Präfix und Einreihen in die Migrationen des Hosts: Kapitel 3.
- Aus PHP: `(new SchemaMigrator($connection))->migrate()`. Ein `\PDO` geht auch noch; die
  Pfade zu `schema.sql` und `migrations/` aus 3.x werden ignoriert.
- Die Rückgabe von `migrate()` hat sich geändert: Bei einer leeren Datenbank ist sie
  `['schema']` (`SchemaMigrator::FRESH`, in 3.x `['schema.sql']`), sonst die Namen der
  gelaufenen Migrationen **ohne** `.sql` (etwa `3.3.0-002-publication`). Das gilt auch für
  `appliedMigrations()`. Wer die Rückgabe auswertet, passt den Vergleich an; die Einträge
  in `wf_schema_version` aus 3.x bleiben, wie sie sind.
- `backend/schema.sql` und `backend/migrations/*.sql` gibt es nicht mehr. Wer sie selbst
  eingespielt hat (etwa über `docker-entrypoint-initdb.d`), ruft stattdessen
  `bin/migrate.php` auf.

### Verbindung übergeben

Die Klassen der Ablage nehmen eine `Illuminate\Database\Connection`:

| 3.x (veraltet, nimmt `\PDO`) | 4.0 (nimmt `Connection`) |
| --- | --- |
| `PdoWorkflowRepository` | `DatabaseWorkflowRepository` |
| `PdoTemplateRepository` | `DatabaseTemplateRepository` |
| `PdoTriggerLock` | `DatabaseTriggerLock` |
| `PdoOtpThrottle` | `DatabaseOtpThrottle` |
| `PdoPublicationRepository` | `DatabasePublicationRepository` |
| `PdoDataSourceStore` | `DatabaseDataSourceStore` |
| `PdoTablePersistence` | `DatabaseTablePersistence` |

Die `Pdo*`-Klassen bleiben bis 5.0 (`@deprecated`): Ein Host aus 3.x läuft ohne
Codeänderung weiter. Empfohlen ist der Wechsel auf die neuen Namen:

```php
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;

// Laravel: die Verbindung der App (Präfix und Transaktionen der App gelten mit)
$repo = new DatabaseWorkflowRepository(DB::connection(), $clock);

// Ohne Laravel (Slim): eigenständig über Capsule …
$db = DatabaseConnection::create([
    'driver' => 'mariadb', // oder 'mysql', 'sqlite'
    'host' => '127.0.0.1', 'port' => 3306, 'database' => 'workflow',
    'username' => 'workflow', 'password' => '…',
    'charset' => 'utf8mb4', 'collation' => 'utf8mb4_unicode_ci',
]);
// … oder aus einer DSN bzw. einem bestehenden PDO
$db = DatabaseConnection::fromDsn($dsn, $user, $password);
$db = DatabaseConnection::fromPdo($pdo);

$repo = new DatabaseWorkflowRepository($db, $clock);
```

### Hintergrundlauf (ADR 4, Nachtrag)

- Auf MariaDB und MySQL belegt `claimDue()` wie bisher mit `FOR UPDATE SKIP LOCKED`. Neu
  wiederholt es die Transaktion, wenn InnoDB sie als Deadlock abbricht (das kam bei
  parallelen Läufen schon in 3.x vor und brach den Lauf ab).
- Auf SQLite (und mit `ClaimStrategy::CompareAndSet` auch sonst) gilt der Ausweichweg
  «Vergleichen und Setzen»: kein Doppel, bei vielen parallelen Läufen kleinere Stapel.
- Ein Host, der `claimDue()` innerhalb einer eigenen Transaktion aufruft, bekommt einen
  Deadlock weiterhin als Ausnahme; `WorkflowRunner` ruft es ohne Transaktion auf.

### Eigene Abfragen auf die Tabellen

Wer die Tabellen der Engine selbst liest, findet sie unverändert (gleiche Namen, Spalten und
Indizes). JSON-Spalten sind auf MariaDB weiterhin `LONGTEXT` mit Prüfung.

## 3. Migrationen und Tabellen-Präfix (#44, ADR 17 Nachtrag)

### Welcher Weg für welchen Host

| Host | Weg |
| --- | --- |
| Eigenständig (Slim, Cron) | `bin/migrate.php` beim Deployment, mehrfach ausführbar |
| Eigenes PHP-Skript | `(new SchemaMigrator($connection, $names))->migrate()` |
| Laravel 13 | nichts, das Paket bringt die Migrationen mit ([`docs/laravel.md`](laravel.md)) |
| Andere mit eigenen Migrationen | je Name eine Migration des Hosts (unten) |

Alle Wege erkennen eine leere, eine 2.x- und eine 3.x-Datenbank selbst und behalten die
Daten. Vor dem Heben einer 2.x- oder 3.x-Datenbank eine Sicherung anlegen: MariaDB und MySQL
nehmen Schemaänderungen nicht zurück (Rückweg: Abschnitt «Ablauf»). Bricht ein Lauf ab, hilft ein
zweiter; er macht dort weiter.

- **Nur ein Lauf gleichzeitig.** Starten zwei Deployments die Migrationen zugleich, bricht
  meist einer mit «Table already exists» ab. Das Schema ist danach vollständig; im Zweifel
  noch einmal ausführen. In Laravel hilft `php artisan migrate --isolated`.
- **Kollation aus 2.x bleibt.** `wf_definition`, `wf_instance`, `wf_history` und `wf_template`
  behalten beim Heben die Kollation, mit der 2.x sie angelegt hat (die Vorgabe des Servers,
  etwa `utf8mb4_general_ci`), wie schon beim Umstieg auf 3.x. Neue Tabellen haben
  `utf8mb4_unicode_ci`. Die Engine verknüpft nur Tabellen gleicher Herkunft; wer in eigenen
  Abfragen mischt, gibt die Kollation an.

### In die Migrationen des Hosts einreihen

In Laravel 13 sind diese Dateien dabei. Ein anderer Host legt je Name aus
`Migrations::names()` eine an, in derselben Reihenfolge (hier in der Form von Laravel):

```php
// database/migrations/2026_12_21_000008_wrkflw_3_4_0_001_rest_endpoint.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Persistence\SchemaMigrator;

return new class extends Migration {
    public function up(): void
    {
        (new SchemaMigrator(DB::connection(), config('workflow.prefix', 'wf_')))->migrate('3.4.0-001-rest-endpoint');
    }
};
```

- `migrate($name)` wendet alles bis und mit dieser Migration an, was noch fehlt. Eine leere
  Datenbank bekommt beim ersten Aufruf das ganze Schema.
- `pending()` nennt die fehlenden Migrationen, ohne etwas zu ändern (etwa für einen
  Health-Check).
- `artisan migrate` und `bin/migrate.php` lassen sich mischen: Was angewendet ist, steht
  zusätzlich in der Tabelle `wf_schema_version` der Engine.

### Tabellen-Präfix

Der Standard bleibt `wf_`; wer nichts einstellt, muss nichts tun. Ein anderes Präfix bekommen
der Migrator und **alle** Klassen der Ablage:

```php
use WorkflowEngine\Persistence\Schema\TableNames;

$names = new TableNames('coach_wf_');           // 1 bis 32 Buchstaben, Ziffern oder _
(new SchemaMigrator($db, $names))->migrate();
$repo = new DatabaseWorkflowRepository($db, $clock, names: $names);
$templates = new DatabaseTemplateRepository($db, $names);
$store = new DatabaseDataSourceStore($db, $clock, $names);
$publications = new DatabasePublicationRepository($db, $clock, $names);
$approvals = new DatabaseApprovalRepository($db, $clock, $names);
$lock = new DatabaseTriggerLock($db, $names);
$throttle = new DatabaseOtpThrottle($db, $names);
```

`bin/migrate.php` und `bin/rotate-secret-key.php` lesen es aus `WF_TABLE_PREFIX`.

- **Vor der ersten Installation festlegen.** Die Engine benennt nichts um: Mit einem neuen
  Präfix legt der Migrator eine leere zweite Installation an, die alten Tabellen bleiben
  unberührt liegen.
- **Präfix der Verbindung (Laravel):** Der Builder setzt es zusätzlich davor, aus `app_` und
  `wf_` wird `app_wf_instance`. Eine Datenbank aus 2.x oder 3.x hat ihre Tabellen ohne dieses
  Präfix; dafür eine Verbindung ohne `prefix` verwenden, sonst findet die Engine sie nicht.
- `DatabaseTablePersistence` betrifft das nicht, sie liest die Tabellen der Host-App. Die
  veralteten `Pdo*`-Klassen kennen nur `wf_`.

## 4. Freigaben (#50, ADR 18)

Neu und freiwillig: Schritte der Art `approval`, die eine Person mit einer Rolle freigibt oder
ablehnt. Einrichten und Beispiel: [`docs/freigaben.md`](freigaben.md). Auch ohne Freigaben zu
beachten:

- **Schema:** Die Migration `4.0.0-001-approval` legt die Tabelle `wf_approval` an; bestehende
  Tabellen bleiben unverändert. Auf einer 3.x-Datenbank ist das die einzige,
  die der Lauf aus Kapitel 2 einspielt.
- **Neuer Status `rejected`:** `InstanceStatus`, `HistoryKind` und `StepType` haben neue Fälle.
  Ein `match` ohne `default` und eigene Oberflächen müssen sie kennen; `countByStatus()` und
  `counts` in `GET /instances` enthalten `rejected`. Der Angular-Client dieser Version kennt ihn.
- **`handleEvent()`** hat ein letztes, optionales Argument `?Actor $actor`. Hosts mit Freigaben
  geben es mit; die REST-API tut das selbst.
- **`POST /workflows/{def}/instances`** entfernt Schlüssel mit `__` aus `context`; die gehören
  der Engine (ADR 6).
- **`sensitive: true`** an einem Feld: `GET /instances/{id}` und `current-step` geben den Wert
  nicht mehr aus, ausser im offenen Formular, das ihn abfragt. Ohne diese Angabe ändert sich nichts.
- **Überlappende Einreichungen:** Ist der Schritt unterdessen abgeschlossen, meldet
  `handleEvent()` `InvalidStateException` (409), statt den Durchlauf zurückzusetzen.
- **`GET /capabilities`** enthält zusätzlich `approvals`.

Wer `ApprovalRepositoryInterface` oder `InstanceLockInterface` selbst umsetzt: Aufrufe von
`exclusively()` liegen ineinander, für denselben und für verschiedene Durchläufe (#62). Mit
Transaktionen heisst das Savepoints, wie sie `illuminate/database` von selbst setzt. Eine Ablage ohne
`InstanceLockInterface` und ohne Freigaben schützt gleichzeitige Aufrufe nicht voreinander.
`findInstance()` muss in einer Transaktion den neuesten Stand liefern, auf MySQL und MariaDB also
sperrend lesen (`lockForUpdate()`).

Ruft der Host die Engine in einer eigenen Transaktion auf, gelten ihre Sperren bis zu deren Ende, auch
nach blossem Lesen eines Durchlaufs. Die Reihenfolge «Eltern-Ablauf vor Kind» ist dann nicht
gesichert: Bei gleichzeitigen Aufrufen kann die Datenbank mit einem Deadlock abbrechen. Gespeichert ist
dann nichts; der Host wiederholt seine Transaktion, etwa mit `DB::transaction($work, 3)`.
Aktionen, die dabei schon nach aussen gewirkt haben (Mails, API-Aufrufe), laufen dann nochmals. Wo
möglich, die Engine darum ausserhalb einer Transaktion aufrufen.

**Start in einer Transaktion (#46).** Soll ein Durchlauf zusammen mit den eigenen Daten entstehen, gibt es
den Start in zwei Teilen. Bei einem Rollback ist nichts gespeichert und nichts verschickt. Dafür muss die
Engine dieselbe Datenbankverbindung nutzen wie die Transaktion des Hosts:

```php
$id = $db->transaction(function () use ($engine, $antrag): string {
    $antrag->save();

    return $engine->prepareStart('antrag-pruefen', ['id' => $antrag->id])->id; // führt keine Aktion aus
});
$engine->continueStart($id); // erst nach dem Commit
```

Stirbt der Prozess zwischen Commit und `continueStart()`, übernimmt der Hintergrundlauf den Durchlauf nach
Ablauf der Lease (Standard: 5 Minuten). Der Start läuft auch dann nur einmal, wenn beide zugleich kommen.
`start()` verhält sich unverändert. In Laravel erledigt das Paket beides: `start()` erkennt die offene
Transaktion selbst ([`docs/laravel.md`](laravel.md)).

Für Ereignisse und Freigaben gibt es das nicht. Ruft der Host `handleEvent()` nach seinem Commit auf und
stirbt der Prozess dazwischen, weiss die Engine nichts davon, und der Durchlauf wartet weiter. Darf das
nicht verloren gehen, merkt sich der Host das Ereignis in derselben Transaktion wie seine Daten und holt es
später nach, immer mit derselben `eventId`. Der Durchlauf geht damit nur einmal weiter.

**Vor einer doppelten Aktion schützt die `eventId` nicht.** Hat der Formularschritt eine Aktion und stirbt
der Prozess, während sie läuft, führt das Nachholen sie nochmals aus; eine Mail oder ein API-Aufruf kann
also zweimal hinausgehen. Gleich ist es bei automatischen Schritten, die der Hintergrundlauf nach einem
Absturz wiederholt. Eine Aktion, die das nicht verträgt, macht der Host wiederholbar:

- vor dem Ausführen prüfen, ob die Wirkung schon da ist (etwa an den eigenen Daten);
- der Gegenstelle einen Idempotenz-Schlüssel mitgeben, der bei der Wiederholung gleich bleibt, etwa aus
  Durchlauf, Schritt und Angaben. Kennt sie ihn schon, tut sie nichts.

### Bekannte Fehler in 3.x, behoben in 4.0

3.x sperrt einen Durchlauf nicht, während er bearbeitet wird. Bei fast gleichzeitigen Aufrufen kann
darum Folgendes geschehen; eine Korrektur gibt es nur in 4.0:

- **Abbruch (#62):** `cancel()` meldet Erfolg, der Ablauf läuft aber weiter, wenn gleichzeitig sein
  Unter-Ablauf endet oder abgebrochen wird oder gerade eine Aktion läuft.
- **Unter-Ablauf (#66):** Endet er sehr früh, wartet der Eltern-Ablauf dauerhaft auf ihn.

Bis zum Umstieg in 3.x nur den obersten Eltern-Ablauf abbrechen, nie Eltern- und Unter-Ablauf zugleich. Ein
zweiter Abbruch hilft nur, solange der Durchlauf noch läuft oder wartet; ist er `completed` oder `failed`, geht er
nicht mehr. Abfragen, die betroffene Durchläufe finden, stehen im [CHANGELOG](../CHANGELOG.md) unter 3.7.0.
**4.0 korrigiert Vergangenes nicht:** Durchläufe, die in 3.x hängen geblieben sind, vor oder nach dem Umstieg mit
diesen Abfragen suchen und abbrechen.

## 5. Beschriftungen in `options` (#45)

Ab 4.0 hat `options` an Feldern eine feste Bedeutung: Beschriftungen zu Werten. Runner, Formulare
ohne JavaScript und Freigaben zeigen damit die Beschriftung statt des Rohwerts. Das gilt auch für
Anzeigefelder im Angular-Runner. Betroffen ist, wer `options` selbst in Definitionen geschrieben
hat.

- **Ein einfacher Text in einer Liste gehört zum Wert seiner Position** (0, 1, …), nicht zu sich
  selbst: `["1", "2", "3"]` beschriftet den Wert `1` mit «2».
- Listen, deren Einträge zugleich Wert und Text sind, umschreiben: aus `["Rot", "Blau"]` wird
  `[{"value": "Rot"}, {"value": "Blau"}]`, mit eigenem Text `{"value": "Rot", "label": "Rubinrot"}`.
- Die Prüfung der Definition meldet solche Listen nicht, denn sie sind gültig. Eigene Definitionen
  darum vor dem Umstieg nach `options` durchsuchen.

Regel und Beispiele: [`schritt-ui.md`](schritt-ui.md).

### Datum, Zahl und Auswahl (ab 4.1, #106)

Felder mit `type` `date`, `number` oder `select` waren bis 4.0 Textfelder ohne Prüfung. Ab 4.1 zeigt sie die Oberfläche
passend an, und der Server lehnt Ungültiges ab ([ADR 27](adr/0027-feldarten.md)). Betroffen ist, wer diese Arten von Hand in
Definitionen geschrieben hat; der Editor bot sie nicht an. So finden sie sich:

```sql
SELECT id, version, status FROM wf_definition
WHERE definition LIKE '%"number"%' OR definition LIKE '%"date"%' OR definition LIKE '%"select"%';
```

- **Soll ein Feld alles annehmen,** den Typ auf `text` setzen.
- **Zahlen** stehen neu als Zahl im Kontext (`120` statt `"120"`). Vergleiche mit `==`, `<` und `>` wirken wie bisher; ein
  `===` mit einem Text in Bedingungen oder im Code der Host-App anpassen.
- **Telefon-, Kunden- und Kontonummern** gehören auf `text`: Als Zahl verlieren sie ohne Meldung führende Nullen, aus
  `0791234567` wird `791234567`. Solche Felder vor dem Umstieg ändern.
  **Laufenden Durchläufen hilft das nicht:** Sie bleiben auf ihrer alten Version und verlieren die Nullen beim nächsten
  Absenden des Formulars, auch wenn das Feld nicht mitkommt. Sie vorher abschliessen oder die Werte sichern.
- **`select` mit einer Liste einfacher Texte** (`["Neu", "Alt"]`): Der Text ist der gespeicherte Wert, nicht seine Position.
- Laufende Durchläufe behalten ihre Werte, bis das Formular mit dem Feld das nächste Mal abgesendet wird.
- **Startwerte** prüft der Server beim ersten Absenden, auch wenn das Feld nicht mitkommt: aus der Adresse eines öffentlichen
  Links (`urlInputs`), vom Start über die API oder von der Host-App. Ist einer ungültig, kommt die Meldung am Feld, und der
  Wert wird geleert. Wer Ereignisse selbst über die API sendet, kann so bei alten Durchläufen neue 422 erhalten. Knöpfe mit
  `skipRequired` prüfen nichts; danach kann ein ungeprüfter Wert im Kontext stehen.

## 6. Vorlagen und Abläufe: neu anlegen und veralteter Stand (#45)

Die REST-API bleibt für bestehende Aufrufe gleich: `POST /templates/{id}` und
`POST /workflows/{id}` ersetzen ohne Rückfrage. Neu und freiwillig sind `create: true` (nur neu anlegen, sonst 409 `exists`) und `revision` aus der
gelesenen Fassung (sonst 409 `stale`). Die Oberflächen nutzen es bei
Vorlagen und Abläufen.

**Nur mit eigener Ablage:** Wer `TemplateRepositoryInterface` selbst umsetzt, ergänzt zwei Methoden.
Beide müssen in einem Zug prüfen und schreiben, sonst gewinnt bei gleichzeitigen Anfragen doch die
letzte:

- `createTemplate(Template $template): bool`, etwa über den Primärschlüssel
- `replaceTemplate(Template $template, string $revision): bool`, in einer Transaktion mit gesperrter
  Zeile gegen `Template::revision()` verglichen

Wer `DefinitionRepositoryInterface` selbst umsetzt, ergänzt ebenso
`saveIf(WorkflowDefinition $definition, DefinitionStatus $status, ?string $revision): ?SavedVersion`:
verglichen mit `DefinitionRevision::of()` der neuesten Version; mit `null` darf es den Ablauf noch
nicht geben.

Ab 4.1 freiwillig: `DraftDiscardInterface` mit `discardDraft(string $id, string $revision): ?DraftDiscardBlock`.
Damit bietet der Editor «Entwurf verwerfen» an; ohne den Port fehlt der Knopf. Regeln:
[ADR 3](adr/0003-definition-versioning.md).

Ebenso freiwillig, ab 4.1:

- `DefinitionDeleteInterface` für «Workflow löschen»; ohne ihn fehlt der Knopf.
- `DefinitionLockInterface`: Start und Änderung desselben Ablaufs wirken nacheinander. Ohne ihn kann ein Durchlauf
  wie bisher auf einer eben überschriebenen oder ausgeschalteten Version beginnen. Wer Abläufe löschen lässt, setzt
  ihn ebenfalls um.

### Was der Editor anbietet (ab 4.1, #109)

Karten und Schritt-Arten, deren Aktion nicht registriert ist, zeigt der Editor nicht mehr. Wer mit einem Guard nur bestimmte
Routen erlaubt und Rollen liefert, nimmt `GET /roles` dazu. Alle Einstellungen: [Vorgaben für den Editor](editor-vorgaben.md).

### Abläufe löschen (ab 4.1, #115)

Übersicht und Editor bieten «Workflow löschen» bei ausgeschalteten Abläufen ohne laufende Durchläufe an, die REST-API
`DELETE /workflows/{def}?revision=…`, PHP `WorkflowRemover::delete()`. Beendete Durchläufe bleiben samt Verlauf lesbar;
fehlgeschlagene zählen als offen: zuerst fortsetzen oder abbrechen ([Betrieb](betrieb.md#fehlgeschlagene-durchläufe-fortsetzen)).
Der Knopf erscheint erst nach der Migration `4.1.0-002`.

- **Knopf ausblenden:** Attribut `hide-delete` oder Einstellung `hideDelete` (Elemente und Angular). Verbieten muss es
  der Server, mit einem Guard der Host-App für `DELETE /workflows/{def}`.
- **Vorher selbst prüfen:** Trigger-Klassen und Starts im Code der Host-App, die den Ablauf nennen, erkennt die Engine
  nicht. Danach scheitert ein Start mit «nicht gefunden»; bei Triggern steht `workflow.trigger_start_failed` im Log.
- **Ohne Laravel:** Laufen Trigger der Verwaltung oder Veröffentlichungen, ohne dass `ApiServices` ihre Teile
  (`dataSources`, `publications`) kennt, dort `remover: new WorkflowRemover(…)` mit beiden Ablagen angeben.
- **`prepareStart()`** in einer offenen Transaktion der Host-App lässt Speichern und Löschen dieses Ablaufs bis zu deren
  Ende warten.

### Adressen in E-Mails

Beim Versand ersetzt die Engine nicht erlaubte Adressen durch `#`. Das gilt für `send_email` und `otp_request`, für Vorlagen
und für Inhalte direkt im Schritt, auch wenn die Adresse aus einem Platzhalter kommt. Gespeichertes ändert sich nicht.

- **Links erlauben** `http`, `https`, `ftp`, `ftps`, `mailto`, `tel`, `callto`, `sms`, `cid`, `xmpp` und Adressen ohne Schema.
- **Bilder erlauben** `http`, `https`, `cid`, in `<img>` eingebettete Bilder (`data:image/…`) und Adressen ohne Schema.
- **Vor dem Umstieg prüfen:** Links auf Apps, etwa `msteams:` oder `whatsapp:`, Kalender-Abos (`webcal:`)
  und `host:port` ohne `https://` werden zu `#`. Dafür die `https`-Adresse des Dienstes nehmen. Die Abfrage unten findet
  betroffene Vorlagen und Abläufe.
- **Nachher erkennen:** Die Engine warnt im Log mit `workflow.email_address_replaced`: Ablauf, Durchlauf, Schritt, Vorlage
  und die Schemas aus der Vorlage. Die Adresse steht nicht dabei; `fromPlaceholder` zählt jene aus Platzhaltern. In Laravel
  geht die Warnung in den Kanal `log.channel`. Sonst dem Konstruktor von `SendEmailAction` und `OtpRequestAction` einen
  `logger` mitgeben, ohne ihn bleibt es still. Im Verlauf steht bei `send_email` zusätzlich `emailAddressesReplaced`.
- **Scheitert die Prüfung selbst,** geht die Mail nicht hinaus. `send_email` schlägt dann fehl. `otp_request` läuft nach
  aussen normal weiter, sonst wäre zu erkennen, dass es den Datensatz gibt; im Log steht
  `workflow.email_address_check_failed`.
- **Grenze:** Es ist kein vollständiger HTML-Filter. Geprüft sind `href`, `src`, `action` und `formaction`. Unverändert
  bleiben unter anderem `<script>`, `on…`-Attribute, `style`, `srcset`, `background`, `<object data>`, `<meta>` und
  SVG-Animationen. Wer Vorlagen schreiben darf, braucht weiterhin Vertrauen.

Abfrage für MariaDB und MySQL, läuft schon mit 3.x:

```sql
SELECT 'Vorlage' AS art, id, NULL AS version FROM wf_template
WHERE LOWER(body) REGEXP '(href|src|action)[[:space:]]*=[^a-z0-9/?#{&>]*(?!(https?|ftps?|mailto|tel|callto|sms|cid|xmpp):|data:image)[a-z][a-z0-9+.-]*:'
UNION ALL
SELECT 'Ablauf', id, version FROM wf_definition
WHERE LOWER(CAST(definition AS CHAR)) REGEXP '(href|src|action)[[:space:]]*=[^a-z0-9/?#{&>]*(?!(https?|ftps?|mailto|tel|callto|sms|cid|xmpp):|data:image)[a-z][a-z0-9+.-]*:';
```

Sie findet Adressen, die in der Vorlage oder im Schritt stehen. Adressen aus Platzhaltern und verschleierte
(`java&#115;cript:`) zeigt erst das Log.

Der HTML-Editor wendet dieselbe Regel im Quelltext-Modus an. Die eigene Mail-Klasse (`MailerInterface`) bekommt den
geprüften Text; schreibt sie selbst HTML dazu, prüft sie es selbst. Dasselbe gilt für Mails, die die Host-App bei
Freigaben verschickt (`ApprovalListenerInterface`).

## 7. Angular-Client auf Web Components (#45, ADR 19)

`@apollo29/workflow-client` zeigt die Oberfläche über `@apollo29/workflow-elements` an: Runner, Freigaben und
die ganze Verwaltung. Angular bleibt der Rahmen (`<wf-admin-shell>`) mit den Reitern. Selektoren, Eingaben, Ausgaben,
`provideWorkflowAdmin()`, Routen, CSS-Variablen und bis auf fünf die Exporte bleiben; Anfragen gehen weiter über den `HttpClient`
mit den Interceptors der Host-App. Das Paket der
Web Components kommt als Abhängigkeit in derselben Version mit, aus derselben Registry. Es bringt
`lit` für seine Typen mit; im Browser läuft das Lit im Bundle.

**Erweiterte Typen:** `InstanceStatus` kennt neu `'rejected'`, `StepType` neu `'approval'`; ein `Record` oder `switch`
darüber braucht die neuen Fälle.

**Neue Texte.** Ein eigener vollständiger, als `WfMessages` typisierter Katalog kompiliert
ohne sie nicht. Zusammen mit den Schlüsseln, die unten je Seite stehen, ist die Liste vollständig:

- **Allgemein:** `elements.loadFailed`, `error.session_expired`
- **Runner:** `runner.sent.title`, `runner.sent.text`, `runner.waitingApproval`
- **Status und Verlauf:** `status.instance.rejected`, `status.instance.finishedText.rejected`, `history.approved`,
  `history.rejected`, `history.wait_approval`
- **Vorlagen:** `templates.idTaken`, `templates.stale.title`, `templates.stale.text`, `templates.stale.overwrite`,
  `templates.delete.textUnknown`, `templates.usage.failed`

**Entfallene Exporte.** Es waren interne Hilfen des HTML-Editors und der Vorlagen:

| Export | Ersatz |
| --- | --- |
| `safeHref`, `safeImageSrc` | eigene Prüfung, siehe unten |
| `PLACEHOLDER_NAME` | eigene Kopie: `/^[\w.]+$/` |
| `TEMPLATE_ID_PATTERN` | eigene Kopie, neu höchstens 64 Zeichen: `/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/`. Der Server prüft die Länge selbst (422) |
| `editorContent` | keiner nötig; nur für einen eigenen TipTap-Editor mit `EmailButton` eine eigene Kopie aus 3.7.0 |

**`safeHref` und `safeImageSrc` nicht ersatzlos streichen:** Sonst landen Adressen wie `javascript:` ungeprüft in
der Seite. Eine Liste erlaubter Adressen verwenden, keine Liste verbotener, und bei `null` keinen Link und kein Bild
setzen. Diese Kopien verhalten sich wie in 3.7.0:

```ts
export function safeHref(raw: string): string | null {
  const href = raw.trim();
  return /^(https?:\/\/|mailto:|\{\{[\w.]+\}\})/i.test(href) ? href : null;
}

export function safeImageSrc(raw: string): string | null {
  const src = raw.trim();
  return /^(https:\/\/|\/(?!\/)|\{\{[\w.]+\}\})/i.test(src) ? src : null;
}
```

Beide lassen Platzhalter wie `{{link}}` durch. Wer sie selbst einsetzt, prüft das Ergebnis danach nochmals.

Was die Host-App prüfen muss, wenn sie `<wf-workflow-runner>` verwendet:

- **Eigenes CSS:** Der Inhalt steht im Shadow DOM. Regeln für `.wf-run__*`, `.wf-inp` oder `.wf-btn` im
  Runner wirken nicht mehr. Stattdessen Tokens `--wfb-*` oder `::part`, z. B.
  `wf-runner::part(title) { … }` (Liste im README der Web Components).
- **Eigene Tests:** `querySelector` findet den Inhalt nur über `wf-runner.shadowRoot`; Playwright und
  Testing Library mit Shadow-DOM-Unterstützung suchen dort selbst. `data-testid="runner-…"` entfällt;
  `data-field` und `data-event` bleiben. In jsdom zeichnet das Element erst nach `updateComplete`.
- **Methoden:** `refresh()` nimmt keine ID mehr (sie wirkte nur mit der angezeigten), `upload()` entfällt.
  `send()` und `back()` bleiben. Bis der Runner nachgeladen ist und während eines Uploads haben sie keine
  Wirkung; bisher ging das Ereignis dann ohne die Datei hinaus.
- **Ausgaben:** `instanceChange` kommt, sobald der Eltern-Ablauf geladen ist, statt davor. `finished` kommt
  einmal je Ende, nicht bei jedem Aktualisieren.
- **Seitenvorlagen:** Statt Angular bereinigt DOMPurify, mit engerer Liste. Text, Gliederung (auch
  `section`, `dl`, `details`), Tabellen, Bilder, Links, `align` und `bgcolor` bleiben. Es entfallen
  `class` (es könnte Meldungen und Knöpfe nachahmen), `video`, `audio`,
  `picture` und Bereiche wie `header`, `nav` und `main`; ihr Text bleibt stehen. `style` und
  Formularfelder waren schon bisher nicht erlaubt. Vorlagen damit vor dem Umstieg im Runner ansehen. Links
  bekommen fest `rel="noopener"`.
- **Formulare ohne JavaScript:** Die Liste gilt dort **nicht von selbst**. PHP filtert Seitenvorlagen nicht;
  die Host-App muss `HtmlSanitizerInterface::ALLOWED_ELEMENTS` und `ALLOWED_ATTRIBUTES` in ihrem Sanitizer
  anwenden ([Beispiel](formulare-ohne-javascript.md#seitenvorlagen)).
- **Trusted Types:** Wer `require-trusted-types-for 'script'` setzt, ergänzt `lit-html` und `dompurify`:
  sonst lädt der Runner nicht. Mehrere Bundles der Web Components auf einer Seite brauchen zusätzlich
  `'allow-duplicates'`. Beispiel (Nonce je Antwort neu):

  ```
  Content-Security-Policy: default-src 'self'; script-src 'self'; style-src 'self' 'nonce-…';
    require-trusted-types-for 'script'; trusted-types angular lit-html dompurify
  ```

  Die Admin-Routen brauchen mehr, siehe unten.

- **Freigaben:** Wartet ein Durchlauf auf eine Freigabe, fragt der Runner bewusst nicht selbst nach, denn das
  kann Tage dauern. Die Person drückt «Aktualisieren». Nur laufende Hintergrundschritte verfolgt er selbst.
- **Bedienung:** Die Eingabetaste sendet das erste Ereignis, wie in einem gewöhnlichen Formular.
- **Server-Rendering:** Auf dem Server steht nur der Ladetext; der Runner startet im Browser.

Für **Übersicht und Vorlagen** (`<wf-workflow-overview>`, `<wf-template-manager>`, `workflowAdminRoutes`)
gelten eigenes CSS, eigene Tests und Server-Rendering ebenso. Dazu:

- **Eigenes CSS:** `.wf-ov-*` und `.wf-tpl__*` entfallen (`.wf-ov-thumb` von `<wf-flow-thumbnail>` bleibt).
  Stattdessen Tokens `--wfb-*` oder `wf-overview::part(…)` und `wf-templates::part(…)`.
- **Eigene Tests:** `data-testid="overview-…"`, `"templates-…"` und im HTML-Editor der Vorlagen `"html-…"`
  entfallen; `data-workflow`, `data-version` und `data-template` bleiben.
- **Trusted Types:** TipTap kommt dazu, und beide Bundles laden auf derselben Seite:
  `trusted-types angular lit-html dompurify wrkflw-html ProseMirrorClipboard 'allow-duplicates'`. Das
  gilt auch für den Editor; Instanzen, Veröffentlichungen und Datenquellen allein brauchen davon nur
  `angular lit-html`.

  Das kostet Schutz: Mit `'allow-duplicates'` kann jedes Skript der Seite eine weitere Policy unter einem
  erlaubten Namen anlegen, die Namensliste hält dann kaum noch etwas auf. `wrkflw-html` und
  `ProseMirrorClipboard` prüfen zudem nichts. Sie lesen nur in Dokumente, die nichts ausführen, und
  `wrkflw-html` ist für andere Skripte nicht erreichbar. Diese Angaben darum nur auf den Admin-Seiten setzen,
  öffentliche Seiten mit dem Runner bei der kurzen Liste oben lassen.
- **Übersicht:** eine Liste statt der Spalten; der Statusfilter ist ein Auswahlfeld. Eine gesperrte ältere
  Version nennt den Grund, statt einen deaktivierten Knopf zu zeigen.
- **Links:** bleiben echte Adressen und laufen über den Angular-Router, auch mit Basisadresse und
  `HashLocationStrategy`.
- **Vorlagen:** Die Art ist ein Auswahlfeld. `?type=…&id=…` in der Adresse bleibt. Wechselt die Adresse bei
  offenen Änderungen, etwa mit «Zurück», fragt die Seite jetzt nach; bisher gingen sie verloren. Nennt die
  Adresse die falsche Art, wird sie berichtigt.
- **Rückfragen** innerhalb der Seite stehen im Element, nicht im `WfDialogService`; wer diesen ersetzt, sieht
  dort nur noch die Rückfrage beim Verlassen der Seite. «Abbrechen» ersetzt «Im Editor bleiben».
- **Texte:** neu `templates.newTitle`; eigene vollständige Kataloge ergänzen ihn.

Für den **Editor** (`<wf-workflow-editor>`) gilt dasselbe für CSS, Tests, Links, Rückfragen und
Server-Rendering. Dazu:

- **Neu:** Freigaben mit Rolle und Frist, das Kästchen «Heikles Feld» und die Anzeige von `options`. Hat jemand
  anders den Workflow inzwischen geändert, fragt der Editor, bevor er ihn ersetzt; eine vergebene ID
  überschreibt er nicht.
- **Eigenes CSS:** `.wf-ed-*` entfällt bis auf `.wf-ed`, `.wf-ed-row`, `.wf-ed-spacer` und `.wf-ed-divider`.
  Stattdessen Tokens `--wfb-*` oder `wf-editor::part(…)`.
- **Eigene Tests:** `data-testid="editor-…"`, `"step-…"`, `"flow-…"` und die übrigen im Editor entfallen; `data-step`
  und `data-kind` bleiben, `data-kind` steht aber auch an Kacheln und Schrittliste.
- **Bedienung:** Status und Schritt-Art sind Auswahlfelder. «Speichern» bleibt auch bei Fehlern bedienbar und
  nennt dann den Grund. «Rückgängig» nach dem Löschen steht im Editor statt als Meldung am Rand
  (`WfToastService`). Aus der JSON-Ansicht führt «Visuell» zurück; der eigene Knopf dafür entfällt.
  Schritte wählt man per Tastatur mit Tab und Eingabetaste statt mit Pfeiltasten. Der Knopf «+ Schritt» in der
  Seitenspalte entfällt; Schritte kommen über die Karten «Schritt hinzufügen» dazu.
- **Texte ohne Wirkung:** `editor.steps.add`, `editor.json.apply` und `editor.side.label`.
- **«Speichern und verlassen»** bei einem neuen Workflow führt jetzt ans Ziel statt auf seine eigene Seite.
- **Veraltet:** `EditorStore` und `WfHtmlEditor` (`<wf-html-editor>`) bleiben in 4.0 exportiert, sind aber
  `@deprecated` und entfallen in 5.0. Der Editor nutzt sie nicht mehr. **Ein eigener Editor mit `EditorStore`
  schützt nicht vor fremden Änderungen:** Er ersetzt den Workflow ohne Rückfrage. Ersatz ist
  `<wf-workflow-editor>` oder `<wf-editor>`; wer selbst speichert, schickt `revision` mit (Kapitel 6). Für
  `WfHtmlEditor` allein gibt es keinen Ersatz; der HTML-Editor steckt in `<wf-editor>` und `<wf-templates>`.
  Die Funktionen des Modells (`fromDefinition`, `toDefinition` …) bleiben.
- **Texte:** neu sind `editor.newTitle`, `editor.stale.*`, `editor.message.idTaken`, `editor.message.stale`,
  `editor.catalogs.failed`, `editor.approval.*`, `editor.order.*`, `editor.fields.sensitive*`,
  `editor.fields.options*`, `editor.timer.until`, `editor.html.failed` und `step.kind.approval*`; eigene vollständige
  Kataloge ergänzen sie.

Für die **Instanzen** (`<wf-instance-list>`) gilt dasselbe für CSS, Tests, Links, Rückfragen und
Server-Rendering. `?status=…` in der Adresse bleibt. Dazu:

- **Eigenes CSS:** `.wf-in-*` entfällt; `.wf-in` bleibt am Host-Element. Stattdessen Tokens `--wfb-*` oder
  `wf-instances::part(…)`.
- **Eigene Tests:** `data-testid="instance-…"` entfällt; `data-instance` bleibt, dazu `data-history`,
  `data-cancel-instance`, `data-edit` und `data-error`.
- **Meldungen:** «Durchlauf abgebrochen.» steht im Element statt als Meldung am Rand (`WfToastService`), Fehler
  stehen dort mit «Erneut versuchen».
- **Anzeige:** Daten folgen der Einstellung `locale` und nennen immer das Jahr. Schmal steht jede Zeile als
  Block mit Beschriftung da, statt seitlich zu scrollen.

Für die **Veröffentlichungen** (`<wf-publications>`) gilt dasselbe für CSS, Tests, Rückfragen und
Server-Rendering. `?name=…` in der Adresse, `hasUnsavedChanges()` und `save()` bleiben. Dazu:

- **Eigenes CSS:** Die Klassen `.wf-g12` und `.wf-ds` am Host-Element und `.wf-ds__*` darin entfallen.
  Stattdessen Tokens `--wfb-*` oder `wf-publication-manager::part(…)`.
- **Eigene Tests:** `data-testid="pub-…"` entfällt. Neu sind `data-publication`, `data-new`, `data-save`,
  `data-delete`, `data-copy`, `data-input`, `data-writes`, `data-example` und `data-unavailable`.
- **Meldungen:** «Adresse kopiert.» steht im Element statt als Meldung am Rand (`WfToastService`).
- **Wechsel der Adresse** bei offenen Änderungen, etwa mit «Zurück», fragt jetzt nach.
- **Texte:** neu `publications.newTitle`; eigene vollständige Kataloge ergänzen ihn.

Für die **Datenquellen** (`<wf-data-sources>`) gilt dasselbe für CSS, Tests, Rückfragen und Server-Rendering.
`?bereich=…&id=…` in der Adresse, `hasUnsavedChanges()` und `save()` bleiben. Dazu:

- **Eigenes CSS:** `.wf-ds` und `.wf-ds__*` entfallen ganz. Stattdessen Tokens `--wfb-*` oder
  `wf-source-manager::part(…)`.
- **Eigene Tests:** `data-testid="ds-…"`, `"conn-…"`, `"model-…"`, `"endpoint-…"` und `"trigger-…"` entfallen,
  `data-item` heisst `data-source`. Neu sind `data-area`, `data-new`, `data-save`, `data-delete`, `data-usage`,
  `data-audit`, `data-stored`, `data-test`, `data-replace`, `data-sample-fetch`, `data-tree` und `data-check`;
  `data-field`, `data-op`, `data-path` und `data-input` bleiben.
- **Verwendung:** Einträge eines anderen Bereichs sind Knöpfe statt Links.
- **Gesperrte Felder** nennen den Grund als Text, nicht nur im Tooltip.
- **Meldungen:** Ohne Admin-Recht steht dort «Dafür fehlt das Recht.» statt des Hinweises, der Host habe nichts
  eingeschaltet. Lädt der Startkontext eines Triggers nicht, steht das da, mit «Erneut versuchen».
- **Wechsel der Adresse** bei offenen Änderungen, etwa mit «Zurück», fragt jetzt nach.
- **Texte:** neu `sources.title`, `sources.id.taken`, `sources.name.taken`, `sources.connection.newTitle`,
  `sources.connection.secretPending`, `sources.endpoint.newTitle`, `sources.model.newTitle`,
  `sources.trigger.newTitle` und `sources.trigger.inputs.failed`; eigene vollständige Kataloge ergänzen sie.
- **Texte ohne Wirkung:** `sources.model.opOff`, `sources.model.fieldWritableFor` und `sources.trigger.status`.

Neu für **Freigaben**, ohne Folgen für bestehende Hosts: `workflowApprovalRoutes`, `<wf-my-approvals>`,
`<wf-approval-detail>`, `WorkflowApi.approvals` und die Einstellungen `fileUrl` und `fileOrigins`
([README](../frontend/projects/workflow-client/README.md#freigaben)). Eigene vollständige Kataloge ergänzen
`approvals.*`, `approval.*` und `error.approval_denied`.

## 8. Personen löschen (#46, ADR 21)

Neu in 4.0 steht im Kontext eines Durchlaufs auch, wer ihn gestartet hat (`__startedBy`), wenn der Host den
`Actor` beim Start angibt; die REST-API tut das immer. Dazu kommen wie bisher Einreichende, Freigaben, Verlauf und
Protokoll. Löscht oder anonymisiert der Host eine Person, entfernt er sie hier mit einem Aufruf:

```php
use WorkflowEngine\Privacy\ActorEraser;

// Dieselben Ablagen wie für die Engine; das Protokoll ist meist DatabaseDataSourceStore
$eraser = new ActorEraser($workflowRepository, $approvalRepository, $auditLog);   // ab 4.1 mit Aufgaben: …, $auditLog, $taskRepository
$report = $eraser->forget($actorId);                        // zuerst das Konto sperren
$report = $eraser->forget($actorId, clearComments: true);   // samt Kommentaren an Freigaben
```

- **Eigene Ablagen** erfüllen dafür `ActorEraserInterface`. Ohne den Port scheitert `forget()`, sonst ändert sich
  für sie nichts.
- **Eigene Personen-Zuordnung:** `ApproverResolverInterface::isSamePerson()` bekommt auch Pseudonyme (`erased:…`) und
  gibt dafür `false` zurück.

Was danach wo steht und was der Host selbst entfernen muss: [laravel.md](laravel.md#personen-löschen); das gilt für
alle Hosts.
