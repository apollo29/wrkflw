<?php

declare(strict_types=1);

namespace WorkflowEngine\Task;

use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Contracts\TaskSupervisorInterface;
use WorkflowEngine\Rest\Actor;

/**
 * Was die Engine für Aufgaben braucht, gebündelt (ADR 26). Ohne es kennt die Engine keine Aufgaben: ein
 * Durchlauf schlägt an einem solchen Schritt mit klarer Meldung fehl.
 *
 * Ablage der Durchläufe, der Aufgaben und des Protokolls müssen dieselbe Datenbank-Verbindung nutzen,
 * damit das Erledigen ganz oder gar nicht gespeichert wird.
 */
final readonly class TaskGate
{
    /**
     * @param ApproverResolverInterface    $approvers   Rollen einer Person, derselbe wie für Freigaben
     * @param AuditLogInterface|null       $audit       Protokoll: wer wann, ohne Kommentar
     * @param TaskListenerInterface|null   $listener    Erweiterungspunkt, etwa für Mails
     * @param TaskSupervisorInterface|null $supervisors wer ohne die Rolle erledigen darf; ohne ihn niemand
     */
    public function __construct(
        public TaskRepositoryInterface $repository,
        public ApproverResolverInterface $approvers,
        public ?AuditLogInterface $audit = null,
        public ?TaskListenerInterface $listener = null,
        public ?TaskSupervisorInterface $supervisors = null,
    ) {
    }

    public function hasRole(Task $task, Actor $actor): bool
    {
        return in_array($task->role, $this->approvers->rolesOf($actor), true);
    }

    /** Kein Vier-Augen-Prinzip: Auch wer das Formular eingereicht hat, darf erledigen. */
    public function mayComplete(Task $task, Actor $actor): bool
    {
        return $this->hasRole($task, $actor) || $this->supervisors?->mayComplete($task, $actor) === true;
    }
}
