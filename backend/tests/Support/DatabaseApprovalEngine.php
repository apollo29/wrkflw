<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Illuminate\Database\Connection;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Action\SubWorkflowAction;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseApprovalRepository;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;
use WorkflowEngine\Persistence\DatabaseTaskRepository;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Task\TaskGate;

/** Engine mit Freigaben auf einer echten Datenbank, auch für `approval-worker.php`. */
final readonly class DatabaseApprovalEngine
{
    public WorkflowEngine $engine;

    public DatabaseWorkflowRepository $workflows;

    public DatabaseApprovalRepository $approvals;

    public DatabaseTaskRepository $tasks;

    public DatabaseDataSourceStore $audit;

    public FrozenClock $clock;

    /**
     * @param (\Closure(WorkflowInstance): void)|null $duringAction läuft in jeder Aktion `send_email`
     */
    public function __construct(
        Connection $db,
        bool $withApprovals = true,
        ?\Closure $duringAction = null,
        ?ApprovalListenerInterface $listener = null,
        ?ContentCipherInterface $cipher = null,
        bool $withTasks = true,
        ?TaskListenerInterface $taskListener = null,
    ) {
        $this->clock = new FrozenClock('2026-10-31 09:00:00');
        $this->workflows = new DatabaseWorkflowRepository($db, $this->clock, cipher: $cipher);
        $this->approvals = new DatabaseApprovalRepository($db, $this->clock, cipher: $cipher);
        $this->audit = new DatabaseDataSourceStore($db, $this->clock, cipher: $cipher);
        $approvers = new FakeApprovers(['lea' => ['leitung'], 'leo' => ['leitung'], 'fin' => ['finanzen'], 'ida' => ['it'], 'ivo' => ['it'], 'eva' => ['empfang']]);
        $this->tasks = new DatabaseTaskRepository($db, $this->clock, cipher: $cipher);
        $actions = new ActionRegistry();
        $actions->register('send_email', new readonly class ($duringAction) implements ActionInterface {
            /** @param (\Closure(WorkflowInstance): void)|null $during */
            public function __construct(private ?\Closure $during)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                if ($this->during !== null) {
                    ($this->during)($instance);
                }

                return ActionResult::of();
            }
        });
        $actions->register('start_workflow', new SubWorkflowAction(function (): WorkflowEngine {
            return $this->engine();
        }, new PlaceholderRenderer($this->clock)));
        $this->engine = new WorkflowEngine(
            $this->workflows,
            $actions,
            new SymfonyExpressionEvaluator($this->clock),
            $this->clock,
            approvals: $withApprovals ? new ApprovalGate($this->approvals, $approvers, $this->audit, $listener) : null,
            tasks: $withTasks ? new TaskGate($this->tasks, $approvers, $this->audit, $taskListener) : null,
        );
    }

    private function engine(): WorkflowEngine
    {
        return $this->engine;
    }
}
