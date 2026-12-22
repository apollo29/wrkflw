<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\SQLiteConnection;
use Psr\Log\LoggerInterface;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\Schema\TableNames;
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
 * Jede Migration läuft genau einmal und ist wiederholbar formuliert; nach einem Abbruch macht
 * der nächste Lauf fertig.
 *
 * Ein eigenständiger Host ruft {@see self::migrate()} auf (oder `bin/migrate.php`). Ein Host
 * mit eigenen Migrationen (Laravel) legt je Namen aus {@see Migrations::names()} eine Migration
 * an, die `migrate($name)` aufruft; beide Buchführungen bleiben so im Einklang, gleich über
 * welchen Weg eine Datenbank gehoben wurde.
 */
final readonly class SchemaMigrator
{
    /** Rückgabe von {@see self::migrate()} für eine frisch angelegte Datenbank. */
    public const string FRESH = 'schema';

    private Connection $connection;

    private TableNames $names;

    /**
     * `\PDO` nur noch für Aufrufer aus 3.x. Damals folgten die Pfade zu `schema.sql` und
     * `migrations/`; Pfade werden ignoriert.
     *
     * @param TableNames|string    $names  Tabellen-Präfix (Standard `wf_`)
     * @param LoggerInterface|null $logger bekommt, was eine Migration an Daten umstellt; ohne ihn geht
     *                                     es ins Fehlerprotokoll von PHP
     */
    public function __construct(
        Connection|\PDO $connection,
        TableNames|string $names = new TableNames(),
        private ?LoggerInterface $logger = null,
    ) {
        $this->connection = $connection instanceof \PDO ? DatabaseConnection::fromPdo($connection) : $connection;
        if (is_string($names)) {
            $names = strpbrk($names, '/\\') === false ? new TableNames($names) : new TableNames();
        }
        $this->names = $names;
    }

    /**
     * Wendet alle fehlenden Migrationen an, mit `$upTo` nur die bis und mit dieser. Eine leere
     * Datenbank bekommt immer das ganze Schema.
     *
     * @return list<string> was angewendet wurde ({@see self::FRESH} oder Namen der Migrationen)
     */
    public function migrate(?string $upTo = null): array
    {
        $migrations = Migrations::all();
        if ($upTo !== null && !isset($migrations[$upTo])) {
            throw new WorkflowException("Die Migration '{$upTo}' gibt es nicht.");
        }
        $schema = $this->connection->getSchemaBuilder();
        $tables = new Tables($schema, $this->names);

        if (!$this->isInstalled()) {
            $this->atomic(function () use ($tables): void {
                $tables->createMissing();
                foreach (Migrations::names() as $name) {
                    $this->mark($name);
                }
            });

            return [self::FRESH];
        }

        $pending = $this->pending();
        $tables->createIfMissing('wf_schema_version');
        $done = [];
        foreach ($migrations as $name => $migration) {
            if (in_array($name, $pending, true)) {
                $this->atomic(function () use ($migration, $schema, $tables, $name): void {
                    $migration($schema, $tables, $this->notice(...));
                    $this->mark($name);
                });
                $done[] = $name;
            }
            if ($name === $upTo) {
                break;
            }
        }

        return $done;
    }

    /**
     * Namen der Migrationen, die noch fehlen, in Reihenfolge (leere Datenbank: alle). Ändert
     * nichts.
     *
     * @return list<string>
     */
    public function pending(): array
    {
        return array_values(array_diff(Migrations::names(), $this->appliedMigrations()));
    }

    /**
     * Namen der angewendeten Migrationen, ohne die Endung `.sql` aus 3.x.
     *
     * @return list<string>
     */
    public function appliedMigrations(): array
    {
        if (!$this->isInstalled() || !$this->connection->getSchemaBuilder()->hasTable($this->names->of('wf_schema_version'))) {
            return [];
        }
        $names = [];
        foreach ($this->connection->table($this->names->of('wf_schema_version'))->orderBy('name')->pluck('name') as $name) {
            if (is_string($name)) {
                $names[] = str_ends_with($name, '.sql') ? substr($name, 0, -4) : $name;
            }
        }
        $names = array_values(array_unique($names));
        sort($names, SORT_STRING);

        return $names;
    }

    /**
     * Auf SQLite ganz oder gar nicht: DDL ist dort transaktional, und eine Spalte zu ändern
     * baut die Tabelle über eine Kopie neu auf; ein Abbruch dabei liesse die Daten in der Kopie
     * liegen. MariaDB und MySQL beenden mit jeder DDL-Anweisung die Transaktion; dort ist jede
     * Migration so geschrieben, dass der nächste Lauf sie fertig macht.
     *
     * @param \Closure(): void $work
     */
    private function atomic(\Closure $work): void
    {
        if ($this->connection instanceof SQLiteConnection) {
            $this->connection->transaction($work);
        } else {
            $work();
        }
    }

    /**
     * Ein Fehler im Log darf die Migration nicht abbrechen.
     *
     * @param array<string, mixed> $context
     */
    private function notice(string $message, array $context): void
    {
        try {
            if ($this->logger !== null) {
                $this->logger->warning($message, $context);

                return;
            }
        } catch (\Throwable) {
            // Dann ins Fehlerprotokoll.
        }
        error_log("wrkflw: {$message} " . json_encode($context, \JSON_UNESCAPED_UNICODE | \JSON_PARTIAL_OUTPUT_ON_ERROR));
    }

    private function isInstalled(): bool
    {
        return $this->connection->getSchemaBuilder()->hasTable($this->names->of('wf_definition'));
    }

    private function mark(string $name): void
    {
        $this->connection->table($this->names->of('wf_schema_version'))->insertOrIgnore(['name' => $name]);
    }
}
