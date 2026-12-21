<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Engine\SystemClock;

/**
 * Übergang aus 3.x: nimmt weiter ein `\PDO` (ADR 17).
 *
 * @deprecated seit 4.0, entfällt in 5.0; DatabaseWorkflowRepository mit einer `Illuminate\Database\Connection`
 *             (in Laravel `DB::connection()`, sonst {@see DatabaseConnection}).
 */
final readonly class PdoWorkflowRepository extends DatabaseWorkflowRepository
{
    public function __construct(\PDO $pdo, ClockInterface $clock = new SystemClock())
    {
        parent::__construct(DatabaseConnection::fromPdo($pdo), $clock);
    }
}
