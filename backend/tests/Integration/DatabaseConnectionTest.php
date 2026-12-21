<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration;

use WorkflowEngine\Persistence\Schema\Tables;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/**
 * Prüft, dass die Test-Datenbank erreichbar ist und das Schema angelegt werden kann.
 */
final class DatabaseConnectionTest extends IntegrationTestCase
{
    public function testSchemaIsCreated(): void
    {
        foreach (Tables::ALL as $table) {
            self::assertTrue($this->schema()->hasTable($table), $table);
        }
    }

    public function testTablesUseUtf8mb4(): void
    {
        $this->requireMySqlFamily('Zeichensatz der Tabellen');

        foreach ($this->schema()->getTables() as $table) {
            if (str_starts_with((string) $table['name'], 'wf_')) {
                self::assertStringStartsWith('utf8mb4', (string) $table['collation'], (string) $table['name']);
            }
        }
    }
}
