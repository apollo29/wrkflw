<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

/**
 * Übergang aus 3.x: nimmt weiter ein `\PDO` (ADR 17).
 *
 * @deprecated seit 4.0, entfällt in 5.0; DatabaseTablePersistence mit einer
 *             `Illuminate\Database\Connection` (in Laravel `DB::connection()`, sonst
 *             {@see DatabaseConnection}).
 */
final readonly class PdoTablePersistence extends DatabaseTablePersistence
{
    public function __construct(\PDO $pdo, ?\DateTimeZone $timezone = null)
    {
        parent::__construct(DatabaseConnection::fromPdo($pdo), $timezone);
    }
}
