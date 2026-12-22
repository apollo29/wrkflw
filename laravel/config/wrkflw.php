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
    ],

    'engine' => [
        // Versuche einer Aktion, danach schlägt der Durchlauf fehl. Der Abstand verdoppelt sich.
        'max_attempts' => 3,
        'retry_delay_seconds' => 60,
        // Höchstzahl automatischer Schritte am Stück (Schutz vor Endlosschleifen).
        'step_limit' => 1000,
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

    // Datenmodelle: Klassen mit WorkflowEngine\Model\DataModelSourceInterface.
    'models' => [],

    // Eigene Ablagen für Datenmodelle: 'name' => Klasse (WorkflowEngine\Contracts\PersistenceInterface).
    // Vorhanden sind 'db' (Verbindung der Engine) und 'rest'.
    'persistences' => [],

    // Trigger aus dem Code: Klassen mit WorkflowEngine\Contracts\TriggerSourceInterface.
    'triggers' => [],

    // Rollen für Freigaben: Klasse mit WorkflowEngine\Contracts\ApproverResolverInterface.
    // null = niemand hat eine Rolle.
    'approvers' => null,
];
