# Laravel-Integration

Für Laravel 13. Die Integration steckt im Paket `apollo29/workflow-engine` und meldet sich selbst an
(ADR 20). Heute enthalten sind Ablage, Migrationen, Hintergrundlauf, Mail, Zugangsdaten und der Schutz
offener Transaktionen. API, Rechte und Blade-Komponenten folgen in 4.0 (#46).

## Einrichten

```bash
composer config repositories.wrkflw vcs https://github.com/apollo29/wrkflw
composer require apollo29/workflow-engine:^4.0
php artisan vendor:publish --tag=wrkflw-config   # config/wrkflw.php, nur für Änderungen nötig
php artisan migrate
```

- **Präfix vor dem ersten `migrate` festlegen** (`WF_TABLE_PREFIX`, Standard `wf_`). Die Engine benennt
  Tabellen nicht um.
- Die Tabellen liegen auf der Standardverbindung der App. Eine andere nennt `WF_DB_CONNECTION`.
- `migrate:rollback` lässt die Tabellen mit den Durchläufen stehen.

Danach liefert der Container die Engine:

```php
use WorkflowEngine\Engine\WorkflowEngine;

public function store(Request $request, WorkflowEngine $engine)
{
    $antrag = DB::transaction(function () use ($request, $engine) {
        $antrag = Antrag::create($request->validated());
        $engine->start('antrag-pruefen', ['id' => $antrag->id], 'antrag', (string) $antrag->id);

        return $antrag;
    });
}
```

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
  und im Verlauf.

## Offene Transaktionen

| In `DB::transaction()` | Verhalten |
| --- | --- |
| `start()` | Der Durchlauf ist gespeichert und hat eine ID. Schritte und Mails folgen nach dem Commit; nach einem Rollback ist nichts geschehen |
| `handleEvent()`, `goBack()`, `cancel()`, `approve()`, `reject()` | `OpenTransactionException` |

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
für dieselbe Datenbank sind zwei getrennte Transaktionen und stören sich nicht, ausser die App teilt
ihnen dasselbe PDO-Objekt zu. `after_commit` der Queue gilt für diese Mails nicht; sie gehen sofort in die Queue.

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
| `approvers` | Rollen für Freigaben. Ohne sie kann niemand freigeben ([Freigaben](freigaben.md)) |

Jeden anderen Anschluss ersetzt eine Bindung im Service Provider der App, als `scoped`:

```php
$this->app->scoped(MailerInterface::class, MeinMailer::class);
$this->app->scoped(ApprovalListenerInterface::class, FreigabeMails::class);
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
eintragen, `php artisan wrkflw:rotate-secrets` ausführen (je Mandant einmal) und ihn dann entfernen.

Eine Datenbank mit Zugangsdaten aus `WF_SECRET_KEY` behält ihren Weg:

```php
// config/services.php: 'wrkflw' => ['secret_key' => env('WF_SECRET_KEY')]
$this->app->scoped(SecretStoreInterface::class, fn () => new SodiumSecretStore(config('services.wrkflw.secret_key')));
```

`SodiumSecretStore::fromEnvironment()` taugt hier nicht: Mit `config:cache` liest Laravel `.env` nicht mehr.

## Bisher selbst verdrahtet?

Mit der Anmeldung kommen Migrationen und Scheduler dazu. Entweder umstellen: gleiches Präfix setzen, eigene
Migrationen und den eigenen Cron entfernen (die Tabellen erkennt das Paket). Oder abschalten, in der
`composer.json` der App:

```json
"extra": { "laravel": { "dont-discover": ["apollo29/workflow-engine"] } }
```
