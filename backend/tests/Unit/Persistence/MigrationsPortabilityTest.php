<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\TestCase;

/**
 * Ziel ist MariaDB ≥ 10.6 UND MySQL 8. `ADD COLUMN|INDEX IF NOT EXISTS` kennt nur MariaDB
 * (MySQL: SQLSTATE 42000/1064). Die Existenzprüfung macht deshalb der SchemaMigrator.
 */
final class MigrationsPortabilityTest extends TestCase
{
    public function testMigrationsUseNoMariaDbOnlyAlterSyntax(): void
    {
        $files = glob(dirname(__DIR__, 3) . '/migrations/*.sql') ?: [];
        self::assertNotEmpty($files);

        foreach ($files as $file) {
            $sql = (string) file_get_contents($file);
            $code = implode("\n", array_filter(
                preg_split('/\r?\n/', $sql) ?: [],
                static fn (string $l): bool => !str_starts_with(ltrim($l), '--'),
            ));
            self::assertDoesNotMatchRegularExpression(
                '/\bADD\s+(COLUMN|INDEX|KEY)\s+IF\s+NOT\s+EXISTS\b/i',
                $code,
                basename($file) . ': MariaDB-only, Existenzprüfung gehört in den SchemaMigrator',
            );
        }
    }
}
