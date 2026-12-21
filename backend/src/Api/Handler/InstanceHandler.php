<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\RequestValidationException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;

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

        return ApiResult::ok([
            'instances' => array_map(self::summary(...), $this->s->instances->listInstances($filter)),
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
            // Ohne engine-interne Schlüssel (ADR 6).
            'context' => (object) ContextKeys::stripInternal($instance->context),
            'lastError' => $instance->lastError,
        ]);
    }

    public function currentStep(ApiRequest $request): ApiResult
    {
        $instance = $this->find($request);
        $definition = $this->s->workflows->findDefinition($instance->definitionId, $instance->definitionVersion);
        $step = $definition->step($instance->currentStep);

        $events = [];
        foreach ($step->transitions as $transition) {
            if ($transition->event !== null && !isset($events[$transition->event])) {
                $events[$transition->event] = ['event' => $transition->event, 'label' => $transition->label ?? $transition->event];
            }
        }

        $context = ContextKeys::stripInternal($instance->context);
        $approval = null;
        if ($step->isApproval()) {
            // Hier schaut eine andere Person zu als am Formular (ADR 18).
            $context = array_diff_key($context, SubmittedFields::sensitive($definition));
            $approval = $this->openApproval($instance);
        }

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
            'context' => (object) $context,
        ] + ($approval === null ? [] : ['approval' => $approval]));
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
        return ApiResult::ok(self::brief($this->s->engine->goBack($request->arg('id'))));
    }

    public function cancel(ApiRequest $request): ApiResult
    {
        return ApiResult::ok(self::brief($this->s->engine->cancel($request->arg('id'))));
    }

    public function history(ApiRequest $request): ApiResult
    {
        $instance = $this->find($request);

        $decisions = [];
        foreach ($this->s->engine->approvals()?->repository->approvalsOf($instance->id) ?? [] as $approval) {
            $decisions[$approval->id] = ['actorName' => $approval->actor?->name, 'comment' => $approval->comment];
        }

        return ApiResult::ok([
            'instanceId' => $instance->id,
            'history' => array_map(static fn (HistoryEntry $e): array => [
                'kind' => $e->kind->value,
                'step' => $e->step,
                // Name und Kommentar stehen an der Freigabe, nicht im Verlauf (F-91).
                'detail' => (object) ($e->detail + (
                    in_array($e->kind, [HistoryKind::Approved, HistoryKind::Rejected], true) && is_int($e->detail['approvalId'] ?? null)
                        ? $decisions[$e->detail['approvalId']] ?? []
                        : []
                )),
                'at' => ApiResult::time($e->at),
            ], $this->s->workflows->findHistory($instance->id)),
        ]);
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
        ];
    }
}
