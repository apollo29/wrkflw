# Laravel-Integration

Für Laravel 13. Die Integration steckt im Paket `apollo29/workflow-engine` und meldet sich selbst an
(ADR 20). Enthalten sind Ablage, Migrationen, Hintergrundlauf, Mail, Zugangsdaten, der Schutz offener
Transaktionen, die REST-API und ihre Rechte, Blade-Komponenten und Formulare ohne JavaScript.

## Einrichten

```bash
composer config repositories.wrkflw vcs https://github.com/apollo29/wrkflw
composer require apollo29/workflow-engine:^4.1.1
php artisan vendor:publish --tag=wrkflw-config   # config/wrkflw.php, nur für Änderungen nötig
php artisan migrate
```

- **Präfix vor dem ersten `migrate` festlegen** (`WF_TABLE_PREFIX`, Standard `wf_`). Die Engine benennt
  Tabellen nicht um.
- Die Tabellen liegen auf der Standardverbindung der App. Eine andere nennt `WF_DB_CONNECTION`.
- `migrate:rollback` lässt die Tabellen mit den Durchläufen stehen.

Eine ganze App mit Formular, Wartezeit und Mail steht in [`laravel/example`](../laravel/example/README.md).

Danach liefert der Container die Engine:

```php
use WorkflowEngine\Engine\WorkflowEngine;

public function store(Request $request, WorkflowEngine $engine)
{
    $antrag = DB::transaction(function () use ($request, $engine) {
        $antrag = Antrag::create($request->validated());
        $engine->start('antrag-pruefen', ['id' => $antrag->id], 'antrag', (string) $antrag->id);
        // Soll die Person ihn danach selbst ausfüllen: siehe «Rechte», startedBy.

        return $antrag;
    });
}
```

## API und Rechte

Die REST-API (`docs/openapi.yaml`) liegt unter `/wrkflw/api`, hinter `web` und `auth`. Ohne Regeln der App
ist sie zu, bis auf die eigenen Durchläufe, Freigaben und [Aufgaben](aufgaben.md):

| Regel (Gate) | Erlaubt | Ohne Regel |
| --- | --- | --- |
| `wrkflw.admin` | Workflows, Vorlagen, Datenquellen, Veröffentlichungen, Liste, Verlauf und Abbruch aller Durchläufe | niemand |
| `wrkflw.start` | einen Ablauf starten | niemand, auch die Verwaltung nicht |
| `wrkflw.view` | einen Durchlauf samt offenem Formular sehen | wer ihn gestartet hat |
| `wrkflw.continue` | absenden und zurückgehen (setzt `wrkflw.view` voraus) | wer ihn gestartet hat |
| `wrkflw.resume` | einen fehlgeschlagenen Durchlauf fortsetzen (seit 4.1, [Betrieb](betrieb.md#fehlgeschlagene-durchläufe-fortsetzen)) | wer `wrkflw.admin` hat |

Wer `wrkflw.resume` ohne `wrkflw.admin` hat, darf fortsetzen, sieht aber die Liste nicht (403). Umgekehrt sieht eine Verwaltung
ohne dieses Recht den Knopf und erhält 403.

```php
// AppServiceProvider::boot()
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Access\WorkflowStart;

Gate::define('wrkflw.admin', fn (User $user) => $user->is_admin);

Gate::define('wrkflw.start', fn (User $user, WorkflowStart $start) => $start->definitionId === 'spesen'
    && $start->subjectType === null);

// Ein Team arbeitet gemeinsam: beide Regeln setzen
$team = fn (User $user, WorkflowInstance $i) => $i->subjectType === 'team' && $i->subjectId === (string) $user->team_id;
Gate::define('wrkflw.view', $team);
Gate::define('wrkflw.continue', $team);
```

### Was die App selbst prüfen muss

- **Der Start:** Workflow, Bezug (`subjectType`, `subjectId`) und Startangaben wählt der Browser. Die Regel
  prüft, ob die Person diesen Ablauf für diesen Bezug starten darf. Entscheiden eigene Regeln später nach
  dem Bezug, muss er hier stimmen.
- **Spätere Schritte für andere Personen:** Die Vorgabe gilt für den ganzen Durchlauf. Wer ihn gestartet hat,
  sieht und sendet auch ein internes Formular weiter hinten. Dann den Schritt als Freigabe modellieren oder
  [eigene Regeln setzen](#ein-internes-formular-verbergen).
- **Freigaben:** Die Rollen liefert `approvers` ([Freigaben](freigaben.md)). `wrkflw.admin` sieht jede
  Freigabe, entscheidet aber keine ohne Rolle.
- **`Gate::before()`** mit `true`, etwa für Super-Admins, öffnet auch fremde Formulare samt heiklen Werten.
- **Seitenvorlagen** kann jede angemeldete Person lesen; nichts Vertrauliches hineinschreiben.
- **Eigene Seiten und eigener Code:** Die Regeln gelten für die API, nicht für direkte Aufrufe der Engine.

### Ein internes Formular verbergen

Alex reicht Spesen ein, danach ergänzt die Buchhaltung im Schritt `verbuchen` Konto und Kostenstelle. Alex darf dieses
Formular weder sehen noch absenden, die übrigen Schritte schon:

<!-- Beispiel: internes Formular. laravel/tests/DocsTest.php führt es aus. -->
```php
$rule = function (User $user, WorkflowInstance $instance): bool {
    if ($instance->currentStep === 'verbuchen') {
        return (bool) $user->is_accountant;
    }

    return $instance->startedBy() === app(ActorResolverInterface::class)->actor($user)->id;
};
Gate::define('wrkflw.view', $rule);
Gate::define('wrkflw.continue', $rule);
```

- **Beide Regeln setzen.** `wrkflw.view` verbirgt das Formular, `wrkflw.continue` lässt die Buchhaltung absenden.
- Nach dem Absenden darf die Buchhaltung den Durchlauf nicht mehr sehen. Runner und Formular ohne JavaScript zeigen ihr
  dann einmal «Gespeichert» (`runner.sent.title`, `runner.sent.text`), ohne Angaben zum Durchlauf; danach gilt wieder 404.
  Bekannte Grenze: Bricht die Verbindung genau beim Absenden ab und die Person versucht es im Runner nochmals, steht dort
  «Nicht gefunden», obwohl die Angaben gespeichert sind.
- Danach sieht Alex den Durchlauf wieder, samt den Angaben der Buchhaltung. Was Alex nie sehen darf, im Feld als
  `sensitive` kennzeichnen.
- Der Durchlauf ist immer der oberste. Steht das interne Formular in einem Unter-Ablauf, steht in `currentStep` der
  Schritt, der ihn gestartet hat.
- Neue interne Schritte gehören in die Regel; sie kennt nur die Namen, die hier stehen. Wer den Workflow bearbeitet,
  muss das wissen.

### Was die Vorgabe einschränkt

Sie lässt nur die startende Person an den Durchlauf. Eine eigene Regel brauchen:

- **Übergabe:** Eine andere Person füllt weiter aus.
- **Start durch eigenen Code, Trigger oder einen Ablauf, der nicht wartet:** Der Durchlauf gehört niemandem.
  Eigener Code nennt die Person beim Start. Ein Unter-Ablauf, auf den der Ablauf wartet, zählt zum obersten.
- **Durchläufe aus 3.x:** Wer sie gestartet hat, ist nicht bekannt.
- **Gelöschte Personen:** Ihre Durchläufe gehören niemandem mehr ([Personen löschen](#personen-löschen)).
- **Verwaltung:** Sie sieht Liste, Verlauf und Angaben ohne heikle Werte, aber kein fremdes offenes Formular.
- **Öffentliche Links:** Die API verlangt eine Anmeldung. Ein Formular ohne Anmeldung baut die App als eigene
  Route mit [`StepForms`](formulare-ohne-javascript.md).

```php
use WorkflowEngine\Laravel\Access\{ActorResolverInterface, WorkflowAccess};

$engine->start('spesen', startedBy: $actors->actor($request->user()));   // ActorResolverInterface $actors

// Auf einer eigenen Seite; prüft bei einem Unter-Ablauf den obersten
abort_unless($access->mayView($request->user(), $id), 404);              // WorkflowAccess $access
```

### Antworten

- Ein fremder Durchlauf ergibt 404, wie ein unbekannter. Wer ihn sehen, aber nicht weiterführen darf, bekommt 403.
- Ohne Anmeldung 401, bei abgelaufener Sitzung 419 (`session_expired`), beides im Fehlerformat der API.
- Schreibende Anfragen brauchen das CSRF-Token im Header `X-CSRF-TOKEN`, wie überall in Laravel.
- Unerwartete Fehler stehen im Log der App, Datenbankfehler nur mit Klasse,
  SQLSTATE und Fehlernummer (`DatabaseFailure`). Mehr steht im Log der Datenbank.

### Einstellungen

```php
// config/wrkflw.php
'api' => ['prefix' => 'intern/wrkflw', 'middleware' => ['web', 'auth:admin', 'throttle:api']],
'actor' => App\Wrkflw\MyActor::class,                         // ActorResolverInterface
'publications' => ['url' => 'https://app.example.org/w/'],    // schaltet Veröffentlichungen ein
'uploads' => App\Wrkflw\Uploads::class,                       // UploadHandlerCatalogInterface
```

- **Actor:** siehe nächster Abschnitt.
- **Mandant in der Adresse:** `'api' => ['enabled' => false]` und eine eigene Gruppe:

```php
Route::middleware(['web', 'auth', 'tenant'])->prefix('t/{tenant}/wrkflw')
    ->group(fn (Registrar $router) => WorkflowEngine\Laravel\Http\ApiRoutes::register($router));
```

### Wer handelt: die ID der Person

Die Vorgabe bildet die ID aus dem Morph-Namen des Benutzermodells (`getMorphClass()`) und dem Schlüssel, den
Namen aus dem Attribut `name`. **Diese ID steht dauerhaft an Durchläufen, Freigaben und im Protokoll.** Darum vor
dem ersten Durchlauf eine Morph-Map setzen:

```php
Relation::morphMap(['user' => User::class, 'customer' => Customer::class]);   // ergibt user:7 und customer:7
```

Ohne sie heisst die ID `App\Models\User:7`. Wird das Modell später umbenannt oder verschoben oder kommt die
Morph-Map erst dann dazu, ändert sich die ID: Die Personen sehen ihre bisherigen Durchläufe nicht mehr, das
Vier-Augen-Prinzip erkennt sie dort nicht wieder, und `wrkflw:forget` findet sie nur unter der alten ID.

Eine Person hat genau eine ID, und eine ID gehört genau einer Person; daran hängen fremde Durchläufe und das
Vier-Augen-Prinzip. Personen aus mehreren Benutzertabellen mit je einem Modell bekommen verschiedene IDs. Eine eigene
Klasse unter `actor` braucht es, wenn die Vorgabe das nicht sicherstellen kann; dann lehnt sie ab (500, die Ursache
steht im Log):

- Die Person ist kein Eloquent-Modell (`'driver' => 'database'`, eigener Provider).
- Dasselbe Modell meldet Personen aus mehreren Tabellen oder Verbindungen an. Wechselt die App die Standardverbindung
  erst nach der Anmeldung, etwa je Mandant, genügt eine feste `$connection` am Benutzermodell.
- Zwei Modelle in `config/auth.php` teilen sich einen Morph-Namen, haben aber verschiedene Tabellen, Verbindungen oder
  Schlüssel.
- **Zwei Modelle lesen dieselbe Tabelle**, etwa `User` und `Leader` mit je einem Guard: Dieselbe Person bekäme zwei IDs
  und könnte eigene Eingaben selbst freigeben. Es genügt, wenn beide denselben Morph-Namen liefern
  (`getMorphClass()` überschreiben). Als dieselbe Tabelle gilt auch gleicher Name in gleich benannter Datenbank
  über zwei Verbindungen.
- Es gibt mehrere Provider, und das Modell der angemeldeten Person steht bei keinem unter `model`.
- Die ID wäre länger als 64 Zeichen, etwa bei einer UUID und langem Klassennamen. Dann genügt die Morph-Map.
- Der Morph-Name enthält einen Doppelpunkt.

**Nicht erkennen kann sie das:**

- Mandanten mit je eigener Datenbank für Benutzer, aber einer gemeinsamen Ablage der Workflows. Dann den Mandanten in
  einer eigenen Klasse in die ID nehmen.
- **Ein zweites Modell auf einer Sicht (View) der Benutzertabelle.** Für die Vorgabe ist sie eine andere Tabelle:
  Dieselbe Person bekäme zwei IDs und könnte eigene Eingaben selbst freigeben. Beiden Modellen denselben Morph-Namen
  geben.
- Eine Person mit zwei Konten, in einer oder zwei Tabellen, ist für die Engine zwei Personen. Fürs Vier-Augen-Prinzip
  verbindet sie `isSamePerson()` ([Freigaben](freigaben.md#rollen-und-personen)).
- Modelle, die `config/auth.php` nicht nennt und die die App selbst anmeldet (`Auth::login()`), wenn es nur einen
  Provider gibt und mehrere solche Modelle dieselbe Tabelle lesen.

## Oberfläche

```bash
php artisan vendor:publish --tag=wrkflw-assets --force   # nach jedem Update, nach public/vendor/wrkflw
```

Läuft in der `composer.json` der App nach jedem Update `vendor:publish --tag=laravel-assets --force`, wie in einer neuen
Laravel-App, geschieht das von selbst. Veraltete oder fehlende Dateien ergeben mit `APP_DEBUG=true` einen
Fehler, sonst höchstens einmal am Tag eine Warnung im Log. Node und Vite braucht es nicht.

```blade
<head>
    <x-wrkflw::scripts />            {{-- einmal, im Layout --}}
</head>
<body>
    <x-wrkflw::runner :instance-id="$id" />
```

| Komponente | Zeigt | Attribute |
| --- | --- | --- |
| `<x-wrkflw::runner>` | offener Schritt eines Durchlaufs | `instance-id`, `form-url` |
| `<x-wrkflw::approvals>`, `<x-wrkflw::approval>` | Meine Freigaben, eine Freigabe | `detail-url`; `approval-id` |
| `<x-wrkflw::overview>` | Workflows | `editor-url`, `version-url`, `new-url`, `hide-delete` |
| `<x-wrkflw::editor>` | Workflow bearbeiten | `definition-id`, `version`, `overview-url`, `hide-delete`, `readonly`, `drafts-only` |
| `<x-wrkflw::templates>` | Vorlagen | `type`, `template-id`, `editor-url`, `version-url` |
| `<x-wrkflw::instances>` | alle Durchläufe | `status`, `instance-url` |
| `<x-wrkflw::publication-manager>` | Veröffentlichungen | `publication` |
| `<x-wrkflw::source-manager>` | Datenquellen | `area`, `source-id` |
| `<x-wrkflw::admin-nav>` | Reiter der Verwaltung | `current`, je Seite eine Adresse |

Die Verwaltung läuft damit ganz ohne Angular und ohne eigenes Bundle. Die Reiter zwischen ihren Seiten:

```blade
<x-wrkflw::admin-nav current="instances" overview-url="/workflows" instances-url="/durchlaeufe"
    templates-url="/vorlagen" publications-url="/oeffentlich" data-sources-url="/datenquellen" />
```

`current` ist `overview`, `instances`, `templates`, `publications` oder `data-sources`. Ohne Adresse fehlt der Reiter. Die
Komponente erscheint nur mit dem Recht `wrkflw.admin`.

Jede Komponente schreibt das gleichnamige Element (`<wf-runner>` …) und reicht alle Attribute weiter, auch `class`. Ereignisse,
Farben und `::part` stehen im [README der Elemente](../frontend/projects/workflow-elements/README.md).

- **Seiten der Verwaltung** schützt die App selbst, etwa mit `->can('wrkflw.admin')`. Die Daten schützt die API.
- **Eigene Gruppe der API:** `api-base="/t/{{ $tenant }}/wrkflw"` angeben.
- **`data-url`** hält die Adresse der Seite aktuell, wenn sich im Element etwas öffnet. Bei den Datenquellen ist ein
  anderer Bereich ein eigener Eintrag im Verlauf; «Zurück» führt also vom Modell zur Verbindung:

```blade
<x-wrkflw::runner :instance-id="$id" data-url="/antraege/{id}" />
<x-wrkflw::editor :definition-id="$id" overview-url="/workflows" data-url="/workflows/{id}" />
<x-wrkflw::templates :type="request('art')" :template-id="request('id')" data-url="/vorlagen?art={type}&id={id}" />
<x-wrkflw::instances :status="request('status')" data-url="/durchlaeufe?status={status}" />
<x-wrkflw::source-manager :area="request('bereich')" data-url="/datenquellen?bereich={area}&id={id}" />
```

### Texte und Sprache

```php
// config/wrkflw.php
'messages' => ['runner.back' => 'Zurück'],   // gilt auch für Formulare ohne JavaScript
```

Je Anfrage: `<x-wrkflw::scripts :messages="__('wrkflw')" locale="fr-CH" />`. Formulare ohne JavaScript nehmen dann die
Bindung von `WorkflowEngine\Form\FormMessages`.

### Dateien

Datei-Felder zeigen nur einen Hinweis, bis die App eine Klasse nennt. Sie gilt für den Runner und für Formulare ohne
JavaScript. Die Dateien und den Zugriff darauf verantwortet die App:

```php
// config/wrkflw.php
'forms' => ['uploads' => App\Wrkflw\Belege::class],
'files' => ['url' => '/dateien/{value}'],            // Link in der Freigabe

final class Belege implements FormUploadInterface
{
    public function store(mixed $file, FormUploadContext $context): FormUploadResult
    {
        // $file ist ein vollständig angekommenes Illuminate\Http\UploadedFile,
        // $context->handler die Datei-Prüfung aus dem Editor.
        if ($file->getMimeType() !== 'application/pdf' || $file->getSize() > 5 * 1024 * 1024) {
            return FormUploadResult::rejected('Nur PDF-Dateien bis 5 MB.');
        }

        return FormUploadResult::stored(basename($file->store('belege')));
    }
}
```

- **Der Wert ist eine ungeprüfte Eingabe:** Über die API lässt sich jeder Text einreichen. Die Route hinter `files.url`
  prüft also, ob die Person diese Datei sehen darf, und nimmt den Wert nie als Pfad.
- `files.url` setzt den Wert kodiert ein und kennt auch `{approvalId}`, `{instanceId}`, `{step}` und `{field}`. Eine
  andere Herkunft als die der Seite erlaubt `files.origins`.
- Dateien, die in keinem Durchlauf stehen, räumt die App auf ([Einzelheiten](formulare-ohne-javascript.md#dateien)).
- Bilder in Vorlagen: `uploadImage` als Einstellung am Element setzen
  (`document.querySelector('wf-templates').config = { uploadImage }`), sonst gibt es nur «Bild-URL».

### Formulare ohne JavaScript

```php
// config/wrkflw.php
'forms' => ['view' => 'wrkflw.formular'],   // resources/views/wrkflw/formular.blade.php
```

```blade
<x-layout>{{ $form }}</x-layout>            {{-- auch vorhanden: $instanceId --}}
```

Die Seite liegt unter `/wrkflw/formular/{id}`, mit denselben Rechten wie die API. `<x-wrkflw::runner>` verlinkt sie in
`<noscript>`. Aussehen: eigene Stile für die Klassen `wf-…` oder eine Klasse unter `forms.template`
([Formulare ohne JavaScript](formulare-ohne-javascript.md)).

- **Seitenvorlagen brauchen `composer require symfony/html-sanitizer`.** Ohne es endet ein Schritt mit Seitenvorlage mit
  500. Das Paket filtert mit derselben Liste wie der Runner. Ein eigener Filter unter `forms.sanitizer` läuft davor und
  kann nur mehr entfernen.
- Mandant in der Adresse: `'forms' => ['enabled' => false]`, in der eigenen Gruppe
  `WorkflowEngine\Laravel\Http\FormRoutes::register($router)`, dazu `form-url` am Runner und `upload-url` an
  `<x-wrkflw::scripts>` (`/t/a/formular/{id}/datei`).

### Content-Security-Policy

`<x-wrkflw::scripts>` nimmt die Nonce aus `Vite::cspNonce()` oder dem Attribut `nonce`. Es gibt kein Inline-Skript und
keine Import-Map. Genug ist:

```
script-src 'nonce-…'; style-src 'self'; connect-src 'self'; img-src 'self' https:
```

Mit Trusted Types zusätzlich `trusted-types lit-html dompurify`, in Vorlagen und Editor auch
`wrkflw-html ProseMirrorClipboard`. Liegen die Dateien auf einem CDN (`assets`), muss es CORS erlauben.

### Turbo und Livewire

`<x-wrkflw::scripts>` gehört in den `<head>` jeder Seite, dann stimmt das CSRF-Token nach jeder Navigation. Neue Elemente
lädt das Skript selbst nach, auch aus einem Turbo-Frame. Nach einem Update des Pakets lädt die nächste Navigation die ganze
Seite neu (`data-turbo-track`, `data-navigate-track`). Automatisch getestet ist das mit Turbo; `wire:navigate` ist mit
Livewire 4.4 von Hand ausprobiert, samt Zurück und Upload.

Mit Turbo geht eine ungespeicherte Eingabe beim Zurück-Knopf des Browsers ohne Rückfrage verloren, denn Turbo lässt ihn
nicht aufhalten. Bei Links fragen die Elemente nach.

## Hintergrundlauf und Queue

Das Paket trägt `wrkflw:run` selbst in den Scheduler ein. Nötig ist der übliche Cron von Laravel:

```cron
* * * * * cd /pfad/zur/app && php artisan schedule:run >> /dev/null 2>&1
```

Mails gehen über die Queue. Dafür braucht es einen Worker (`queue:work`). Auf Hosting ohne dauerhafte
Prozesse arbeitet der Scheduler die Queue ab, dann genügt der eine Cron:

```php
// config/wrkflw.php
'runner' => ['queue_worker' => true],
```

- Mails kommen so bis zu einer Minute später an. Das betrifft auch Bestätigungscodes. Wer sie sofort
  braucht, setzt `WF_QUEUE_CONNECTION=sync`; die Person wartet dann auf den Mailserver.
- Wird `wrkflw:run` beendet (etwa beim Deployment), während eine Aktion läuft, wiederholt der nächste Lauf
  diese Aktion nach Ablauf der Lease.
- `wrkflw:run` endet mit Code 1, wenn ein Durchlauf oder Trigger scheiterte. Einzelheiten stehen im Log
  und im Verlauf, bei einem unlesbaren Durchlauf (falscher Schlüssel) nur im Log; die Übersicht zeigt ihn als nicht lesbar.

## Offene Transaktionen

| In `DB::transaction()` | Verhalten |
| --- | --- |
| `start()` | Der Durchlauf ist gespeichert und hat eine ID. Schritte und Mails folgen nach dem Commit; nach einem Rollback ist nichts geschehen |
| `handleEvent()`, `goBack()`, `cancel()`, `resume()`, `approve()`, `reject()`, `completeTask()` | `OpenTransactionException` |

Ein Ereignis gehört hinter den Commit:

```php
DB::transaction(function () use ($antrag, $engine, $id) {
    $antrag->update(['status' => 'eingereicht']);
    DB::afterCommit(fn () => $engine->handleEvent($id, 'eingereicht'));
});
```

**Darf das Ereignis bei einem Absturz nicht verloren gehen?** Zwischen Commit und `afterCommit` weiss die
Engine noch nichts davon, und der Durchlauf wartet weiter. Dann das Ereignis mit den eigenen Daten
speichern: ein Job in der Queue `database` auf derselben Verbindung genügt, **ohne** `afterCommit()`. Der
Eintrag in `jobs` gehört so zur Transaktion.

```php
DB::transaction(function () use ($antrag, $id) {
    $antrag->update(['status' => 'eingereicht']);
    MeldeEreignis::dispatch($id, 'eingereicht', (string) Str::uuid())->beforeCommit();
});

// im Job: dieselbe eventId bei jeder Wiederholung, der Durchlauf geht nur einmal weiter
$engine->handleEvent($this->id, $this->event, eventId: $this->eventId);
```

Hat der Formularschritt eine Aktion und stirbt der Prozess, während sie läuft, führt die Wiederholung sie
nochmals aus. Davor schützt die `eventId` nicht; solche Aktionen wiederholbar machen
([Migrationsleitfaden](migration-v4.md), Kapitel 4).

Andere Verbindungen und `RefreshDatabase` in Tests stören nicht.

### Engine auf eigener Verbindung

Mit `WF_DB_CONNECTION` gehört der Durchlauf nicht zur Transaktion der App: Rollt sie zurück, gibt es ihn
trotzdem. Soll er mit den eigenen Daten verschwinden, braucht beides dieselbe Verbindung.

Liegen dabei die Jobs der Queue (Treiber `database`, auch hinter `failover`) auf der Verbindung der App, nähme
deren Rollback eingereihte Mails still mit. Solange dort eine Transaktion offen ist, wirft darum **auch
`start()`** die `OpenTransactionException`. Zwei Auswege:

- Der Queue eine eigene Datenbankverbindung geben, etwa die der Engine
  (`queue.connections.….connection`).
- Den Start teilen:

```php
DB::transaction(function () use ($engine) {
    $id = $engine->prepareStart('antrag-pruefen')->id;
    DB::afterCommit(fn () => $engine->continueStart($id));
});
```

**Grenzen:** Die Engine erkennt nur Transaktionen, die über Laravel beginnen (`DB::transaction()`,
`DB::beginTransaction()`), nicht solche direkt am PDO. Verglichen werden die Namen der Verbindungen: Zwei Namen
für dieselbe Datenbank gelten als getrennte Transaktionen. Schreiben beide dieselbe Zeile, wartet die zweite
bis zum `innodb_lock_wait_timeout` und scheitert dann; in SQLite sperrt jede schreibende Transaktion die ganze
Datei. Teilt die App beiden Namen dasselbe PDO-Objekt zu, erkennt das Paket die Transaktion nicht. `after_commit` der Queue gilt für diese Mails nicht; sie gehen sofort in die Queue.

## Mails

Aktionen verschicken über den Mailer der App, als verschlüsselter Job. Die Queue wiederholt die Zustellung
(`mail.tries`, `mail.backoff`). Der Durchlauf geht weiter, sobald die Mail eingereiht ist. Scheitern alle
Versuche, meldet das Paket ein Ereignis:

```php
use WorkflowEngine\Laravel\Mail\WorkflowMailFailed;

Event::listen(function (WorkflowMailFailed $e) {
    Log::warning('Mail aus einem Ablauf nicht zugestellt', ['an' => count($e->recipients)]);
});
```

In Tests: `Mail::fake()` und `Mail::assertQueued(WorkflowMail::class)`.

## Erweitern

Klassen stehen in `config/wrkflw.php`, der Container baut sie:

| Eintrag | Klasse |
| --- | --- |
| `actions` | eigene Aktionen: `'schluessel' => Klasse` |
| `models` | Datenmodelle (`DataModelSourceInterface`) |
| `persistences` | eigene Ablagen für Datenmodelle; `db` und `rest` gibt es schon |
| `triggers` | Trigger aus dem Code (`TriggerSourceInterface`) |
| `disabled_actions` | Aktionen abschalten, auch eingebaute: `['api_call']` ([Vorgaben für den Editor](editor-vorgaben.md)) |
| `roles` | Rollen zur Auswahl im Editor (`RoleCatalogInterface`) |
| `editor.drafts_only` | `true`: Editor und API speichern nur Entwürfe, veröffentlicht wird in der App |
| `actor`, `uploads` | siehe «API und Rechte» |
| `approvers` | Rollen für Freigaben und Aufgaben. Ohne sie kann niemand freigeben oder erledigen ([Freigaben](freigaben.md), [Aufgaben](aufgaben.md)) |

Jeden anderen Anschluss ersetzt eine Bindung im Service Provider der App, als `scoped`:

```php
$this->app->scoped(MailerInterface::class, MeinMailer::class);
$this->app->scoped(ApprovalListenerInterface::class, FreigabeMails::class);
$this->app->scoped(TaskListenerInterface::class, AufgabenMails::class);
```

## Mandanten

Verbindung und Präfix je Mandant liefert eine eigene Klasse:

```php
'storage' => ['locator' => App\Wrkflw\TenantStorage::class, 'migrations' => false],
```

- Das Paket fragt sie einmal je Anfrage oder Job (`StorageLocatorInterface`).
- `storage.migrations = false`, wenn `artisan migrate` ohne Mandant läuft. Dann je Mandant
  `php artisan wrkflw:migrate --connection=… --prefix=…`.
- Den Hintergrundlauf je Mandant trägt die App selbst ein (`runner.schedule = false`), mit
  `wrkflw:run --connection=… --prefix=…`.
- Ein eigener `ApprovalListenerInterface` wechselt mit, andere eigene Dienste nicht.
- Im Code wechselt `StorageSwitch::using($connection, $prefix, fn () => …)`. Dienste darin neu aus dem
  Container holen.

## Zugangsdaten der Datenquellen

Sie sind mit dem `APP_KEY` verschlüsselt. Nach einem Wechsel den alten Schlüssel in `APP_PREVIOUS_KEYS`
eintragen, `php artisan wrkflw:rotate-secrets` ausführen (je Mandant einmal) und ihn dann entfernen. **Ausnahme:** Mit
`storage.encrypt` muss er bleiben, siehe «Inhalte verschlüsseln».

Eine Datenbank mit Zugangsdaten aus `WF_SECRET_KEY` behält ihren Weg:

```php
// config/services.php: 'wrkflw' => ['secret_key' => env('WF_SECRET_KEY')]
$this->app->scoped(SecretStoreInterface::class, fn () => new SodiumSecretStore(config('services.wrkflw.secret_key')));
```

`SodiumSecretStore::fromEnvironment()` taugt hier nicht: Mit `config:cache` liest Laravel `.env` nicht mehr.

## Inhalte verschlüsseln

`WF_ENCRYPT=true` (`storage.encrypt`) speichert Eingaben, Fehlertexte, Kommentare und Verlauf mit dem `APP_KEY`
verschlüsselt. Hat die App `config/wrkflw.php` vor 4.1 veröffentlicht, den Eintrag dort ergänzen. Was lesbar bleibt,
dass alte Inhalte im Klartext bleiben und was für `APP_KEY`, Log und Queue gilt: [Daten und Betrieb](betrieb.md).

## Personen löschen

Die Engine speichert, wer einen Durchlauf gestartet, etwas eingereicht oder entschieden hat. Löscht oder
anonymisiert die App ein Konto, entfernt sie die Person auch hier ([ADR 21](adr/0021-person-entfernen.md)):

```bash
php artisan wrkflw:forget user:7                    # Morph-Name und Schlüssel, ohne Morph-Map 'App\Models\User:7'
php artisan wrkflw:forget user:7 --clear-comments   # auch ihre Kommentare an Freigaben und Aufgaben leeren
```

```php
$id = app(ActorResolverInterface::class)->actor($user)->id;   // bevor die App das Konto löscht
$report = app(\WorkflowEngine\Privacy\ActorEraser::class)->forget($id);   // Anzahl je Ort
```

1. **Zuerst das Konto sperren.** Ein Absenden, das gerade läuft, kann die ID sonst neu eintragen. Im Zweifel den
   Aufruf nach ein paar Minuten wiederholen; er findet dann nur noch Neues.
2. **Aufbewahrungspflicht beachten.** Auch an getroffenen Freigaben und erledigten Aufgaben steht danach «Gelöschte Person». Wer den
   Namen als Nachweis braucht, ruft `forget` erst nach Ablauf der Frist auf.
3. **Über Kommentare sofort entscheiden.** Später lässt sich nicht mehr sagen, welche von dieser Person waren.
   Der Bericht nennt ihre Anzahl. Der Grund einer Ablehnung mit [eigenem Weg](freigaben.md#eigener-weg-nach-einer-ablehnung) geht
   mit. Was der Ablauf davon weitergegeben hat, bleibt: Mails, eigene Tabellen, andere Durchläufe.
   Dazu gehört die Kopie, die ein Eltern-Ablauf am Ende seines Unter-Ablaufs von selbst übernimmt.

Wo die Person stand:

| Ort | Danach |
| --- | --- |
| `wf_instance`, Kontext `__startedBy` | entfällt: Der Durchlauf gehört niemandem und ist ohne eigene Regel gesperrt |
| `wf_instance`, Kontext `__submittedBy` und `__rejectedBy` | Pseudonym `erased:…` |
| `wf_approval`, `wf_task` und `wf_audit`, ID und Name | Pseudonym und «Gelöschte Person» |
| `wf_history`, ID bei Entscheiden und Aufgaben | Pseudonym |

**Das muss die App selbst entfernen**, denn nur sie kennt die Bedeutung: Eingaben in Formularen (siehe nächster Abschnitt), den Bezug
(`subjectId`), Namen in Kommentaren und Fehlermeldungen, weitere IDs derselben Person (je ID ein Aufruf), wartende
und gescheiterte Mails in der Queue. Mandanten brauchen je einen Aufruf mit `--prefix` oder `--connection`.

Bei vielen Durchläufen den Aufruf in einen Job legen und nicht in eine Transaktion der App: Sie hielte alle
Sperren bis zum Commit. Ersetzt die App eine Ablage durch eine eigene, muss diese `ActorEraserInterface`
erfüllen; sonst bricht der Aufruf ab, bevor sich etwas ändert.

## Alle Inhalte eines Subjekts löschen

```bash
php artisan wrkflw:erase-subject person 17 --reason=Löschbegehren   # Typ und ID wie beim Start
php artisan wrkflw:erase-subject person 17 --related                # nur IDs verwandter Durchläufe, löscht nichts
```

Im Code: `app(\WorkflowEngine\Privacy\SubjectEraser::class)->erase('person', '17', 'Löschbegehren')`, auch in einer
Transaktion der App. Was gelöscht wird und was bleibt: [Daten und Betrieb](betrieb.md#alle-inhalte-eines-subjekts-löschen).

## Durchläufe auf ein anderes Subjekt umhängen

```bash
php artisan wrkflw:move-subject person 17 person 42   # alter Typ und alte ID, dann neuer Typ und neue ID
```

Im Code: `app(\WorkflowEngine\Instance\SubjectMover::class)->move('person', '17', 'person', '42')`, auch in einer Transaktion
der App. Was die App selbst umhängt: [Daten und Betrieb](betrieb.md#durchläufe-auf-ein-anderes-subjekt-umhängen).

## Bisher selbst verdrahtet?

Mit der Anmeldung kommen Migrationen, Scheduler und die Routen unter `/wrkflw/api` dazu. Entweder umstellen: gleiches Präfix setzen, eigene
Migrationen und den eigenen Cron entfernen (die Tabellen erkennt das Paket). Oder abschalten, in der
`composer.json` der App:

```json
"extra": { "laravel": { "dont-discover": ["apollo29/workflow-engine"] } }
```
