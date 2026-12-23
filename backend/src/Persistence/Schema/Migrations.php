<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence\Schema;

use Illuminate\Database\Query\Builder as QueryBuilder;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Database\Schema\Builder;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\Rows;

/**
 * Die Migrationen seit 2.x auf dem Schema-Builder (ADR 17), in der Reihenfolge, in der
 * sie laufen. Bis 3.x lagen sie als SQL-Dateien in `migrations/`; die Namen sind dieselben
 * ohne `.sql`, damit eine 3.x-Datenbank ihre Buchführung behält.
 *
 * Tabellen heissen hier wie mit dem Standardpräfix; den Namen in der Datenbank liefert
 * {@see Tables::name()}. Neue Migrationen kommen ans Ende und ändern auch {@see Tables}. Ein
 * Host spielt sie über {@see \WorkflowEngine\Persistence\SchemaMigrator} ein, alle auf einmal
 * oder einzeln nach Namen.
 *
 * Jede Migration ist wiederholbar: Sie prüft über den Schema-Builder, ob Tabelle, Spalte
 * oder Index schon da ist (auf MariaDB und MySQL gleich, ohne `IF NOT EXISTS`). DDL ist in
 * MariaDB und MySQL nicht transaktional (auf SQLite schon, siehe SchemaMigrator); eine abgebrochene Migration wird deshalb nicht
 * vermerkt und beim nächsten Lauf wiederholt.
 */
final class Migrations
{
    private function __construct()
    {
    }

    /**
     * @return array<string, \Closure(Builder, Tables, \Closure(string, array<string, mixed>): void): void> Name => Migration; das dritte Argument meldet, was jemand wissen muss
     */
    public static function all(): array
    {
        return [
            // 2.x: Typ (email|page) für Vorlagen; bestehende Zeilen bekommen 'email'.
            '001_wf_template_type' => static function (Builder $schema, Tables $tables): void {
                $tables->addColumnIfMissing('wf_template', 'type', static fn (Blueprint $t) => $t->string('type', 16)->default('email')->after('name'));
            },
            // 2.x: Lebenszyklus (active|inactive|draft); bestehende Zeilen bleiben 'active'.
            '002_wf_definition_status' => static function (Builder $schema, Tables $tables): void {
                $tables->addColumnIfMissing('wf_definition', 'status', static fn (Blueprint $t) => $t->string('status', 16)->default('active')->after('active'));
            },
            // 2.x → 3.0: Änderungszeitpunkt je Version, Indizes für die Instanzliste,
            // Sperrfrist für Trigger, Buchführung der Migrationen.
            '3.0.0-001-v3' => static function (Builder $schema, Tables $tables): void {
                // Zuerst ohne Vorgabe anlegen und füllen, dann NOT NULL: SQLite nimmt bei ADD
                // COLUMN keine Vorgabe CURRENT_TIMESTAMP, und ein Abbruch dazwischen ist an der
                // noch leeren Spalte zu erkennen.
                $tables->addColumnIfMissing('wf_definition', 'updated_at', static fn (Blueprint $t) => $t->dateTime('updated_at')->nullable()->after('created_at'));
                if ($tables->isNullable('wf_definition', 'updated_at')) {
                    $definitions = static fn (): QueryBuilder => $schema->getConnection()->table($tables->name('wf_definition'));
                    foreach ($definitions()->whereNull('updated_at')->get(['id', 'version', 'created_at']) as $row) {
                        $definitions()
                            ->where('id', $row->id)
                            ->where('version', $row->version)
                            ->update(['updated_at' => $row->created_at]);
                    }
                    $schema->table($tables->name('wf_definition'), static function (Blueprint $t): void {
                        $t->dateTime('updated_at')->useCurrent()->change();
                    });
                }
                // 2.x setzte updated_at bei jeder Änderung selbst (ON UPDATE); seit 3.0 kommt
                // der Zeitpunkt aus der Uhr der Engine (Lease, ADR 4). Nur MariaDB/MySQL
                // hatten je ein 2.x-Schema.
                if (DatabaseConnection::isMySqlFamily($schema->getConnection())) {
                    $schema->table($tables->name('wf_instance'), static function (Blueprint $t): void {
                        $t->dateTime('updated_at')->useCurrent()->change();
                    });
                }
                $tables->addIndexIfMissing('wf_instance', ['definition_id', 'definition_ver', 'status'], 'idx_definition');
                $tables->addIndexIfMissing('wf_instance', ['status', 'updated_at'], 'idx_list');
                $tables->createIfMissing('wf_trigger_lock');
                $tables->createIfMissing('wf_schema_version');
            },
            // 3.0: REST-Datenquellen ohne Code (F-133 bis F-145).
            '3.0.0-002-rest' => static function (Builder $schema, Tables $tables): void {
                foreach (['wf_rest_connection', 'wf_rest_model', 'wf_trigger', 'wf_audit'] as $table) {
                    $tables->createIfMissing($table);
                }
            },
            // 3.3: Bremse für Mails mit Bestätigungscode (ADR 13, Nachtrag).
            '3.3.0-001-otp-throttle' => static function (Builder $schema, Tables $tables): void {
                $tables->createIfMissing('wf_otp_throttle');
            },
            // 3.3: Öffentliche Adressen (Veröffentlichungen).
            '3.3.0-002-publication' => static function (Builder $schema, Tables $tables): void {
                $tables->createIfMissing('wf_publication');
            },
            // 3.4: Grenze je Anfragendem (ADR 13, Nachtrag 3.5); bestehende Zeilen bekommen ''.
            '3.4.0-001-otp-requester' => static function (Builder $schema, Tables $tables): void {
                $tables->addColumnIfMissing('wf_otp_throttle', 'requester_key', static fn (Blueprint $t) => $t->char('requester_key', 64)->default('')->after('recipient_key'));
            },
            // 3.4: Endpunkte für den Schritt «API-Aufruf» (ADR 14).
            '3.4.0-001-rest-endpoint' => static function (Builder $schema, Tables $tables): void {
                $tables->createIfMissing('wf_rest_endpoint');
            },
            // 4.0: Freigaben (ADR 18).
            '4.0.0-001-approval' => static function (Builder $schema, Tables $tables): void {
                $tables->createIfMissing('wf_approval');
            },
            // 4.1: Ein Entwurf lässt die aktive Version jetzt in Betrieb (ADR 3, #108). Bis 4.0 schaltete er
            // den Ablauf aus, und so bleibt es (DatabaseWorkflowRepository). Hier wird das sichtbar: Der Entwurf
            // wird «Inaktiv». Nur Entwürfe von damals tragen `active` = 1; ein weiterer Lauf lässt neuere in Ruhe.
            '4.1.0-001-draft-off' => static function (Builder $schema, Tables $tables, \Closure $notice): void {
                $definitions = static fn (): QueryBuilder => $schema->getConnection()->table($tables->name('wf_definition'));
                $governing = $old = [];
                foreach ($definitions()->orderBy('id')->orderBy('version')->get(['id', 'version', 'status', 'active']) as $row) {
                    $row = Rows::of($row);
                    $id = Rows::str($row, 'id');
                    if (Rows::str($row, 'status') !== 'draft') {
                        $governing[$id] = Rows::str($row, 'status');
                        unset($old[$id]);
                    } elseif (Rows::int($row, 'active') === 1) {
                        $old[$id] = Rows::int($row, 'version');
                    }
                }
                foreach ($old as $id => $version) {
                    if (($governing[$id] ?? null) === 'active') {
                        $definitions()->where('id', (string) $id)->where('version', $version)->update(['status' => 'inactive']);
                        $notice('workflow.draft_switched_off', ['definitionId' => (string) $id, 'version' => $version]);
                    }
                }
            },
            // 4.1: Abläufe löschen (#115). Bestehende Zeilen behalten null.
            '4.1.0-002-definition-deleted' => static function (Builder $schema, Tables $tables): void {
                $tables->addColumnIfMissing('wf_definition', 'deleted_at', static fn (Blueprint $t) => $t->dateTime('deleted_at')->nullable()->after('updated_at'));
            },
            // 4.1: Aufgaben (ADR 26).
            '4.1.0-003-task' => static function (Builder $schema, Tables $tables): void {
                $tables->createIfMissing('wf_task');
            },
        ];
    }

    /**
     * @return list<string>
     */
    public static function names(): array
    {
        return array_keys(self::all());
    }
}
