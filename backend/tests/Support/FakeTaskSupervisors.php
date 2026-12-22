<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\TaskSupervisorInterface;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\Task;

final class FakeTaskSupervisors implements TaskSupervisorInterface
{
    /** @var list<string> Actor-IDs, die ohne Rolle erledigen dürfen */
    public array $ids = [];

    public function mayComplete(Task $task, Actor $actor): bool
    {
        return in_array($actor->id, $this->ids, true);
    }
}
