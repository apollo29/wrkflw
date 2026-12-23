<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\RequestValidationException;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Task\TaskProgress;

/**
 * Durchläufe starten, anzeigen, weiterführen, abbrechen und auflisten.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class InstanceHandler
{
    public const int MAX_LIMIT = 200;

    public function __construct(private ApiServices $s)
    {
    }

    public function start(ApiRequest $request): ApiResult
    {
        $instance = $this->s->engine->start(
            $request->arg('def'),
            // Interne Schlüssel (`__…`) setzt nur die Engine (ADR 6, ADR 18).
            ContextKeys::stripInternal($request->object('context')),
            $request->string('subjectType'),
            $request->string('subjectId'),
            $request->access()->actor,
        );

        return ApiResult::created(self::brief($instance));
    }

    public function list(ApiRequest $request): ApiResult
    {
        $status = $request->query('status');
        $statusEnum = $status === null ? null : (InstanceStatus::tryFrom($status)
            ?? throw RequestValidationException::field('status', "Unbekannter Status '{$status}'."));
        $definition = $request->query('definition');
        $filter = new InstanceFilter(
            status: $statusEnum,
            definitionId: $definition,
            subjectType: $request->query('subjectType'),
            subjectId: $request->query('subjectId'),
            limit: $request->queryInt('limit', 50, 1, self::MAX_LIMIT),
            offset: $request->queryInt('offset', 0, 0, PHP_INT_MAX),
        );

        $instances = $this->s->instances->listInstances($filter);
        $waiting = array_filter($instances, static fn (InstanceSummary $i): bool => $i->status === InstanceStatus::WaitingEvent);
        $progress = $this->s->engine->tasks()?->repository->progressOf(array_values(array_map(static fn (InstanceSummary $i): string => $i->id, $waiting))) ?? [];

        return ApiResult::ok([
            'instances' => array_map(static fn (InstanceSummary $i): array => self::summary($i)
                + self::progress($progress[$i->id] ?? null, $i->status, $i->currentStep), $instances),
            'counts' => $this->s->instances->countByStatus($definition),
        ]);
    }

    public function show(ApiRequest $request): ApiResult
    {
        $instance = $this->find($request);

        return ApiResult::ok(self::brief($instance) + [
            'definitionId' => $instance->definitionId,
            'definitionVersion' => $instance->definitionVersion,
            'subjectType' => $instance->subjectType,
            'subjectId' => $instance->subjectId,
            'wakeAt' => ApiResult::time($instance->wakeAt),
            // Ohne engine-interne Schlüssel (ADR 6) und heikle Felder (ADR 18).
            'context' => (object) $instance->visibleContext(),
            'lastError' => $instance->lastError,
        ]);
    }

    public function currentStep(ApiRequest $request): ApiResult
    {
        $instance = $this->find($request);
        $definition = $this->s->workflows->findDefinition($instance->definitionId, $instance->definitionVersion);
        $step = $definition->step($instance->currentStep);

        $events = [];
        foreach ($step->isApproval() ? [] : $step->transitions as $transition) { // entschieden wird über die Freigabe
            if ($transition->event !== null && !isset($events[$transition->event])) {
                $events[$transition->event] = ['event' => $transition->event, 'label' => $transition->label ?? $transition->event];
            }
        }

        // Heikle Werte nur zurück ins offene Formular, das sie abfragt (ADR 18).
        $form = $step->isInteractive() && $instance->status === InstanceStatus::WaitingEvent;
        $approval = $step->isApproval() ? $this->openApproval($instance) : null;

        return ApiResult::ok([
            'instanceId' => $instance->id,
            'status' => $instance->status->value,
            'step' => $step->name,
            'type' => $step->type->value,
            'interactive' => $step->isInteractive(),
            'finished' => $instance->isFinished(),
            'ui' => (object) $step->ui,
            'events' => array_values($events),
            // Nur anbieten, was die Engine danach nicht mit 409 abweist.
            'canGoBack' => $this->s->engine->canGoBack($instance),
            'context' => (object) $instance->visibleContext($form ? $step->inputFieldNames() : []),
        ] + ($approval === null ? [] : ['approval' => $approval])
            + ($step->isTasks() ? self::progress($this->progressOf($instance), $instance->status, $step->name) : []));
    }

    public function postEvent(ApiRequest $request): ApiResult
    {
        $instance = $this->s->engine->handleEvent(
            $request->arg('id'),
            $request->required('event'),
            $request->object('payload'),
            $request->idempotencyKey,
            $request->access()->actor,
        );

        return ApiResult::ok(self::brief($instance));
    }

    public function back(ApiRequest $request): ApiResult
    {
        return ApiResult::ok(self::brief($this->s->engine->goBack($request->arg('id'), $request->idempotencyKey)));
    }

    public function cancel(ApiRequest $request): ApiResult
    {
        return ApiResult::ok(self::brief($this->s->engine->cancel($request->arg('id'))));
    }

    public function resume(ApiRequest $request): ApiResult
    {
        return ApiResult::ok(self::brief($this->s->engine->resume($request->arg('id'), $request->access()->actor)));
    }

    public function history(ApiRequest $request): ApiResult
    {
        $instance = $this->find($request);

        $decisions = $this->visibleDecisions($instance, $request->access());
        $tasks = [];
        foreach ($request->access()->admin ? $this->s->engine->tasks()?->repository->tasksOf($instance->id) ?? [] : [] as $task) {
            $tasks[$task->id] = ['actorName' => $task->actor?->name, 'comment' => $task->comment];
        }

        return ApiResult::ok([
            'instanceId' => $instance->id,
            'history' => array_map(static fn (HistoryEntry $e): array => [
                'kind' => $e->kind->value,
                'step' => $e->step,
                'detail' => (object) match ($e->kind) {
                    HistoryKind::Approved, HistoryKind::Rejected => self::decisionDetail($e->detail, $decisions[self::idOf($e->detail, 'approvalId')] ?? null),
                    HistoryKind::TaskDone => self::decisionDetail($e->detail, $tasks[self::idOf($e->detail, 'taskId')] ?? null),
                    default => $e->detail,
                },
                'at' => ApiResult::time($e->at),
            ], $this->s->workflows->findHistory($instance->id)),
        ]);
    }

    /**
     * Wer entschieden hat und warum, für dieselben Personen wie `GET /approvals/{id}`: Admin
     * und wer die Rolle dieser oder einer späteren Stufe hat. Dazu, wer eingereicht hat.
     *
     * @return array<int, array{actorName: ?string, comment: ?string}> nach ID der Freigabe
     */
    private function visibleDecisions(WorkflowInstance $instance, Access $access): array
    {
        $gate = $this->s->engine->approvals();
        if ($gate === null) {
            return [];
        }
        $approvals = $gate->repository->approvalsOf($instance->id);
        $all = $access->admin || $gate->hasSubmitted($instance, $access->actor);
        $own = $all ? [] : array_filter($approvals, static fn (Approval $a): bool => $gate->hasRole($a, $access->actor));
        $last = max([0, ...array_map(static fn (Approval $a): int => $a->id, array_values($own))]);

        $out = [];
        foreach ($approvals as $approval) {
            if ($all || $approval->id <= $last) {
                $out[$approval->id] = ['actorName' => $approval->actor?->name, 'comment' => $approval->comment];
            }
        }

        return $out;
    }

    /**
     * Name und Kommentar stehen an der Freigabe oder Aufgabe, nicht im Verlauf (F-91). Wer sie nicht
     * sehen darf, sieht auch die ID der Person nicht.
     *
     * @param array<string, mixed>                             $detail
     * @param array{actorName: ?string, comment: ?string}|null $decision
     *
     * @return array<string, mixed>
     */
    private static function decisionDetail(array $detail, ?array $decision): array
    {
        return $decision === null ? array_diff_key($detail, ['actorId' => true]) : $detail + $decision;
    }

    /**
     * @return array<string, mixed>|null
     */
    private function openApproval(WorkflowInstance $instance): ?array
    {
        foreach ($this->s->engine->approvals()?->repository->approvalsOf($instance->id) ?? [] as $approval) {
            if ($approval->isOpen()) {
                return [
                    'id' => $approval->id,
                    'role' => $approval->role,
                    'level' => $approval->level,
                    'dueAt' => ApiResult::time($approval->dueAt),
                ];
            }
        }

        return null;
    }

    /**
     * @param array<string, mixed> $detail
     */
    private static function idOf(array $detail, string $key): int
    {
        return is_int($detail[$key] ?? null) ? $detail[$key] : 0;
    }

    private function progressOf(WorkflowInstance $instance): ?TaskProgress
    {
        return $this->s->engine->tasks()?->repository->progressOf([$instance->id])[$instance->id] ?? null;
    }

    /**
     * Nur solange der Durchlauf an diesem Schritt auf Aufgaben wartet.
     *
     * @return array{tasks?: array{done: int, total: int}}
     */
    private static function progress(?TaskProgress $progress, InstanceStatus $status, string $step): array
    {
        return $progress !== null && $status === InstanceStatus::WaitingEvent && $progress->step === $step && !$progress->isComplete()
            ? ['tasks' => ['done' => $progress->done, 'total' => $progress->total]]
            : [];
    }

    private function find(ApiRequest $request): WorkflowInstance
    {
        $id = $request->arg('id');

        return $this->s->workflows->findInstance($id) ?? throw NotFoundException::instance($id);
    }

    /**
     * @return array{id: string, status: string, currentStep: string}
     */
    private static function brief(WorkflowInstance $instance): array
    {
        return ['id' => $instance->id, 'status' => $instance->status->value, 'currentStep' => $instance->currentStep];
    }

    /**
     * @return array<string, mixed>
     */
    private static function summary(InstanceSummary $i): array
    {
        return [
            'id' => $i->id,
            'definitionId' => $i->definitionId,
            'definitionVersion' => $i->definitionVersion,
            'definitionName' => $i->definitionName,
            'currentStep' => $i->currentStep,
            'status' => $i->status->value,
            'subjectType' => $i->subjectType,
            'subjectId' => $i->subjectId,
            'wakeAt' => ApiResult::time($i->wakeAt),
            'lastError' => $i->lastError,
            'createdAt' => ApiResult::time($i->createdAt),
            'updatedAt' => ApiResult::time($i->updatedAt),
            'resumable' => $i->resumable,
            'blockedSince' => ApiResult::time($i->blockedSince),
        ];
    }
}
