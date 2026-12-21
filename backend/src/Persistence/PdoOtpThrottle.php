<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

/**
 * Übergang aus 3.x: nimmt weiter ein `\PDO` (ADR 17).
 *
 * @deprecated seit 4.0, entfällt in 5.0; DatabaseOtpThrottle mit einer `Illuminate\Database\Connection`
 *             (in Laravel `DB::connection()`, sonst {@see DatabaseConnection}).
 */
final readonly class PdoOtpThrottle extends DatabaseOtpThrottle
{
    public function __construct(\PDO $pdo)
    {
        parent::__construct(DatabaseConnection::fromPdo($pdo));
    }
}
