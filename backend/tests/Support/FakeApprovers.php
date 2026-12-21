<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Rest\Actor;

/** Rollen je Person und gleiche Personen mit mehreren IDs, im Test frei setzbar. */
final class FakeApprovers implements ApproverResolverInterface
{
    /**
     * @param array<string, list<string>> $roles   Actor-ID => Rollen
     * @param list<array{string, string}> $aliases Paare von IDs derselben Person
     */
    public function __construct(public array $roles = [], public array $aliases = [])
    {
    }

    public function rolesOf(Actor $actor): array
    {
        return $this->roles[$actor->id] ?? [];
    }

    public function isSamePerson(string $actorId, string $otherActorId): bool
    {
        return in_array([$actorId, $otherActorId], $this->aliases, true) || in_array([$otherActorId, $actorId], $this->aliases, true);
    }
}
