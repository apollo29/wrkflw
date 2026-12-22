<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Storage\WorkflowStorage;

/** Hängt an der Ablage, wie ein Listener, der Vorlagen liest. */
final class StorageListener implements ApprovalListenerInterface
{
    /** @var list<string> */
    public static array $prefixes = [];

    public function __construct(private readonly WorkflowStorage $storage)
    {
    }

    public function requested(Approval $approval, WorkflowInstance $instance): void
    {
        self::$prefixes[] = $this->storage->names->prefix;
    }

    public function decided(Approval $approval, WorkflowInstance $instance): void
    {
    }
}
