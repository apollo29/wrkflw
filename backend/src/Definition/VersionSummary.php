<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Eine Version eines Ablaufs mit ihren Durchläufen und ob sie entfernt werden darf (E-65, E-66). */
final readonly class VersionSummary
{
    public function __construct(
        public int $version,
        public string $name,
        public DefinitionStatus $status,
        public \DateTimeImmutable $createdAt,
        public \DateTimeImmutable $updatedAt,
        public int $runningInstances,
        public int $totalInstances,
        public ?VersionDeleteBlock $deleteBlockedBy,
    ) {
    }

    /**
     * Die Version, mit der neue Durchläufe starten: die neueste ohne Entwürfe, sofern sie aktiv ist.
     *
     * @param list<self> $versions neueste zuerst, wie von
     *                             {@see \WorkflowEngine\Contracts\DefinitionRepositoryInterface::versions()}
     */
    public static function active(array $versions): ?self
    {
        foreach ($versions as $version) {
            if ($version->status !== DefinitionStatus::Draft) {
                return $version->status->isStartable() ? $version : null;
            }
        }

        return null;
    }

    public function isDeletable(): bool
    {
        return $this->deleteBlockedBy === null;
    }
}
