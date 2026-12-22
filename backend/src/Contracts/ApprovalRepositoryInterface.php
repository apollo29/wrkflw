<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\OpenApproval;

/** Ablage der Freigaben (ADR 18). */
interface ApprovalRepositoryInterface extends InstanceLockInterface
{
    /** Speichert eine neue, offene Freigabe und gibt sie mit ihrer ID zurück. */
    public function request(Approval $approval): Approval;

    /** Speichert den Entscheid, nur wenn die Freigabe noch offen ist; sonst false. */
    public function decide(Approval $decided): bool;

    /** Schliesst offene Freigaben des Durchlaufs ohne Entscheid (`skipped`). */
    public function skipOpen(string $instanceId): void;

    public function findApproval(int $id): ?Approval;

    /**
     * @return list<Approval> älteste zuerst
     */
    public function approvalsOf(string $instanceId): array;

    /**
     * Offene Freigaben dieser Rollen: älteste Fälligkeit zuerst, ohne Fälligkeit am Schluss.
     *
     * @param list<string> $roles
     *
     * @return list<OpenApproval>
     */
    public function openFor(array $roles, int $limit = 50, int $offset = 0): array;

    /**
     * @param list<string> $roles
     */
    public function countOpenFor(array $roles): int;
}
