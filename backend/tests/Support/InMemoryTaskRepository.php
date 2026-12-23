<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Task\OpenTask;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;

/** Aufgaben im Arbeitsspeicher; dieselben Regeln wie `DatabaseTaskRepository`. */
final class InMemoryTaskRepository implements TaskRepositoryInterface
{
    /** @var array<int, Task> */
    private array $tasks = [];

    public function __construct(private readonly InMemoryWorkflowRepository $workflows)
    {
    }

    public function exclusively(string $instanceId, \Closure $work): mixed
    {
        return $work();
    }

    public function open(array $tasks): array
    {
        return array_map(function (Task $task): Task {
            $id = count($this->tasks) + 1;

            return $this->tasks[$id] = $task->withId($id);
        }, $tasks);
    }

    public function complete(Task $done): bool
    {
        if (($this->tasks[$done->id] ?? null)?->isOpen() !== true) {
            return false;
        }
        $this->tasks[$done->id] = $done;

        return true;
    }

    public function skipOpen(string $instanceId): void
    {
        foreach ($this->tasksOf($instanceId) as $task) {
            if ($task->isOpen()) {
                $this->tasks[$task->id] = $task->skipped();
            }
        }
    }

    public function findTask(int $id): ?Task
    {
        return $this->tasks[$id] ?? null;
    }

    public function tasksOf(string $instanceId): array
    {
        return array_values(array_filter($this->tasks, static fn (Task $t): bool => $t->instanceId === $instanceId));
    }

    public function openFor(array $roles, int $limit = 50, int $offset = 0): array
    {
        $open = $this->openOf($roles);
        usort($open, static fn (Task $a, Task $b): int => [$a->dueAt === null, $a->dueAt, $a->id] <=> [$b->dueAt === null, $b->dueAt, $b->id]);

        return array_map(function (Task $t): OpenTask {
            $instance = $this->workflows->findInstance($t->instanceId) ?? throw new \LogicException('Durchlauf fehlt.');

            return new OpenTask(
                $t,
                TaskProgress::of($this->tasksOf($t->instanceId)) ?? throw new \LogicException('Stand fehlt.'),
                $instance->definitionId,
                $instance->definitionVersion,
                $this->workflows->findDefinition($instance->definitionId, $instance->definitionVersion)->name,
                $instance->subjectType,
                $instance->subjectId,
            );
        }, array_slice($open, $offset, $limit));
    }

    public function countOpenFor(array $roles): int
    {
        return count($this->openOf($roles));
    }

    public function progressOf(array $instanceIds): array
    {
        $out = [];
        foreach ($instanceIds as $id) {
            $progress = TaskProgress::of($this->tasksOf($id));
            if ($progress !== null) {
                $out[$id] = $progress;
            }
        }

        return $out;
    }

    /**
     * @param list<string> $roles
     *
     * @return list<Task>
     */
    private function openOf(array $roles): array
    {
        return array_values(array_filter($this->tasks, static fn (Task $t): bool => $t->isOpen() && in_array($t->role, $roles, true)));
    }
}
