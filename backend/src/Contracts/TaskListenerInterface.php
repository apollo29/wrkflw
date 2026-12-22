<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;

/**
 * Erweiterungspunkt für Aufgaben, etwa für Mails. Die Engine ruft ihn, nachdem der Stand gespeichert ist
 * und ausserhalb der Sperre. Eine Ausnahme hält den Ablauf nicht auf (sie steht ohne Text im Verlauf), und
 * ein verlorener Aufruf (Absturz) wird nicht wiederholt: für sicheren Versand hier nur einen Job einreihen.
 */
interface TaskListenerInterface
{
    /**
     * Der Durchlauf wartet jetzt auf diese Aufgaben; ein Aufruf je Schritt.
     *
     * @param non-empty-list<Task> $tasks
     */
    public function opened(array $tasks, WorkflowInstance $instance): void;

    /** Erledigt, samt Stand danach. Nach der letzten laufen die folgenden Schritte erst nach diesem Aufruf. */
    public function completed(Task $task, TaskProgress $progress, WorkflowInstance $instance): void;
}
