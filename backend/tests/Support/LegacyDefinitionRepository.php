<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Definition\SavedVersion;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\VersionSummary;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\WorkflowInstance;

/** Eigene Ablage einer Host-App nach den Regeln von 4.0: Nur die neueste Version lässt sich starten. */
final readonly class LegacyDefinitionRepository implements DefinitionRepositoryInterface, WorkflowRepositoryInterface
{
    public function __construct(private InMemoryWorkflowRepository $repo)
    {
    }

    public function findDefinition(string $id, ?int $version = null): WorkflowDefinition
    {
        $newest = $this->versions($id)[0] ?? throw NotFoundException::definition($id);
        if ($version === null && $newest->status !== DefinitionStatus::Active) {
            throw new NotFoundException("Workflow '{$id}' ist nicht aktiv und lässt sich nicht starten.");
        }

        return DefinitionParser::fromJson((string) $this->findJson($id, $version), $version ?? $newest->version);
    }

    public function listDefinitions(): array
    {
        return array_map(static fn (DefinitionSummary $d): DefinitionSummary => new DefinitionSummary(
            $d->id,
            $d->name,
            $d->version,
            $d->status,
            $d->updatedAt,
            $d->runningInstances,
            $d->totalInstances,
            $d->olderVersions,
            $d->structure,
            $d->olderRunning,
        ), $this->repo->listDefinitions());
    }

    public function versions(string $id): array
    {
        return array_map(static fn (VersionSummary $v): VersionSummary => new VersionSummary(
            $v->version,
            $v->name,
            $v->status,
            $v->createdAt,
            $v->updatedAt,
            $v->runningInstances,
            $v->totalInstances,
            $v->deleteBlockedBy === VersionDeleteBlock::Current ? null : $v->deleteBlockedBy,
        ), $this->repo->versions($id));
    }

    public function save(WorkflowDefinition $definition, DefinitionStatus $status): SavedVersion
    {
        return $this->repo->save($definition, $status);
    }

    public function saveIf(WorkflowDefinition $definition, DefinitionStatus $status, ?string $revision): ?SavedVersion
    {
        return $this->repo->saveIf($definition, $status, $revision);
    }

    public function deleteVersion(string $id, int $version): ?VersionDeleteBlock
    {
        return $this->repo->deleteVersion($id, $version);
    }

    public function findJson(string $id, ?int $version = null): ?string
    {
        return $this->repo->findJson($id, $version);
    }

    public function templateUsage(string $templateId): array
    {
        return $this->repo->templateUsage($templateId);
    }

    public function saveInstance(WorkflowInstance $instance): void
    {
        $this->repo->saveInstance($instance);
    }

    public function findInstance(string $id): ?WorkflowInstance
    {
        return $this->repo->findInstance($id);
    }

    public function logHistory(string $instanceId, HistoryKind $kind, ?string $step, array $detail = []): void
    {
        $this->repo->logHistory($instanceId, $kind, $step, $detail);
    }

    public function findHistory(string $instanceId): array
    {
        return $this->repo->findHistory($instanceId);
    }
}
