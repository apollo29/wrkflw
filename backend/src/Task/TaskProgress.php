<?php

declare(strict_types=1);

namespace WorkflowEngine\Task;

/** Der Stand eines Aufgaben-Schritts, etwa «3 von 5». Es zählt nur die neueste Runde des Durchlaufs. */
final readonly class TaskProgress
{
    public function __construct(
        public string $step,
        public int $round,
        public int $done,
        public int $total,
    ) {
    }

    /**
     * @param iterable<Task> $tasks Aufgaben eines Durchlaufs, auch aus früheren Runden
     */
    public static function of(iterable $tasks): ?self
    {
        $progress = null;
        foreach ($tasks as $task) {
            $progress = self::plus($progress, $task->step, $task->round, $task->state);
        }

        return $progress;
    }

    /** Zählt eine Aufgabe dazu; eine neuere Runde beginnt von vorn, eine ältere zählt nicht. */
    public static function plus(?self $progress, string $step, int $round, TaskState $state): self
    {
        $done = $state === TaskState::Done ? 1 : 0;

        return match (true) {
            $progress === null, $round > $progress->round => new self($step, $round, $done, 1),
            $round < $progress->round => $progress,
            default => new self($progress->step, $round, $progress->done + $done, $progress->total + 1),
        };
    }

    public function isComplete(): bool
    {
        return $this->done === $this->total;
    }
}
