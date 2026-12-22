# Umstieg von 3.x auf 4.0

Dieser Leitfaden beschreibt, was eine Host-App beim Umstieg auf Engine `v4.0.0` tun muss
und was unverändert bleibt. 4.0 bündelt die Teil-Issues aus #47 (Paketschnitt, Ablage über
einen Query-Builder, Migrationen, Laravel-Integration, Web Components, Freigaben), damit
Hosts nur einmal migrieren. Die Kapitel kommen mit den Teil-Issues dazu; dieser Stand
enthält Kapitel 1 (#42), 2 (#43), 3 (#44), 4 (#50), 5 bis 7 (#45) und 8 (#46).

## 1. Kern ohne Slim, REST-API als Adapter (#42, ADR 16)

Der Vertrag der REST-API (`docs/openapi.yaml`) bleibt gleich: Routen, Fehlerformat und
Antworten. Neu verlangt die Verwaltung ohne Guard das Admin-Recht (nächster Abschnitt).
Der Angular-Client braucht keine Änderung.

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

Ein Beispiel steht in `backend/demo/host/index.php`. In Laravel übernimmt es die Integration
([`docs/laravel.md`](laravel.md), «API und Rechte»). Wer gestartet hat, merkt sich die Engine neu
(`WorkflowInstance::startedBy()`); über die API von selbst, im eigenen Code mit `start(…, startedBy: $actor)`.

### Slim-Hosts (`ApiFactory::create()` oder `::mount()`)

1. **Slim selbst verlangen.** `apollo29/workflow-engine` bringt Slim nicht mehr mit; es
   steht nur unter `suggest`:

   ```bash
   composer require apollo29/workflow-engine:^4.0 slim/slim:^4.14 slim/psr7:^1.7
   ```

   Ohne diese beiden Pakete scheitert das Laden von `WorkflowEngine\Http\ApiFactory`.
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
nehmen Schemaänderungen nicht zurück, und einen Rückweg auf 3.x gibt es nicht. Bricht ein Lauf
ab, hilft ein zweiter; er macht dort weiter.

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

In 3.x hilft: nach einem Abbruch den Status des Durchlaufs prüfen und bei Bedarf nochmals abbrechen.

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
`provideWorkflowAdmin()`, Routen, CSS-Variablen und Exporte bleiben; Anfragen gehen weiter über den `HttpClient`
mit den Interceptors der Host-App. Das Paket der
Web Components kommt als Abhängigkeit in derselben Version mit, aus derselben Registry. Es bringt
`lit` für seine Typen mit; im Browser läuft das Lit im Bundle.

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
$eraser = new ActorEraser($workflowRepository, $approvalRepository, $auditLog);
$report = $eraser->forget($actorId);                        // zuerst das Konto sperren
$report = $eraser->forget($actorId, clearComments: true);   // samt Kommentaren an Freigaben
```

- **Eigene Ablagen** erfüllen dafür `ActorEraserInterface`. Ohne den Port scheitert `forget()`, sonst ändert sich
  für sie nichts.
- **Eigene Personen-Zuordnung:** `ApproverResolverInterface::isSamePerson()` bekommt auch Pseudonyme (`erased:…`) und
  gibt dafür `false` zurück.

Was danach wo steht und was der Host selbst entfernen muss: [laravel.md](laravel.md#personen-löschen); das gilt für
alle Hosts.
