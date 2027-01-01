<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\DefinitionDeleteInterface;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\DraftDiscardInterface;
use WorkflowEngine\Contracts\InstanceQueryInterface;
use WorkflowEngine\Contracts\InstanceQueueInterface;
use WorkflowEngine\Contracts\ModelUsageQueryInterface;
use WorkflowEngine\Contracts\TemplateUsage;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionStructure;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Definition\DefinitionUsage;
use WorkflowEngine\Definition\DraftDiscardBlock;
use WorkflowEngine\Definition\SavedVersion;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\VersionSummary;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\ModelUsage;

/**
 * Ablage im Arbeitsspeicher für Engine-Unit-Tests.
 *
 * Durchläufe werden beim Speichern und Laden kopiert, wie bei einer echten Datenbank:
 * eine Änderung, die nicht gespeichert wurde, fällt im Test auf. Verwaltung und Abfragen
 * folgen denselben Regeln wie `PdoWorkflowRepository` (dessen Integrationstests sind die
 * Referenz).
 */
final class InMemoryWorkflowRepository implements
    WorkflowRepositoryInterface,
    DefinitionRepositoryInterface,
    DraftDiscardInterface,
    DefinitionDeleteInterface,
    InstanceQueryInterface,
    InstanceQueueInterface,
    ModelUsageQueryInterface
{
    /** @var array<string, array<int, WorkflowDefinition>> */
    private array $definitions = [];

    /** @var array<string, array<int, array{status: DefinitionStatus, created: \DateTimeImmutable, updated: \DateTimeImmutable}>> */
    private array $meta = [];

    /** @var array<string, int> bis zu dieser Version gehört alles zu einem gelöschten Ablauf */
    private array $deletedUpTo = [];

    /** @var array<string, \DateTimeImmutable> */
    private array $createdAt = [];

    /** @var array<string, WorkflowInstance> */
    private array $instances = [];

    /** @var array<string, list<HistoryEntry>> */
    private array $history = [];

    /** @var array<string, \DateTimeImmutable> */
    private array $updatedAt = [];

    public function __construct(private readonly ClockInterface $clock = new FrozenClock())
    {
    }

    public function addDefinition(WorkflowDefinition $definition): void
    {
        $this->put($definition, DefinitionStatus::Active);
    }

    public function findDefinition(string $id, ?int $version = null): WorkflowDefinition
    {
        $versions = $this->definitions[$id] ?? [];
        if ($version === null) {
            if ($this->visible($id) === []) {
                throw NotFoundException::definition($id);
            }

            return $versions[$this->active($id) ?? throw new NotFoundException("Workflow '{$id}' ist nicht aktiv und lässt sich nicht starten.")];
        }

        return $versions[$version] ?? throw NotFoundException::definition($id, $version);
    }

    // ---------------------------------------------------------------- Verwaltung

    public function save(WorkflowDefinition $definition, DefinitionStatus $status): SavedVersion
    {
        $current = array_key_last($this->visible($definition->id));
        $replaceable = $status === DefinitionStatus::Inactive
            || ($status === DefinitionStatus::Draft && $current !== null && $this->meta[$definition->id][$current]['status'] === DefinitionStatus::Draft);
        if ($current !== null && $replaceable && $this->countInstances($definition->id, $current) === 0) {
            $this->put(DefinitionParser::fromArray($definition->toArray(), $current), $status);

            return new SavedVersion($definition->id, $current, $status, false);
        }
        $version = ($current ?? $this->deletedUpTo[$definition->id] ?? 0) + 1;
        $this->put(DefinitionParser::fromArray($definition->toArray(), $version), $status);

        return new SavedVersion($definition->id, $version, $status, true);
    }

    public function saveIf(WorkflowDefinition $definition, DefinitionStatus $status, ?string $revision): ?SavedVersion
    {
        return $this->revision($definition->id) === $revision ? $this->save($definition, $status) : null;
    }

    public function discardDraft(string $id, string $revision): ?DraftDiscardBlock
    {
        $versions = $this->visible($id);
        $current = array_key_last($versions);
        $block = match (true) {
            $current === null => DraftDiscardBlock::NotFound,
            $this->revision($id) !== $revision => DraftDiscardBlock::Stale,
            $this->meta[$id][$current]['status'] !== DefinitionStatus::Draft => DraftDiscardBlock::NotDraft,
            $this->countInstances($id, $current) > 0 => DraftDiscardBlock::Referenced,
            count($versions) === 1 => DraftDiscardBlock::OnlyVersion,
            default => null,
        };
        if ($block !== null) {
            return $block;
        }
        unset($this->definitions[$id][$current], $this->meta[$id][$current]);

        return null;
    }

    public function canDeleteDefinitions(): bool
    {
        return true;
    }

    public function deleteDefinition(string $id, string $revision): ?DefinitionDeleteBlock
    {
        $versions = $this->visible($id);
        $block = match (true) {
            $versions === [] => DefinitionDeleteBlock::NotFound,
            $this->revision($id) !== $revision => DefinitionDeleteBlock::Stale,
            $this->active($id) !== null => DefinitionDeleteBlock::Active,
            array_sum($this->openInstances($id)) > 0 => DefinitionDeleteBlock::OpenInstances,
            $this->definitionUsage($id) !== [] => DefinitionDeleteBlock::Used,
            default => null,
        };
        if ($block === null) {
            $this->deletedUpTo[$id] = (int) array_key_last($versions);
        }

        return $block;
    }

    public function openInstances(string $id): array
    {
        $open = array_filter($this->instances, static fn (WorkflowInstance $i): bool => $i->definitionId === $id && !$i->isErased());

        return [
            'running' => count(array_filter($open, static fn (WorkflowInstance $i): bool => !$i->status->isFinished())),
            'failed' => count(array_filter($open, static fn (WorkflowInstance $i): bool => $i->status === InstanceStatus::Failed)),
        ];
    }

    /** Vereinfacht: nur die neueste Version der anderen Abläufe. */
    public function definitionUsage(string $id): array
    {
        $usage = [];
        foreach (array_keys($this->definitions) as $other) {
            $other = (string) $other;
            $json = $this->findJson($other);
            $steps = $json === null ? null : ((array) json_decode($json, true))['steps'] ?? null;
            if ($other !== $id && is_array($steps)) {
                array_push($usage, ...DefinitionUsage::scan($id, $other, (int) array_key_last($this->definitions[$other]), $steps));
            }
        }

        return $usage;
    }

    /** @return array<int, WorkflowDefinition> ohne die Versionen eines gelöschten Ablaufs */
    private function visible(string $id): array
    {
        return array_filter($this->definitions[$id] ?? [], fn (int $version): bool => $version > ($this->deletedUpTo[$id] ?? 0), ARRAY_FILTER_USE_KEY);
    }

    private function revision(string $id): ?string
    {
        $current = array_key_last($this->visible($id));

        return $current === null ? null : DefinitionRevision::of($current, $this->meta[$id][$current]['status'], (string) $this->findJson($id));
    }

    public function listDefinitions(): array
    {
        $out = [];
        foreach (array_keys($this->definitions) as $id) {
            $id = (string) $id;
            $versions = $this->visible($id);
            if ($versions === []) {
                continue;
            }
            $latest = (int) array_key_last($versions);
            $definition = $versions[$latest];
            $mine = array_filter($this->instances, static fn (WorkflowInstance $i): bool => $i->definitionId === $id);
            $out[] = new DefinitionSummary(
                id: $id,
                name: $definition->name,
                version: $latest,
                status: $this->meta[$id][$latest]['status'],
                updatedAt: $this->meta[$id][$latest]['updated'],
                runningInstances: count(array_filter($mine, static fn (WorkflowInstance $i): bool => !$i->status->isFinished())),
                totalInstances: count($mine),
                olderVersions: count($versions) - 1,
                structure: DefinitionStructure::of($definition),
                olderRunning: $this->olderRunning($id, $latest),
                activeVersion: $this->active($id),
                activeInputs: $this->active($id) === null ? null : DefinitionStructure::of($versions[$this->active($id)])['inputs'],
            );
        }
        usort($out, static fn (DefinitionSummary $a, DefinitionSummary $b): int => [$a->name, $a->id] <=> [$b->name, $b->id]);

        return $out;
    }

    public function versions(string $id): array
    {
        $out = [];
        $versions = array_reverse($this->visible($id), true);
        $first = true;
        foreach ($versions as $version => $definition) {
            $mine = array_filter(
                $this->instances,
                static fn (WorkflowInstance $i): bool => $i->definitionId === $id && $i->definitionVersion === $version,
            );
            $total = count($mine);
            $out[] = new VersionSummary(
                version: $version,
                name: $definition->name,
                status: $this->meta[$id][$version]['status'],
                createdAt: $this->meta[$id][$version]['created'],
                updatedAt: $this->meta[$id][$version]['updated'],
                runningInstances: count(array_filter($mine, static fn (WorkflowInstance $i): bool => !$i->status->isFinished())),
                totalInstances: $total,
                deleteBlockedBy: $first ? VersionDeleteBlock::Latest : ($version === $this->governing($id) ? VersionDeleteBlock::Current : ($total > 0 ? VersionDeleteBlock::Referenced : null)),
                resumableInstances: count(array_filter($mine, static fn (WorkflowInstance $i): bool => $i->status === InstanceStatus::Failed && !$i->isErased())),
            );
            $first = false;
        }

        return $out;
    }

    public function deleteVersion(string $id, int $version): ?VersionDeleteBlock
    {
        $newest = array_key_last($this->definitions[$id] ?? []);
        if ($newest === null || !isset($this->definitions[$id][$version])) {
            return VersionDeleteBlock::NotFound;
        }
        if ($version >= $newest) {
            return VersionDeleteBlock::Latest;
        }
        if ($version === $this->governing($id)) {
            return VersionDeleteBlock::Current;
        }
        if ($this->countInstances($id, $version) > 0) {
            return VersionDeleteBlock::Referenced;
        }
        unset($this->definitions[$id][$version], $this->meta[$id][$version]);

        return null;
    }

    public function findJson(string $id, ?int $version = null): ?string
    {
        $versions = $version === null ? $this->visible($id) : $this->definitions[$id] ?? [];
        $definition = $version === null ? ($versions === [] ? null : $versions[(int) array_key_last($versions)]) : ($versions[$version] ?? null);
        if ($definition === null) {
            return null;
        }
        $data = $definition->toArray();
        unset($data['version']);

        return json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    public function templateUsage(string $templateId): array
    {
        $usage = [];
        foreach ($this->definitions as $id => $versions) {
            foreach ($versions as $version => $definition) {
                foreach ($definition->steps as $name => $step) {
                    if (($step->config['templateId'] ?? null) === $templateId || ($step->ui['template'] ?? null) === $templateId) {
                        $usage[] = new TemplateUsage((string) $id, $version, (string) $name);
                    }
                }
            }
        }

        return $usage;
    }

    // ---------------------------------------------------------------- Abfragen

    public function listInstances(InstanceFilter $filter): array
    {
        $rows = array_filter($this->instances, static fn (WorkflowInstance $i): bool => ($filter->status === null || $i->status === $filter->status)
            && ($filter->definitionId === null || $i->definitionId === $filter->definitionId)
            && ($filter->subjectType === null || $i->subjectType === $filter->subjectType)
            && ($filter->subjectId === null || $i->subjectId === $filter->subjectId));
        uksort($rows, fn (string $a, string $b): int => [$this->updatedAt[$b], $b] <=> [$this->updatedAt[$a], $a]);
        $rows = array_slice(array_values($rows), max(0, $filter->offset), max(1, min($filter->limit, 500)));

        return array_map(fn (WorkflowInstance $i): InstanceSummary => new InstanceSummary(
            id: $i->id,
            definitionId: $i->definitionId,
            definitionVersion: $i->definitionVersion,
            definitionName: isset($this->definitions[$i->definitionId][$i->definitionVersion])
                ? $this->definitions[$i->definitionId][$i->definitionVersion]->name
                : $i->definitionId,
            currentStep: $i->currentStep,
            status: $i->status,
            subjectType: $i->subjectType,
            subjectId: $i->subjectId,
            wakeAt: $i->wakeAt,
            lastError: $i->lastError,
            createdAt: $this->createdAt[$i->id],
            updatedAt: $this->updatedAt[$i->id],
            resumable: $i->status === InstanceStatus::Failed && !$i->isErased(),
        ), $rows);
    }

    public function countByStatus(?string $definitionId = null): array
    {
        $counts = [];
        foreach (InstanceStatus::cases() as $status) {
            $counts[$status->value] = 0;
        }
        foreach ($this->instances as $instance) {
            if ($definitionId === null || $instance->definitionId === $definitionId) {
                ++$counts[$instance->status->value];
            }
        }

        return $counts;
    }

    /**
     * @return list<array{version: int, running: int}>
     */
    private function olderRunning(string $id, int $latest): array
    {
        $counts = [];
        foreach ($this->instances as $instance) {
            if ($instance->definitionId === $id && $instance->definitionVersion < $latest && !$instance->status->isFinished()) {
                $counts[$instance->definitionVersion] = ($counts[$instance->definitionVersion] ?? 0) + 1;
            }
        }
        krsort($counts);
        $out = [];
        foreach ($counts as $version => $running) {
            $out[] = ['version' => $version, 'running' => $running];
        }

        return $out;
    }

    /** Die neueste Version, die kein Entwurf ist. */
    private function governing(string $id): ?int
    {
        foreach (array_reverse($this->meta[$id] ?? [], true) as $version => $meta) {
            if ($meta['status'] !== DefinitionStatus::Draft && $version > ($this->deletedUpTo[$id] ?? 0)) {
                return $version;
            }
        }

        return null;
    }

    private function active(string $id): ?int
    {
        $version = $this->governing($id);

        return $version !== null && $this->meta[$id][$version]['status'] === DefinitionStatus::Active ? $version : null;
    }

    private function put(WorkflowDefinition $definition, DefinitionStatus $status): void
    {
        $now = $this->clock->now();
        $this->definitions[$definition->id][$definition->version] = $definition;
        ksort($this->definitions[$definition->id]);
        $this->meta[$definition->id][$definition->version] = [
            'status' => $status,
            'created' => $this->meta[$definition->id][$definition->version]['created'] ?? $now,
            'updated' => $now,
        ];
    }

    private function countInstances(string $id, int $version): int
    {
        return count(array_filter(
            $this->instances,
            static fn (WorkflowInstance $i): bool => $i->definitionId === $id && $i->definitionVersion === $version,
        ));
    }

    public function modelUsage(string $model): array
    {
        $usage = [];
        foreach ($this->definitions as $id => $versions) {
            foreach ($versions as $version => $definition) {
                $steps = $definition->toArray()['steps'];
                array_push($usage, ...ModelUsage::scan($model, (string) $id, $version, is_array($steps) ? $steps : []));
            }
        }

        return $usage;
    }

    public function saveInstance(WorkflowInstance $instance): void
    {
        $this->instances[$instance->id] = clone $instance;
        $this->updatedAt[$instance->id] = $this->clock->now();
        $this->createdAt[$instance->id] ??= $this->clock->now();
    }

    public function claimDue(\DateTimeImmutable $now, int $limit, int $leaseSeconds): array
    {
        $stale = $now->setTimestamp($now->getTimestamp() - $leaseSeconds);
        $claimed = [];
        foreach ($this->instances as $id => $instance) {
            $due = ($instance->status === InstanceStatus::WaitingTimer && $instance->wakeAt !== null && $instance->wakeAt <= $now)
                || ($instance->status === InstanceStatus::Running && $this->updatedAt[$id] <= $stale);
            if (!$due || count($claimed) >= $limit) {
                continue;
            }
            $claimed[] = clone $instance;
            $instance->status = InstanceStatus::Running;
            $this->updatedAt[$id] = $now;
        }

        return $claimed;
    }

    public function findInstance(string $id): ?WorkflowInstance
    {
        return isset($this->instances[$id]) ? clone $this->instances[$id] : null;
    }

    public function logHistory(string $instanceId, HistoryKind $kind, ?string $step, array $detail = []): void
    {
        $this->history[$instanceId][] = new HistoryEntry($kind, $step, $detail, $this->clock->now());
    }

    public function findHistory(string $instanceId): array
    {
        return $this->history[$instanceId] ?? [];
    }

    /**
     * @return list<WorkflowInstance>
     */
    public function allInstances(): array
    {
        return array_values(array_map(static fn (WorkflowInstance $i): WorkflowInstance => clone $i, $this->instances));
    }

    public function lastHistory(string $instanceId): HistoryEntry
    {
        $history = $this->findHistory($instanceId);

        return $history[count($history) - 1] ?? throw new \LogicException('Kein Verlauf.');
    }

    /**
     * @return list<string>
     */
    public function historyKinds(string $instanceId): array
    {
        return array_map(static fn (HistoryEntry $e): string => $e->kind->value, $this->findHistory($instanceId));
    }
}
