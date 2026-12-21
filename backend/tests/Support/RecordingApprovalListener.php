<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Instance\WorkflowInstance;

final class RecordingApprovalListener implements ApprovalListenerInterface
{
    /** @var list<string> */
    public array $calls = [];

    public bool $broken = false;

    /** @var (\Closure(string): void)|null */
    public ?\Closure $onCall = null;

    public function requested(Approval $approval, WorkflowInstance $instance): void
    {
        $this->note("requested {$approval->step}");
    }

    public function decided(Approval $approval, WorkflowInstance $instance): void
    {
        $this->note("{$approval->state->value} {$approval->step}");
    }

    private function note(string $call): void
    {
        $this->calls[] = $call;
        if ($this->onCall !== null) {
            ($this->onCall)($call);
        }
        if ($this->broken) {
            throw new \RuntimeException('Mailserver nicht erreichbar: geheim');
        }
    }
}
