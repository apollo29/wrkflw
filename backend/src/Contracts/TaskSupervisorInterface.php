<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\Task;

/**
 * Freiwillige Ausnahme der Host-App: Diese Personen erledigen eine Aufgabe auch ohne deren Rolle, etwa
 * eine Verwaltung (ADR 26). Gilt nur für Aufgaben, nie für Freigaben.
 */
interface TaskSupervisorInterface
{
    public function mayComplete(Task $task, Actor $actor): bool;
}
