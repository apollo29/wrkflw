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
 * gleich aussehen. SQLite kennt Indexnamen nur einmal je Datenbank; dort steht der
 * Tabellenname davor.
 */
final readonly class Tables
{
    /** Alle Tabellen in der Reihenfolge, in der sie angelegt werden (Fremdschlüssel). */
    public const array ALL = [
        'wf_definition',
        'wf_instance',
        'wf_history',
        'wf_approval',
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
    ];

    private bool $sqlite;

    public function __construct(private Builder $schema)
    {
        $this->sqlite = $schema->getConnection() instanceof SQLiteConnection;
    }

    /** Legt alle fehlenden Tabellen an. */
    public function createMissing(): void
    {
        foreach (self::ALL as $table) {
            $this->createIfMissing($table);
        }
    }

    public function createIfMissing(string $table): void
    {
        if (!$this->schema->hasTable($table)) {
            $this->schema->create($table, function (Blueprint $t) use ($table): void {
                $this->defaults($t);
                $this->define($table, $t);
            });
        }
    }

    /** Name eines Index, wie ihn die Datenbank erwartet (siehe Klassenkommentar). */
    public function indexName(string $table, string $name): string
    {
        return $this->sqlite ? "{$table}_{$name}" : $name;
    }

    /**
     * Fügt einen Index hinzu, wenn es ihn (mit diesem Namen) noch nicht gibt.
     *
     * @param list<string> $columns
     */
    public function addIndexIfMissing(string $table, array $columns, string $name): void
    {
        $name = $this->indexName($table, $name);
        if (!$this->schema->hasIndex($table, $name)) {
            $this->schema->table($table, static function (Blueprint $t) use ($columns, $name): void {
                $t->index($columns, $name);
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

    private function index(Blueprint $t, string $name, string ...$columns): void
    {
        $t->index(array_values($columns), $this->indexName($t->getTable(), $name));
    }

    private function definition(Blueprint $t): void
    {
        $t->string('id', 64);
        $t->integer('version')->default(1);
        $t->string('name', 255);
        // Vollständige Definition als JSON (Format wie 2.x, F-114).
        $t->json('definition');
        // 1 = aktuelle (neueste) Version dieser id, genau eine je id. Für 2.x mitgeführt.
        $t->boolean('active')->default(true);
        // active | inactive | draft (F-10)
        $t->string('status', 16)->default('active');
        $t->dateTime('created_at')->useCurrent();
        $t->dateTime('updated_at')->useCurrent();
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
        $this->index($t, 'idx_wake', 'status', 'wake_at');
        $this->index($t, 'idx_subject', 'subject_type', 'subject_id');
        $this->index($t, 'idx_definition', 'definition_id', 'definition_ver', 'status');
        $this->index($t, 'idx_list', 'status', 'updated_at');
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
        $this->index($t, 'idx_instance', 'instance_id', 'id');
        $t->foreign('instance_id', 'fk_hist_instance')->references('id')->on('wf_instance')->cascadeOnDelete();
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
        $this->index($t, 'idx_open', 'state', 'role', 'due_at');
        $this->index($t, 'idx_instance', 'instance_id', 'id');
        $t->foreign('instance_id', 'fk_approval_instance')->references('id')->on('wf_instance')->cascadeOnDelete();
    }

    /**
     * `instance_id` für einen Fremdschlüssel auf eine schon bestehende `wf_instance`: Die
     * Sortierung muss dieselbe sein, und eine Datenbank aus 2.x hat die ihres Servers.
     */
    private function instanceReference(Blueprint $t): void
    {
        $column = $t->char('instance_id', 36);
        foreach ($this->schema->getColumns('wf_instance') as $existing) {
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
        $this->index($t, 'idx_until', 'locked_until');
    }

    /** Bremse für Bestätigungscodes (ADR 13): nur Hashes, Zeilen leben höchstens eine Stunde. */
    private function otpThrottle(Blueprint $t): void
    {
        $t->bigInteger('id', autoIncrement: true); // signed wie 3.x (nicht `id()`: unsigned)
        $t->char('identifier_key', 64);
        $t->char('recipient_key', 64);
        $t->char('requester_key', 64)->default('');
        $t->dateTime('sent_at');
        $this->index($t, 'idx_identifier', 'identifier_key', 'sent_at');
        $this->index($t, 'idx_recipient', 'recipient_key', 'sent_at');
        $this->index($t, 'idx_sent', 'sent_at');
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
        $this->index($t, 'idx_connection', 'connection_id');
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
        $this->index($t, 'idx_model', 'model');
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
        $this->index($t, 'idx_object', 'object_type', 'object_id', 'id');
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
        $this->index($t, 'idx_definition', 'definition_id');
    }

    /** Angewendete Migrationen ({@see \WorkflowEngine\Persistence\SchemaMigrator}). */
    private function schemaVersion(Blueprint $t): void
    {
        $t->string('name', 128)->primary();
        $t->dateTime('applied_at')->useCurrent();
    }
}
