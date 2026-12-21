<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\Schema\Tables;

/**
 * Bringt eine Datenbank auf den Stand von 4.0, über den Schema-Builder (ADR 17).
 *
 * - Leere Datenbank: alle Tabellen in der heutigen Form anlegen ({@see Tables}), alle
 *   Migrationen als angewendet vermerken.
 * - 2.x-Datenbank (`wf_definition` vorhanden, `wf_schema_version` nicht): alle Migrationen
 *   in Reihenfolge ({@see Migrations}).
 * - 3.x- oder 4.x-Datenbank: nur fehlende Migrationen. Die Buchführung aus 3.x (Namen mit
 *   `.sql`) gilt weiter.
 *
 * Jede Migration läuft genau einmal und ist wiederholbar formuliert.
 */
final readonly class SchemaMigrator
{
    /** Rückgabe von {@see self::migrate()} für eine frisch angelegte Datenbank. */
    public const string FRESH = 'schema';

    private Connection $connection;

    /**
     * `\PDO` nur noch für Aufrufer aus 3.x; weitere Argumente von damals (Pfade zu
     * `schema.sql` und `migrations/`) werden ignoriert.
     */
    public function __construct(Connection|\PDO $connection)
    {
        $this->connection = $connection instanceof \PDO ? DatabaseConnection::fromPdo($connection) : $connection;
    }

    /**
     * @return list<string> was angewendet wurde ({@see self::FRESH} oder Namen der Migrationen)
     */
    public function migrate(): array
    {
        $schema = $this->connection->getSchemaBuilder();
        $tables = new Tables($schema);

        if (!$schema->hasTable('wf_definition')) {
            $tables->createMissing();
            foreach (Migrations::names() as $name) {
                $this->mark($name);
            }

            return [self::FRESH];
        }

        $applied = $schema->hasTable('wf_schema_version') ? $this->appliedMigrations() : [];
        $tables->createIfMissing('wf_schema_version');
        $done = [];
        foreach (Migrations::all() as $name => $migration) {
            if (in_array($name, $applied, true)) {
                continue;
            }
            $migration($schema, $tables);
            $this->mark($name);
            $done[] = $name;
        }

        return $done;
    }

    /**
     * Namen der angewendeten Migrationen, ohne die Endung `.sql` aus 3.x.
     *
     * @return list<string>
     */
    public function appliedMigrations(): array
    {
        $names = [];
        foreach ($this->connection->table('wf_schema_version')->orderBy('name')->pluck('name') as $name) {
            if (is_string($name)) {
                $names[] = str_ends_with($name, '.sql') ? substr($name, 0, -4) : $name;
            }
        }
        $names = array_values(array_unique($names));
        sort($names, SORT_STRING);

        return $names;
    }

    private function mark(string $name): void
    {
        $this->connection->table('wf_schema_version')->insertOrIgnore(['name' => $name]);
    }
}
