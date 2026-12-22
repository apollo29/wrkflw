<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Rest\Actor;

final class BossApprovers implements ApproverResolverInterface
{
    public function rolesOf(Actor $actor): array
    {
        return $actor->id === 'chef' ? ['leitung'] : [];
    }

    public function isSamePerson(string $actorId, string $otherActorId): bool
    {
        return false;
    }
}
