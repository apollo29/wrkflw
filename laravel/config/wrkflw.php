<?php

declare(strict_types=1);

/*
 * Einstellungen der Workflow-Engine. Nur einfache Werte und Klassennamen, damit `config:cache`
 * funktioniert; `env()` steht nur hier. Fehlt ein Eintrag, gilt die Vorgabe des Pakets.
 *
 * Klassen baut der Container, Abhängigkeiten im Konstruktor sind also möglich. Weitere
 * Anschlüsse (Interfaces aus WorkflowEngine\Contracts) ersetzt die App im eigenen Service
 * Provider mit `$this->app->scoped(...)`.
 */

return [
    'storage' => [
        // Verbindung aus config/database.php; null = Standardverbindung der App.
        'connection' => env('WF_DB_CONNECTION'),
        // Präfix der Tabellen. Es kommt nach einem Präfix der Verbindung.
        'prefix' => env('WF_TABLE_PREFIX', 'wf_'),
        // Je Mandant verschieden? Eine Klasse, die Verbindung und Präfix liefert
        // (WorkflowEngine\Laravel\Storage\StorageLocatorInterface).
        'locator' => null,
        // false: `php artisan migrate` lässt die Tabellen aus; dann `php artisan wrkflw:migrate`.
        'migrations' => true,
        // true: Eingaben, Fehlertexte, Kommentare und Verlauf mit dem APP_KEY verschlüsseln. Vor dem
        // Einschalten und vor jedem Wechsel des APP_KEY docs/betrieb.md lesen.
        'encrypt' => env('WF_ENCRYPT', false),
    ],

    // REST-API für die Oberfläche. Rechte: Gates der App, siehe docs/laravel.md.
    'api' => [
        // false: keine Routen, oder eigene Gruppe mit WorkflowEngine\Laravel\Http\ApiRoutes::register().
        'enabled' => true,
        'prefix' => 'wrkflw/api',
        // Ohne angemeldete Person antwortet die API immer mit 401, auch wenn `auth` hier fehlt.
        'middleware' => ['web', 'auth'],
    ],

    // Formulare ohne JavaScript, im Layout der App, und Dateien für Datei-Felder.
    'forms' => [
        // false: keine Routen, oder eigene Gruppe mit WorkflowEngine\Laravel\Http\FormRoutes::register().
        'enabled' => true,
        'prefix' => 'wrkflw/formular',
        'middleware' => ['web', 'auth'],
        // Blade-Ansicht der App, die {{ $form }} zeigt; null = keine Seiten ohne JavaScript.
        'view' => null,
        // Prüft und speichert Dateien, auch für <x-wrkflw::runner>: Klasse mit
        // WorkflowEngine\Form\FormUploadInterface. null = Datei-Felder zeigen nur einen Hinweis.
        'uploads' => null,
        // Eigenes HTML des Formulars: Klasse mit WorkflowEngine\Form\FormTemplateInterface.
        'template' => null,
        // Zusätzlicher Filter für Seitenvorlagen, läuft vor dem des Pakets: Klasse mit
        // WorkflowEngine\Form\HtmlSanitizerInterface.
        'sanitizer' => null,
    ],

    // Eingereichte Dateien in einer Freigabe öffnen. Den Zugriff darauf prüft die App.
    'files' => [
        // Etwa '/dateien/{value}'; auch {approvalId}, {instanceId}, {step}, {field}. null = kein Link.
        'url' => null,
        // Weitere erlaubte Herkunft, etwa 'https://dateien.example.org'.
        'origins' => [],
    ],

    // Adresse der Skripte, etwa auf einem CDN; null = public/vendor/wrkflw (`vendor:publish`).
    'assets' => null,

    // Eigene Texte der Oberfläche: 'runner.back' => 'Zurück'. Schlüssel: MESSAGES_ELEMENTS_DE im
    // Paket workflow-elements und WorkflowEngine\Form\FormMessages.
    'messages' => [],

    // Sprache für Datum und Zeit; null = 'de-CH'.
    'locale' => null,

    // Wer handelt: Klasse mit WorkflowEngine\Laravel\Access\ActorResolverInterface.
    // null = ID aus Morph-Name und Schlüssel des Benutzermodells (`user:7`), Name aus dem Attribut `name`.
    'actor' => null,

    // Verwaltung der REST-Datenquellen (nur mit dem Gate `wrkflw.admin`).
    'data_sources' => true,

    'publications' => [
        // Präfix öffentlicher Adressen, etwa https://app.example.org/w/; null = keine
        // Veröffentlichungen. Die Seite dahinter baut die App.
        'url' => null,
        // Startangaben, die nie aus der Adresse kommen dürfen, etwa eine Personen-ID.
        'protected_inputs' => [],
    ],

    'editor' => [
        // true: Editor und API speichern nur Entwürfe; das Veröffentlichen übernimmt die App.
        'drafts_only' => false,
    ],

    // Datei-Prüfungen für den Editor: Klasse mit WorkflowEngine\Contracts\UploadHandlerCatalogInterface.
    'uploads' => null,

    'engine' => [
        // Versuche einer Aktion, danach schlägt der Durchlauf fehl. Der Abstand verdoppelt sich.
        'max_attempts' => 3,
        'retry_delay_seconds' => 60,
        // Höchstzahl automatischer Schritte am Stück (Schutz vor Endlosschleifen).
        'step_limit' => 1000,
    ],

    // Grenzen für Bedingungen und Zeitpunkte in Abläufen; siehe docs/betrieb.md.
    'expressions' => [
        'max_length' => 4000,
        // Werte in allen Listen und Bereichen (1..5) eines Ausdrucks zusammen.
        'max_values' => 1000,
        'max_pattern_length' => 500,
        // Zeichen des Textes, den `matches` vergleicht.
        'max_text_length' => 10000,
    ],

    'runner' => [
        // Hintergrundlauf jede Minute über den Scheduler von Laravel.
        'schedule' => true,
        // Auch die Queue über den Scheduler abarbeiten, für Hosting ohne dauerhaften Worker.
        'queue_worker' => false,
        // Durchläufe je Lauf, und wie lange ein Lauf sie höchstens belegt.
        'batch_size' => 50,
        'lease_seconds' => 300,
    ],

    // Mails gehen über die Queue. Die Wiederholung übernimmt sie, nicht die Engine.
    'mail' => [
        // Mailer aus config/mail.php, Verbindung und Queue aus config/queue.php; null = Standard.
        'mailer' => env('WF_MAILER'),
        'queue_connection' => env('WF_QUEUE_CONNECTION'),
        'queue' => env('WF_QUEUE'),
        'tries' => 5,
        // Abstand vor dem 2., 3., … Versuch in Sekunden.
        'backoff' => [60, 300, 900, 3600],
    ],

    'log' => [
        // Kanal aus config/logging.php; null = Standard.
        'channel' => env('WF_LOG_CHANNEL'),
    ],

    'rest' => [
        // Erlaubte Ziele der REST-Datenquellen (`api.example.com`, `*.example.com`);
        // null = alle öffentlichen Adressen.
        'allowed_hosts' => null,
        'allow_writes' => true,
        'timeout_seconds' => 10,
        'max_response_bytes' => 1_048_576,
        'max_redirects' => 3,
        'max_results' => 100,
    ],

    // Eigene Aktionen: 'schluessel' => Klasse (WorkflowEngine\Contracts\ActionInterface).
    'actions' => [],

    // Aktionen abschalten, auch eingebaute: ['api_call', 'write_data']. Der Editor bietet sie nicht mehr an,
    // die Prüfung lehnt sie ab, laufende Durchläufe schlagen dort fehl.
    'disabled_actions' => [],

    // Datenmodelle: Klassen mit WorkflowEngine\Model\DataModelSourceInterface.
    'models' => [],

    // Eigene Ablagen für Datenmodelle: 'name' => Klasse (WorkflowEngine\Contracts\PersistenceInterface).
    // Vorhanden sind 'db' (Verbindung der Engine) und 'rest'.
    'persistences' => [],

    // Trigger aus dem Code: Klassen mit WorkflowEngine\Contracts\TriggerSourceInterface.
    'triggers' => [],

    // Rollen für Freigaben und Aufgaben: Klasse mit WorkflowEngine\Contracts\ApproverResolverInterface.
    // null = niemand hat eine Rolle.
    'approvers' => null,

    // Rollen zur Auswahl im Editor: Klasse mit WorkflowEngine\Contracts\RoleCatalogInterface.
    // null = Textfeld.
    'roles' => null,
];
