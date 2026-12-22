<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;

final class RecordingTaskListener implements TaskListenerInterface
{
    /** @var list<string> */
    public array $calls = [];

    public bool $broken = false;

    public function opened(array $tasks, WorkflowInstance $instance): void
    {
        $this->note('opened ' . implode(',', array_map(static fn (Task $t): string => $t->key, $tasks)));
    }

    public function completed(Task $task, TaskProgress $progress, WorkflowInstance $instance): void
    {
        $this->note("completed {$task->key} {$progress->done}/{$progress->total} {$instance->currentStep}");
    }

    private function note(string $call): void
    {
        $this->calls[] = $call;
        if ($this->broken) {
            throw new \RuntimeException('Mailserver nicht erreichbar: geheim');
        }
    }
}
