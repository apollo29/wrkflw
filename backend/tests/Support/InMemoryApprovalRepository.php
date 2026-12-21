<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Approval\OpenApproval;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;

/** Freigaben im Arbeitsspeicher; dieselben Regeln wie `DatabaseApprovalRepository`. */
final class InMemoryApprovalRepository implements ApprovalRepositoryInterface
{
    /** @var array<int, Approval> */
    private array $approvals = [];

    public function __construct(private readonly InMemoryWorkflowRepository $workflows)
    {
    }

    public function exclusively(string $instanceId, \Closure $work): mixed
    {
        return $work();
    }

    public function request(Approval $approval): Approval
    {
        $id = count($this->approvals) + 1;

        return $this->approvals[$id] = $approval->withId($id);
    }

    public function decide(Approval $decided): bool
    {
        if (($this->approvals[$decided->id] ?? null)?->state !== ApprovalState::Open) {
            return false;
        }
        $this->approvals[$decided->id] = $decided;

        return true;
    }

    public function skipOpen(string $instanceId): void
    {
        foreach ($this->approvals as $id => $approval) {
            if ($approval->instanceId === $instanceId && $approval->isOpen()) {
                $this->approvals[$id] = $approval->skipped();
            }
        }
    }

    public function findApproval(int $id): ?Approval
    {
        return $this->approvals[$id] ?? null;
    }

    public function approvalsOf(string $instanceId): array
    {
        return array_values(array_filter($this->approvals, static fn (Approval $a): bool => $a->instanceId === $instanceId));
    }

    public function openFor(array $roles, int $limit = 50, int $offset = 0): array
    {
        $open = $this->open($roles);
        usort($open, static fn (Approval $a, Approval $b): int => [$a->dueAt === null, $a->dueAt, $a->id] <=> [$b->dueAt === null, $b->dueAt, $b->id]);

        return array_map(function (Approval $a): OpenApproval {
            $instance = $this->workflows->findInstance($a->instanceId) ?? throw new \LogicException('Durchlauf fehlt.');

            return new OpenApproval(
                $a,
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
        return count($this->open($roles));
    }

    /**
     * @param list<string> $roles
     *
     * @return list<Approval>
     */
    private function open(array $roles): array
    {
        return array_values(array_filter($this->approvals, static fn (Approval $a): bool => $a->isOpen() && in_array($a->role, $roles, true)));
    }
}
