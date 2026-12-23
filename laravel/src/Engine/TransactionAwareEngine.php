<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Engine;

use Illuminate\Contracts\Debug\ExceptionHandler;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\EngineOptions;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Exception\OpenTransactionException;
use WorkflowEngine\Laravel\Support\Reportable;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\TaskGate;

/**
 * Die Engine in Laravel, mit Rücksicht auf offene Transaktionen der Host-App (ADR 20):
 *
 * - `start()` legt den Durchlauf in der Transaktion an und lässt ihn nach dem Commit laufen.
 *   Nach einem Rollback gibt es ihn nicht, und nichts ging nach aussen.
 * - Ist nur dort eine Transaktion offen, wo die Queue der Mails ihre Jobs ablegt, wirft auch
 *   `start()`: Der Rollback nähme die Mails mit, den Durchlauf nicht.
 * - Alles andere (Ereignis, Zurück, Entscheid, Aufgabe, Abbruch, Fortsetzen) wirft {@see OpenTransactionException}.
 *
 * Der Container liefert diese Klasse für {@see WorkflowEngine}.
 */
final class TransactionAwareEngine extends WorkflowEngine
{
    public function __construct(
        private readonly OpenTransactions $transactions,
        private readonly ExceptionHandler $exceptions,
        WorkflowRepositoryInterface $repo,
        ActionRegistry $actions,
        ExpressionEvaluatorInterface $expressions,
        ClockInterface $clock,
        EngineOptions $options,
        ?ApprovalGate $approvals,
        ?TaskGate $tasks = null,
    ) {
        parent::__construct($repo, $actions, $expressions, $clock, $options, $approvals, $tasks);
    }

    /**
     * In einer offenen Transaktion kommt der Durchlauf am ersten Schritt zurück, bevor etwas
     * gelaufen ist. Den Stand danach liefert die Ablage nach dem Commit.
     */
    public function start(
        string $definitionId,
        array $context = [],
        ?string $subjectType = null,
        ?string $subjectId = null,
        ?Actor $startedBy = null,
    ): WorkflowInstance {
        $this->refuseOnQueue('start');
        if (!$this->transactions->onEngine()) {
            return parent::start($definitionId, $context, $subjectType, $subjectId, $startedBy);
        }

        $instance = $this->prepareStart($definitionId, $context, $subjectType, $subjectId, $startedBy);
        $id = $instance->id;
        $this->transactions->afterCommit(function () use ($id): void {
            try {
                $this->continueStart($id);
            } catch (\Throwable $e) {
                // Der Commit ist gelungen; die Anfrage soll daran nicht scheitern. Der
                // Hintergrundlauf übernimmt den Durchlauf nach Ablauf der Lease.
                $this->exceptions->report(Reportable::of($e));
            }
        });

        return $instance;
    }

    public function continueStart(string $instanceId): WorkflowInstance
    {
        $this->refuse('continueStart');

        return parent::continueStart($instanceId);
    }

    public function advance(WorkflowInstance $instance, ?WorkflowDefinition $def = null): void
    {
        $this->refuse('advance');
        parent::advance($instance, $def);
    }

    public function handleEvent(string $instanceId, string $event, array $payload = [], ?string $eventId = null, ?Actor $actor = null): WorkflowInstance
    {
        $this->refuse('handleEvent');

        return parent::handleEvent($instanceId, $event, $payload, $eventId, $actor);
    }

    public function goBack(string $instanceId, ?string $eventId = null): WorkflowInstance
    {
        $this->refuse('goBack');

        return parent::goBack($instanceId, $eventId);
    }

    public function cancel(string $instanceId): WorkflowInstance
    {
        $this->refuse('cancel');

        return parent::cancel($instanceId);
    }

    public function resume(string $instanceId, ?Actor $actor = null): WorkflowInstance
    {
        $this->refuse('resume');

        return parent::resume($instanceId, $actor);
    }

    public function wakeParent(string $parentId): bool
    {
        $this->refuse('wakeParent');

        return parent::wakeParent($parentId);
    }

    public function approve(int $approvalId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        $this->refuse('approve');

        return parent::approve($approvalId, $actor, $comment);
    }

    public function reject(int $approvalId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        $this->refuse('reject');

        return parent::reject($approvalId, $actor, $comment);
    }

    public function completeTask(int $taskId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        $this->refuse('completeTask');

        return parent::completeTask($taskId, $actor, $comment);
    }

    private function refuse(string $method): void
    {
        if ($this->transactions->onEngine()) {
            throw OpenTransactionException::during($method);
        }
        $this->refuseOnQueue($method);
    }

    private function refuseOnQueue(string $method): void
    {
        $connection = $this->transactions->onQueue();
        if ($connection !== null) {
            throw OpenTransactionException::onQueue($method, $connection);
        }
    }
}
