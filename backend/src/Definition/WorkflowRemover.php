<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Contracts\AdminTriggerRepositoryInterface;
use WorkflowEngine\Contracts\DefinitionDeleteInterface;
use WorkflowEngine\Contracts\InstanceQueryInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\AdminTrigger;

/**
 * Löscht einen Ablauf mit allen Versionen, wenn nichts mehr auf ihn zeigt (#115, ADR 3).
 *
 * Trigger und Starts im Code der Host-App kennt die Engine nicht; sie scheitern danach mit «nicht
 * gefunden». Dasselbe gilt für einen Trigger, der im selben Moment angelegt wird.
 */
final readonly class WorkflowRemover
{
    public function __construct(
        private DefinitionDeleteInterface $definitions,
        private InstanceQueryInterface $instances,
        private ?AdminTriggerRepositoryInterface $triggers = null,
        private ?PublicationRepositoryInterface $publications = null,
    ) {
    }

    /**
     * @param string $revision {@see DefinitionRevision::of()} der neuesten Version
     *
     * @return DefinitionDeleteRefusal|null null, wenn gelöscht
     */
    public function delete(string $id, string $revision): ?DefinitionDeleteRefusal
    {
        $triggers = array_values(array_filter($this->triggers?->allTriggers() ?? [], static fn (AdminTrigger $t): bool => $t->definitionId === $id));
        $publications = array_values(array_filter($this->publications?->allPublications() ?? [], static fn (Publication $p): bool => $p->definitionId === $id));
        if ($triggers !== [] || $publications !== []) {
            return $this->refusal($id, DefinitionDeleteBlock::Used, $triggers, $publications);
        }
        $block = $this->definitions->deleteDefinition($id, $revision);

        return $block === null ? null : $this->refusal($id, $block);
    }

    /**
     * @param list<AdminTrigger> $triggers
     * @param list<Publication>  $publications
     */
    private function refusal(string $id, DefinitionDeleteBlock $block, array $triggers = [], array $publications = []): DefinitionDeleteRefusal
    {
        $counts = $this->instances->countByStatus($id);
        $running = 0;
        foreach (InstanceStatus::cases() as $status) {
            $running += $status->isFinished() ? 0 : $counts[$status->value] ?? 0;
        }

        return new DefinitionDeleteRefusal($block, $running, $counts[InstanceStatus::Failed->value] ?? 0, $this->definitions->definitionUsage($id), $triggers, $publications);
    }
}
