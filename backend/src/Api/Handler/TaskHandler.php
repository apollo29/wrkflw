<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\TaskDeniedException;
use WorkflowEngine\Task\OpenTask;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskGate;
use WorkflowEngine\Task\TaskProgress;

/**
 * «Meine Aufgaben» auflisten und erledigen (ADR 26). Wer erledigt hat und den Kommentar dazu zeigt die API
 * nur Admins; die Host-App bekommt beides über {@see \WorkflowEngine\Contracts\TaskRepositoryInterface}.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class TaskHandler
{
    public const int MAX_LIMIT = 200;

    public function __construct(
        private ApiServices $s,
        private TaskGate $gate,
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
            'tasks' => array_map(static fn (OpenTask $o): array => self::item($o->task, $now) + [
                'definitionId' => $o->definitionId,
                'definitionName' => $o->definitionName,
                'subjectType' => $o->subjectType,
                'subjectId' => $o->subjectId,
                'done' => $o->progress->done,
                'total' => $o->progress->total,
            ], $open),
            'total' => $this->gate->repository->countOpenFor($roles),
        ]);
    }

    /** Für Admins, Personen, die hier etwas erledigen dürfen, und die Einreichenden; sonst wie unbekannt. */
    public function ofInstance(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');
        $access = $request->access();
        $instance = $this->s->workflows->findInstance($id) ?? throw NotFoundException::instance($id);
        $tasks = $this->gate->repository->tasksOf($id);
        $mayComplete = array_map(fn (Task $t): bool => $this->gate->mayComplete($t, $access->actor), $tasks);
        if (!$access->admin && !in_array(true, $mayComplete, true) && !in_array($access->actor->id, $instance->submitters(), true)) {
            throw NotFoundException::instance($id);
        }
        $now = $this->s->engine->now();
        $progress = TaskProgress::of($tasks);

        return ApiResult::ok([
            'instanceId' => $id,
            'tasks' => array_map(static fn (Task $t, bool $may): array => self::item($t, $now) + [
                'round' => $t->round,
                'state' => $t->state->value,
                'canComplete' => $may && $t->isOpen(),
                'doneAt' => ApiResult::time($t->doneAt),
            ] + ($access->admin ? [
                'doneBy' => $t->actor === null ? null : ['id' => $t->actor->id, 'name' => $t->actor->name],
                'comment' => $t->comment,
            ] : []), $tasks, $mayComplete),
            'done' => $progress->done ?? 0,
            'total' => $progress->total ?? 0,
        ]);
    }

    /**
     * Wer eine Aufgabe nicht sehen darf, bekommt dieselbe Antwort wie bei einer unbekannten ID: die IDs sind
     * fortlaufend und verrieten sonst, welche es gibt.
     */
    public function complete(ApiRequest $request): ApiResult
    {
        $id = $request->intArg('id');
        try {
            $instance = $this->s->engine->completeTask($id, $request->access()->actor, $request->string('comment'));
        } catch (TaskDeniedException $e) {
            throw $request->access()->admin ? $e : NotFoundException::task($id);
        }

        return ApiResult::ok(['id' => $instance->id, 'status' => $instance->status->value, 'currentStep' => $instance->currentStep]);
    }

    /** Dieselben Antworten wie beim Erledigen, ohne zu erledigen. */
    public function assertMayComplete(ApiRequest $request): void
    {
        $id = $request->intArg('id');
        $access = $request->access();
        $task = $this->gate->repository->findTask($id) ?? throw NotFoundException::task($id);
        if (!$this->gate->mayComplete($task, $access->actor)) {
            throw $access->admin ? new TaskDeniedException() : NotFoundException::task($id);
        }
    }

    /**
     * @return array<string, mixed>
     */
    private static function item(Task $t, \DateTimeImmutable $now): array
    {
        return [
            'id' => $t->id,
            'instanceId' => $t->instanceId,
            'step' => $t->step,
            'key' => $t->key,
            'title' => $t->title,
            'role' => $t->role,
            'openedAt' => ApiResult::time($t->openedAt),
            'dueAt' => ApiResult::time($t->dueAt),
            'overdue' => $t->isOverdue($now),
        ];
    }
}
