<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Illuminate\Database\Connection;
use Illuminate\Database\Schema\Builder;
use Illuminate\Database\SQLiteConnection;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\SchemaMigrator;

/**
 * Basis für Integrationstests gegen eine echte Datenbank: MariaDB, MySQL oder SQLite
 * (ADR 17).
 *
 * Die Verbindung kommt aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS, etwa
 * `mysql:host=127.0.0.1;port=3306;dbname=workflow_test;charset=utf8mb4` oder
 * `sqlite:/tmp/workflow_test.db` (eine Datei, damit mehrere Verbindungen dieselbe Datenbank
 * sehen). Ist WF_DB_DSN leer, werden die Tests übersprungen, damit die Suite ohne
 * Datenbank grün bleibt.
 *
 * Vor jedem Test wird die Datenbank angelegt (falls nötig), alle Tabellen werden entfernt
 * und das Schema über den {@see SchemaMigrator} frisch angelegt.
 */
abstract class IntegrationTestCase extends TestCase
{
    private ?Connection $connection = null;

    protected function setUp(): void
    {
        $dsn = self::dsn();
        if ($dsn === '') {
            self::markTestSkipped('WF_DB_DSN nicht gesetzt – Integrationstest übersprungen.');
        }

        if (str_starts_with($dsn, 'sqlite:')) {
            // Eine neue, leere Datei je Test.
            $file = substr($dsn, strlen('sqlite:'));
            if ($file !== '' && $file !== ':memory:' && is_file($file)) {
                unlink($file);
            }
            $this->connection = $this->newConnection();
        } else {
            $this->ensureDatabaseExists($dsn);
            $this->connection = $this->newConnection();
            $this->connection->getSchemaBuilder()->dropAllTables();
        }
        (new SchemaMigrator($this->connection))->migrate();
    }

    protected function tearDown(): void
    {
        $this->connection?->disconnect();
        $this->connection = null;
    }

    protected function connection(): Connection
    {
        return $this->connection ?? throw new \LogicException('Verbindung nicht initialisiert – setUp() nicht gelaufen?');
    }

    protected function schema(): Builder
    {
        return $this->connection()->getSchemaBuilder();
    }

    /** Das PDO der Verbindung, etwa für die veralteten `Pdo*`-Klassen. */
    protected function pdo(): \PDO
    {
        return $this->connection()->getPdo();
    }

    /**
     * Eigene, unabhängige Verbindung, etwa um in Nebenläufigkeits-Tests eine
     * Zeile aus einer zweiten Transaktion heraus zu sperren.
     */
    protected function newConnection(): Connection
    {
        return DatabaseConnection::fromDsn(self::dsn(), self::env('WF_DB_USER', 'root'), self::env('WF_DB_PASS', ''));
    }

    protected function isSqlite(): bool
    {
        return $this->connection() instanceof SQLiteConnection;
    }

    /** Für Tests, die es nur mit MariaDB/MySQL gibt (Zeilensperren, Daten aus 2.x/3.x). */
    protected function requireMySqlFamily(string $why): void
    {
        if (!DatabaseConnection::isMySqlFamily($this->connection())) {
            self::markTestSkipped("Nur MariaDB/MySQL: {$why}");
        }
    }

    protected static function dsn(): string
    {
        return self::env('WF_DB_DSN', '');
    }

    protected static function env(string $name, string $default): string
    {
        $value = getenv($name);

        return is_string($value) && $value !== '' ? $value : $default;
    }

    private function ensureDatabaseExists(string $dsn): void
    {
        if (preg_match('/dbname=([^;]+)/', $dsn, $m) !== 1) {
            return;
        }

        $server = new \PDO(
            (string) preg_replace('/;?dbname=[^;]+/', '', $dsn),
            self::env('WF_DB_USER', 'root'),
            self::env('WF_DB_PASS', ''),
            [\PDO::ATTR_ERRMODE => \PDO::ERRMODE_EXCEPTION],
        );
        $server->exec(sprintf(
            'CREATE DATABASE IF NOT EXISTS `%s` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci',
            str_replace('`', '', $m[1]),
        ));
    }
}
