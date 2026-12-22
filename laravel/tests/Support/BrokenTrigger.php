<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Contracts\TriggerSourceInterface;

final class BrokenTrigger implements TriggerSourceInterface
{
    public function triggers(\DateTimeImmutable $now): array
    {
        throw new \RuntimeException('Quelle nicht erreichbar');
    }
}
