<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalDenial;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Approval\OpenApproval;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;

/**
 * «Meine Freigaben» auflisten, ansehen und entscheiden (ADR 18). Sichtbar ist, was zu den
 * Rollen der anfragenden Person gehört; wer entscheiden darf, prüft die Engine. Das
 * Admin-Recht erlaubt nur das Ansehen.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class ApprovalHandler
{
    public const int MAX_LIMIT = 200;

    /** Grund neben denen von {@see ApprovalDenial}: schon entschieden oder nicht mehr offen. */
    public const string NOT_OPEN = 'not_open';

    public function __construct(
        private ApiServices $s,
        private ApprovalGate $gate,
    ) {
    }

    public function list(ApiRequest $request): ApiResult
    {
        $roles = $this->gate->approvers->rolesOf($request->access()->actor);
        $open = $this->gate->repository->openFor(
            $roles,
            $request->queryInt('limit', 50, 1, self::MAX_LIMIT),
            $request->queryInt('offset', 0, 0, PHP_INT_MAX),
        );
        $now = $this->s->engine->now();

        return ApiResult::ok([
            'approvals' => array_map(static fn (OpenApproval $o): array => self::item(
                $o->approval,
                $o->definitionId,
                $o->definitionName,
                $o->subjectType,
                $o->subjectId,
                $now,
            ), $open),
            'total' => $this->gate->repository->countOpenFor($roles),
        ]);
    }

    public function show(ApiRequest $request): ApiResult
    {
        $approval = $this->gate->repository->findApproval($request->intArg('id'))
            ?? throw NotFoundException::approval($request->intArg('id'));
        $access = $request->access();
        if (!$access->admin && !$this->gate->hasRole($approval, $access->actor)) {
            throw NotFoundException::approval($approval->id);
        }
        $instance = $this->s->workflows->findInstance($approval->instanceId) ?? throw NotFoundException::instance($approval->instanceId);
        $definition = $this->s->workflows->findDefinition($instance->definitionId, $instance->definitionVersion);

        $open = $approval->isOpen() && $instance->status === InstanceStatus::WaitingEvent && $instance->currentStep === $approval->step;
        $blocked = $open ? $this->gate->denial($approval, $instance, $access->actor)?->value : self::NOT_OPEN;
        $earlier = array_filter(
            $this->gate->repository->approvalsOf($instance->id),
            static fn (Approval $a): bool => $a->id < $approval->id && $a->actor !== null,
        );

        return ApiResult::ok(self::item(
            $approval,
            $instance->definitionId,
            $definition->name,
            $instance->subjectType,
            $instance->subjectId,
            $this->s->engine->now(),
        ) + self::decision($approval) + [
            'instanceStatus' => $instance->status->value,
            'canDecide' => $blocked === null,
            'blockedReason' => $blocked,
            'rejectContinues' => $definition->hasStep($approval->step) && $definition->step($approval->step)->continuesAfterRejection(),
            'fields' => SubmittedFields::of($definition, $instance, $this->s->workflows->findHistory($instance->id)),
            'previous' => array_values(array_map(static fn (Approval $a): array => [
                'id' => $a->id,
                'step' => $a->step,
                'title' => $a->title,
                'role' => $a->role,
                'level' => $a->level,
            ] + self::decision($a), $earlier)),
        ]);
    }

    public function approve(ApiRequest $request): ApiResult
    {
        return $this->decide($request, $this->s->engine->approve(...));
    }

    public function reject(ApiRequest $request): ApiResult
    {
        return $this->decide($request, $this->s->engine->reject(...));
    }

    /**
     * Wer eine Freigabe nicht sehen darf, bekommt dieselbe Antwort wie bei einer unbekannten
     * ID: die IDs sind fortlaufend und verrieten sonst, welche es gibt.
     *
     * @param \Closure(int, Actor, ?string): WorkflowInstance $decide
     */
    private function decide(ApiRequest $request, \Closure $decide): ApiResult
    {
        $id = $request->intArg('id');
        try {
            return self::brief($decide($id, $request->access()->actor, $request->string('comment')));
        } catch (ApprovalDeniedException $e) {
            throw $e->reason === ApprovalDenial::Role && !$request->access()->admin ? NotFoundException::approval($id) : $e;
        }
    }

    /**
     * Dieselben Antworten wie beim Entscheiden, ohne zu entscheiden: 404, wer die Freigabe nicht
     * sehen darf, 403 ohne Rolle oder beim Vier-Augen-Prinzip.
     */
    public function assertMayDecide(ApiRequest $request): void
    {
        $id = $request->intArg('id');
        $access = $request->access();
        $approval = $this->gate->repository->findApproval($id) ?? throw NotFoundException::approval($id);
        if (!$access->admin && !$this->gate->hasRole($approval, $access->actor)) {
            throw NotFoundException::approval($id);
        }
        $instance = $this->s->workflows->findInstance($approval->instanceId) ?? throw NotFoundException::instance($approval->instanceId);
        $denial = $this->gate->denial($approval, $instance, $access->actor);
        if ($denial !== null) {
            throw new ApprovalDeniedException($denial);
        }
    }

    private static function brief(WorkflowInstance $instance): ApiResult
    {
        return ApiResult::ok(['id' => $instance->id, 'status' => $instance->status->value, 'currentStep' => $instance->currentStep]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function item(
        Approval $a,
        string $definitionId,
        string $definitionName,
        ?string $subjectType,
        ?string $subjectId,
        \DateTimeImmutable $now,
    ): array {
        return [
            'id' => $a->id,
            'instanceId' => $a->instanceId,
            'definitionId' => $definitionId,
            'definitionName' => $definitionName,
            'step' => $a->step,
            'title' => $a->title,
            'role' => $a->role,
            'level' => $a->level,
            'subjectType' => $subjectType,
            'subjectId' => $subjectId,
            'requestedAt' => ApiResult::time($a->requestedAt),
            'dueAt' => ApiResult::time($a->dueAt),
            'overdue' => $a->isOverdue($now),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private static function decision(Approval $a): array
    {
        return [
            'state' => $a->state->value,
            'decidedAt' => ApiResult::time($a->decidedAt),
            'decidedBy' => $a->actor === null ? null : ['id' => $a->actor->id, 'name' => $a->actor->name],
            'comment' => $a->comment,
        ];
    }
}
