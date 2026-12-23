<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence\Schema;

use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\Builder;
use Illuminate\Database\SQLiteConnection;

/**
 * Die Tabellen der Engine auf dem Schema-Builder (ADR 17), Stand 4.0.
 *
 * Eine frische Datenbank bekommt alle Tabellen in dieser Form; Migrationen, die eine
 * Tabelle nachträglich anlegen, nutzen dieselbe Beschreibung. JSON-Spalten sind `json`
 * (MariaDB: Alias für LONGTEXT mit Prüfung, MySQL: JSON, SQLite: TEXT). Zeitpunkte stehen
 * als DATETIME in der Zeitzone der Anwendung (wie in 2.x und 3.x).
 *
 * Indexnamen sind dieselben wie in 3.x, damit eine übernommene Datenbank und eine frische
 * gleich aussehen. Ausnahme: Tabellen aus 2.x behalten ihre Kollation. SQLite kennt Indexnamen nur einmal je Datenbank; dort steht der
 * Tabellenname davor. Namen von Fremdschlüsseln gelten in MariaDB und MySQL je Datenbank;
 * mit einem anderen Präfix steht es deshalb davor.
 */
final readonly class Tables
{
    /**
     * Alle Tabellen (Namen mit Standardpräfix, siehe {@see TableNames}) in der Reihenfolge, in
     * der sie angelegt werden: wegen der Fremdschlüssel der Durchlauf vor Verlauf und Freigaben, und
     * `wf_definition` zuletzt. An ihr erkennt der Migrator eine Installation; bricht das
     * Anlegen vorher ab, legt der nächste Lauf den Rest an. Sie braucht deshalb nur eine
     * Anweisung (keine Indizes in {@see self::INDEXES}).
     */
    public const array ALL = [
        'wf_instance',
        'wf_history',
        'wf_approval',
        'wf_task',
        'wf_template',
        'wf_trigger_lock',
        'wf_otp_throttle',
        'wf_rest_connection',
        'wf_rest_model',
        'wf_rest_endpoint',
        'wf_trigger',
        'wf_audit',
        'wf_publication',
        'wf_schema_version',
        'wf_definition',
    ];

    /**
     * Indizes je Tabelle (Name => Spalten). Der Schema-Builder legt sie in eigenen Anweisungen
     * nach der Tabelle an, siehe {@see self::createIfMissing()}.
     */
    private const array INDEXES = [
        'wf_instance' => [
            'idx_wake' => ['status', 'wake_at'],
            'idx_subject' => ['subject_type', 'subject_id'],
            'idx_definition' => ['definition_id', 'definition_ver', 'status'],
            'idx_list' => ['status', 'updated_at'],
        ],
        'wf_history' => [
            'idx_instance' => ['instance_id', 'id'],
        ],
        'wf_approval' => [
            'idx_open' => ['state', 'role', 'due_at'],
            'idx_instance' => ['instance_id', 'id'],
        ],
        'wf_task' => [
            'idx_open' => ['state', 'role', 'due_at'],
        ],
        'wf_trigger_lock' => [
            'idx_until' => ['locked_until'],
        ],
        'wf_otp_throttle' => [
            'idx_identifier' => ['identifier_key', 'sent_at'],
            'idx_recipient' => ['recipient_key', 'sent_at'],
            'idx_sent' => ['sent_at'],
        ],
        'wf_rest_model' => [
            'idx_connection' => ['connection_id'],
        ],
        'wf_rest_endpoint' => [
            'idx_connection' => ['connection_id'],
        ],
        'wf_trigger' => [
            'idx_model' => ['model'],
        ],
        'wf_audit' => [
            'idx_object' => ['object_type', 'object_id', 'id'],
        ],
        'wf_publication' => [
            'idx_definition' => ['definition_id'],
        ],
    ];

    /** Eindeutige Indizes; sie dienen auch dem Fremdschlüssel. */
    private const array UNIQUE = [
        'wf_task' => [
            'uq_round' => ['instance_id', 'round', 'task_key'],
        ],
    ];

    /** Tabellen, deren Zeilen mit ihrem Durchlauf gehen: Name des Fremdschlüssels auf `wf_instance`. */
    private const array INSTANCE_KEYS = [
        'wf_history' => 'fk_hist_instance',
        'wf_approval' => 'fk_approval_instance',
        'wf_task' => 'fk_task_instance',
    ];

    private bool $sqlite;

    /** Präfix der Verbindung (Laravel) und der Engine zusammen, wie es in der Datenbank steht. */
    private string $fullPrefix;

    public function __construct(private Builder $schema, private TableNames $names = new TableNames())
    {
        $this->sqlite = $schema->getConnection() instanceof SQLiteConnection;
        $this->fullPrefix = $schema->getConnection()->getTablePrefix() . $names->prefix;
    }

    /** Name der Tabelle für den Builder (ohne das Präfix der Verbindung, das setzt er selbst). */
    public function name(string $table): string
    {
        return $this->names->of($table);
    }

    /** Legt alle fehlenden Tabellen an. */
    public function createMissing(): void
    {
        foreach (self::ALL as $table) {
            $this->createIfMissing($table);
        }
    }

    /**
     * Legt eine Tabelle samt Indizes und Fremdschlüssel an. Bei einer vorhandenen Tabelle wird
     * ergänzt, was davon fehlt: Der Schema-Builder braucht dafür mehrere Anweisungen, und ein
     * Lauf kann dazwischen abgebrochen sein.
     */
    public function createIfMissing(string $table): void
    {
        $name = $this->name($table);
        if (!$this->schema->hasTable($name)) {
            $this->schema->create($name, function (Blueprint $t) use ($table): void {
                $this->defaults($t);
                $this->define($table, $t);
            });
        }
        foreach (self::INDEXES[$table] ?? [] as $index => $columns) {
            $this->addIndexIfMissing($table, $columns, $index);
        }
        foreach (self::UNIQUE[$table] ?? [] as $index => $columns) {
            $this->addIndexIfMissing($table, $columns, $index, unique: true);
        }
        // Nach den Indizes, sonst legt InnoDB für den Fremdschlüssel einen eigenen an.
        if (isset(self::INSTANCE_KEYS[$table]) && $this->schema->getForeignKeys($name) === []) {
            $this->schema->table($name, fn (Blueprint $t) => $this->instanceKey($t, $table));
        }
    }

    /** Name eines Index, wie ihn die Datenbank erwartet (siehe Klassenkommentar). */
    public function indexName(string $table, string $name): string
    {
        return $this->sqlite ? $this->fullPrefix . substr($table, strlen(TableNames::DEFAULT_PREFIX)) . "_{$name}" : $name;
    }

    /**
     * Fügt einer vorhandenen Tabelle eine Spalte hinzu, wenn sie noch fehlt.
     *
     * @param \Closure(Blueprint): mixed $column
     */
    public function addColumnIfMissing(string $table, string $name, \Closure $column): void
    {
        $table = $this->name($table);
        if ($this->schema->hasTable($table) && !$this->schema->hasColumn($table, $name)) {
            $this->schema->table($table, static function (Blueprint $t) use ($column): void {
                $column($t);
            });
        }
    }

    public function isNullable(string $table, string $column): bool
    {
        foreach ($this->schema->getColumns($this->name($table)) as $c) {
            if ($c['name'] === $column) {
                return $c['nullable'];
            }
        }

        return false;
    }

    /**
     * Fügt einen Index hinzu, wenn es ihn (mit diesem Namen) noch nicht gibt.
     *
     * @param list<string> $columns
     */
    public function addIndexIfMissing(string $table, array $columns, string $name, bool $unique = false): void
    {
        $name = $this->indexName($table, $name);
        $table = $this->name($table);
        if (!$this->schema->hasIndex($table, $name)) {
            $this->schema->table($table, static function (Blueprint $t) use ($columns, $name, $unique): void {
                $unique ? $t->unique($columns, $name) : $t->index($columns, $name);
            });
        }
    }

    private function defaults(Blueprint $t): void
    {
        $t->engine('InnoDB');
        $t->charset('utf8mb4');
        $t->collation('utf8mb4_unicode_ci');
    }

    private function define(string $table, Blueprint $t): void
    {
        match ($table) {
            'wf_definition' => $this->definition($t),
            'wf_instance' => $this->instance($t),
            'wf_history' => $this->history($t),
            'wf_approval' => $this->approval($t),
            'wf_task' => $this->task($t),
            'wf_template' => $this->template($t),
            'wf_trigger_lock' => $this->triggerLock($t),
            'wf_otp_throttle' => $this->otpThrottle($t),
            'wf_rest_connection' => $this->restConnection($t),
            'wf_rest_model', 'wf_rest_endpoint' => $this->restSpec($t),
            'wf_trigger' => $this->trigger($t),
            'wf_audit' => $this->audit($t),
            'wf_publication' => $this->publication($t),
            'wf_schema_version' => $this->schemaVersion($t),
            default => throw new \LogicException("Unbekannte Tabelle '{$table}'."),
        };
    }

    private function definition(Blueprint $t): void
    {
        $t->string('id', 64);
        $t->integer('version')->default(1);
        $t->string('name', 255);
        // Vollständige Definition als JSON (Format wie 2.x, F-114).
        $t->json('definition');
        // Genau eine je id: seit 4.1 die Version, die über Starts bestimmt, sonst der erste Entwurf (ADR 3).
        // Bis 4.0 die neueste; daran erkennen Start und Migration 4.1.0-001 Entwürfe von damals.
        $t->boolean('active')->default(true);
        // active | inactive | draft (F-10)
        $t->string('status', 16)->default('active');
        $t->dateTime('created_at')->useCurrent();
        $t->dateTime('updated_at')->useCurrent();
        // Gelöschter Ablauf (4.1, ADR 3): bleibt stehen für seine Durchläufe und die Nummer.
        $t->dateTime('deleted_at')->nullable();
        $t->primary(['id', 'version']);
    }

    private function instance(Blueprint $t): void
    {
        $t->char('id', 36)->primary();
        $t->string('definition_id', 64);
        $t->integer('definition_ver');
        $t->string('current_step', 128);
        // running | waiting_event | waiting_timer | completed | failed | cancelled | rejected
        $t->string('status', 32);
        $t->json('context');
        $t->dateTime('wake_at')->nullable();
        $t->integer('attempts')->default(0);
        $t->string('subject_type', 64)->nullable();
        $t->string('subject_id', 64)->nullable();
        $t->text('last_error')->nullable();
        $t->dateTime('created_at')->useCurrent();
        $t->dateTime('updated_at')->useCurrent();
    }

    private function history(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true); // signed wie 3.x (nicht `id()`: unsigned)
        $t->char('instance_id', 36);
        $t->string('kind', 32);
        $t->string('step', 128)->nullable();
        // Nur Namen und technische Angaben, keine eingegebenen Werte (F-91).
        $t->json('detail')->nullable();
        $t->dateTime('created_at')->useCurrent();
        if ($this->sqlite) {
            $this->instanceKey($t, 'wf_history'); // geht dort nur zusammen mit der Tabelle
        }
    }

    /** Verlauf und Freigaben gehen mit ihrem Durchlauf. */
    private function instanceKey(Blueprint $t, string $table): void
    {
        $name = ($this->fullPrefix === TableNames::DEFAULT_PREFIX ? '' : $this->fullPrefix) . self::INSTANCE_KEYS[$table];
        $t->foreign('instance_id', $name)->references('id')->on($this->name('wf_instance'))->cascadeOnDelete();
    }

    /** Freigaben (ADR 18): je Anfrage eine Zeile, höchstens einmal entschieden. */
    private function approval(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true); // signed wie die übrigen
        $this->instanceReference($t);
        $t->string('step', 128);
        $t->string('title', 255);
        // Rollen vergleicht die Engine genau; die Liste soll dieselben Zeilen finden.
        $role = $t->string('role', 64);
        if (!$this->sqlite) {
            $role->collation('utf8mb4_bin');
        }
        $t->integer('level')->default(1);
        // open | approved | rejected | skipped
        $t->string('state', 16);
        $t->dateTime('requested_at');
        $t->dateTime('due_at')->nullable();
        $t->dateTime('decided_at')->nullable();
        $t->string('actor_id', 255)->nullable();
        $t->string('actor_name', 255)->nullable();
        $t->text('comment')->nullable();
        if ($this->sqlite) {
            $this->instanceKey($t, 'wf_approval'); // wie beim Verlauf
        }
    }

    private function task(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true);
        $this->instanceReference($t);
        $t->string('step', 128);
        $t->integer('round');
        $t->integer('position');
        // Schlüssel und Rollen vergleicht die Engine genau.
        $exact = [$t->string('task_key', 64), $t->string('role', 64)];
        if (!$this->sqlite) {
            foreach ($exact as $column) {
                $column->collation('utf8mb4_bin');
            }
        }
        $t->string('title', 255);
        // open | done | skipped
        $t->string('state', 16);
        $t->dateTime('opened_at');
        $t->dateTime('due_at')->nullable();
        $t->dateTime('done_at')->nullable();
        $t->string('actor_id', 255)->nullable();
        $t->string('actor_name', 255)->nullable();
        $t->text('comment')->nullable();
        if ($this->sqlite) {
            $this->instanceKey($t, 'wf_task'); // wie beim Verlauf
        }
    }

    /**
     * `instance_id` für einen Fremdschlüssel auf eine schon bestehende `wf_instance`: Die
     * Sortierung muss dieselbe sein, und eine Datenbank aus 2.x hat die ihres Servers.
     */
    private function instanceReference(Blueprint $t): void
    {
        $column = $t->char('instance_id', 36);
        foreach ($this->schema->getColumns($this->name('wf_instance')) as $existing) {
            if (!$this->sqlite && $existing['name'] === 'id' && $existing['collation'] !== null) {
                $column->collation($existing['collation']);
            }
        }
    }

    private function template(Blueprint $t): void
    {
        $t->string('id', 64)->primary();
        $t->string('name', 255);
        // email (Betreff + Inhalt) | page (Inhalt)
        $t->string('type', 16)->default('email');
        $t->string('subject', 1024)->default('');
        $t->mediumText('body');
        $t->dateTime('updated_at')->useCurrent()->useCurrentOnUpdate();
    }

    /** Sperrfrist für Trigger: je Trigger und Datensatz höchstens ein Start (F-143). */
    private function triggerLock(Blueprint $t): void
    {
        $t->string('trigger_key', 128);
        $t->string('subject_key', 191);
        $t->dateTime('locked_until');
        $t->primary(['trigger_key', 'subject_key']);
    }

    /** Bremse für Bestätigungscodes (ADR 13): nur Hashes, Zeilen leben höchstens eine Stunde. */
    private function otpThrottle(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true); // signed wie 3.x (nicht `id()`: unsigned)
        $t->char('identifier_key', 64);
        $t->char('recipient_key', 64);
        $t->char('requester_key', 64)->default('');
        $t->dateTime('sent_at');
    }

    /** Zugangsdaten nur verschlüsselt (SodiumSecretStore, ADR 10). */
    private function restConnection(Blueprint $t): void
    {
        $t->string('id', 64)->primary();
        $t->string('name', 255);
        $t->string('base_url', 2048);
        $t->string('auth_type', 16)->default('none');
        $t->string('auth_header', 128)->nullable();
        $t->text('secret')->nullable();
        $t->dateTime('created_at')->useCurrent();
        $t->dateTime('updated_at')->useCurrent();
    }

    /** REST-Datenmodelle (F-141) und Endpunkte (ADR 14); nicht versioniert. */
    private function restSpec(Blueprint $t): void
    {
        $t->string('name', 64)->primary();
        $t->string('label', 255);
        $t->string('connection_id', 64);
        $t->json('spec');
        $t->dateTime('updated_at')->useCurrent();
    }

    /** Vom Admin eingerichtete Trigger (F-142). */
    private function trigger(Blueprint $t): void
    {
        $t->string('id', 64)->primary();
        $t->string('name', 255);
        $t->string('model', 64);
        $t->string('definition_id', 64);
        $t->json('conditions');
        $t->json('inputs');
        $t->integer('interval_minutes')->default(15);
        $t->integer('lock_days')->default(7);
        $t->boolean('active')->default(false);
        $t->dateTime('last_polled_at')->nullable();
        $t->dateTime('updated_at')->useCurrent();
    }

    /** Protokoll der Änderungen an Datenquellen, ohne Zugangsdaten (F-145). */
    private function audit(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true); // signed wie 3.x (nicht `id()`: unsigned)
        $t->dateTime('at');
        $t->string('actor_id', 64);
        $t->string('actor_name', 255);
        $t->string('action', 64);
        $t->string('object_type', 32);
        $t->string('object_id', 64);
        $t->json('detail')->nullable();
    }

    /** Öffentliche Adressen, über die Unbekannte einen Workflow starten. */
    private function publication(Blueprint $t): void
    {
        $t->string('name', 64)->primary();
        $t->string('definition_id', 64);
        $t->string('title', 255)->default('');
        $t->text('description')->nullable();
        $t->boolean('active')->default(false);
        $t->date('valid_until')->nullable();
        $t->json('fixed_inputs');
        $t->json('url_inputs');
        $t->integer('starts')->default(0);
        $t->dateTime('created_at')->useCurrent();
        $t->dateTime('updated_at')->useCurrent();
    }

    /** Angewendete Migrationen ({@see \WorkflowEngine\Persistence\SchemaMigrator}). */
    private function schemaVersion(Blueprint $t): void
    {
        $t->string('name', 128)->primary();
        $t->dateTime('applied_at')->useCurrent();
    }
}
