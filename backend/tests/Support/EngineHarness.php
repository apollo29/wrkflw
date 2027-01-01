<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Action\CheckDataAction;
use WorkflowEngine\Action\OtpRequestAction;
use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Action\SendEmailAction;
use WorkflowEngine\Action\SubWorkflowAction;
use WorkflowEngine\Action\WriteDataAction;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\KnownActionRule;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\EngineOptions;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Model\DataModelStepRule;
use WorkflowEngine\Persistence\InMemoryPersistence;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Task\TaskGate;

/**
 * Baut eine Engine mit In-Memory-Fakes und eingefrorener Uhr zusammen.
 */
final class EngineHarness
{
    public readonly FrozenClock $clock;

    public readonly InMemoryWorkflowRepository $repo;

    public readonly ArrayMailer $mailer;

    public readonly InMemoryTemplateRepository $templates;

    public readonly ActionRegistry $actions;

    public readonly SymfonyExpressionEvaluator $expressions;

    public readonly WorkflowEngine $engine;

    public readonly ArrayDataModelSource $models;

    public readonly InMemoryPersistence $storage;

    public readonly DataGateway $data;

    public readonly DefinitionValidator $validator;

    public readonly InMemoryOtpThrottle $otpThrottle;

    public readonly InMemoryApprovalRepository $approvals;

    public readonly FakeApprovers $approvers;

    public readonly ArrayAuditLog $audit;

    public readonly RecordingApprovalListener $approvalListener;

    public readonly InMemoryTaskRepository $tasks;

    public readonly RecordingTaskListener $taskListener;

    public readonly FakeTaskSupervisors $supervisors;

    /** Absender der laufenden Anfrage für `otp_request`; im Test frei setzbar. */
    public readonly FixedRequestOrigin $origin;

    public function __construct(EngineOptions $options = new EngineOptions(), bool $withApprovals = true, bool $withTasks = true, ?FrozenClock $clock = null)
    {
        $this->clock = $clock ?? new FrozenClock();
        $this->repo = new InMemoryWorkflowRepository($this->clock);
        $this->mailer = new ArrayMailer();
        $this->templates = new InMemoryTemplateRepository();
        $this->expressions = new SymfonyExpressionEvaluator($this->clock);
        $this->actions = new ActionRegistry();

        $renderer = new PlaceholderRenderer($this->clock);
        $this->approvals = new InMemoryApprovalRepository($this->repo);
        $this->approvers = new FakeApprovers(['lea' => ['leitung'], 'fin' => ['finanzen'], 'leo' => ['leitung', 'finanzen'], 'nina' => ['leitung', 'finanzen'], 'ida' => ['it'], 'ivo' => ['it'], 'eva' => ['empfang']]);
        $this->audit = new ArrayAuditLog();
        $this->approvalListener = new RecordingApprovalListener();
        $this->tasks = new InMemoryTaskRepository($this->repo);
        $this->taskListener = new RecordingTaskListener();
        $this->supervisors = new FakeTaskSupervisors();
        $this->engine = new WorkflowEngine(
            $this->repo,
            $this->actions,
            $this->expressions,
            $this->clock,
            $options,
            $withApprovals ? new ApprovalGate($this->approvals, $this->approvers, $this->audit, $this->approvalListener) : null,
            $withTasks ? new TaskGate($this->tasks, $this->approvers, $this->audit, $this->taskListener, $this->supervisors) : null,
        );

        $this->actions->register('send_email', new SendEmailAction($this->mailer, $this->templates, $renderer));
        $this->actions->register('start_workflow', new SubWorkflowAction(fn (): WorkflowEngine => $this->engine, $renderer));

        $this->models = new ArrayDataModelSource();
        $this->storage = new InMemoryPersistence();
        $registry = new DataModelRegistry([$this->models]);
        $this->data = new DataGateway($registry, new PersistenceRegistry(['db' => $this->storage]));
        $this->actions->register('check_data', new CheckDataAction($this->data, $renderer));
        $this->actions->register('write_data', new WriteDataAction($this->data, $renderer, $this->expressions));
        $this->otpThrottle = new InMemoryOtpThrottle();
        $this->origin = new FixedRequestOrigin();
        $this->actions->register('otp_request', new OtpRequestAction($this->data, $this->mailer, $this->templates, $renderer, $this->clock, $this->otpThrottle, $this->origin));
        $this->actions->register('otp_verify', new OtpVerifyAction($this->data, $this->clock));

        $this->validator = new DefinitionValidator($this->expressions, [
            new KnownActionRule($this->actions),
            new DataModelStepRule($registry),
        ]);
    }

    public function addModel(DataModel $model): void
    {
        $this->models->add($model);
    }

    /**
     * Legt eine Definition an. Standardmässig wird sie geprüft, damit Tippfehler im
     * Test auffallen; Tests für fehlerhafte Abläufe schalten das ab.
     *
     * @param array<string, mixed> $definition
     */
    public function define(array $definition, int $version = 1, bool $validate = true): WorkflowDefinition
    {
        $def = DefinitionParser::fromArray($definition, $version);
        if ($validate) {
            $this->validator->validate($def);
        }
        $this->repo->addDefinition($def);

        return $def;
    }

    public function defineJson(string $json, int $version = 1): WorkflowDefinition
    {
        $def = DefinitionParser::fromJson($json, $version);
        $this->validator->validate($def);
        $this->repo->addDefinition($def);

        return $def;
    }

    public function reload(string $instanceId): WorkflowInstance
    {
        return $this->repo->findInstance($instanceId) ?? throw new \LogicException("Instanz {$instanceId} fehlt.");
    }
}
