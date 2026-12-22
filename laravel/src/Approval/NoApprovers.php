<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Approval;

use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Rest\Actor;

/** Vorgabe ohne `wrkflw.approvers`: Niemand hat eine Rolle, niemand kann freigeben. */
final readonly class NoApprovers implements ApproverResolverInterface
{
    public function rolesOf(Actor $actor): array
    {
        return [];
    }

    public function isSamePerson(string $actorId, string $otherActorId): bool
    {
        return false;
    }
}
