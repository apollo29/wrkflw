<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Eine Zeile der Übersicht «Workflows» (E-60 bis E-66): die neueste Version eines Ablaufs
 * mit Zählern über alle Versionen und der Struktur für das Vorschaubild.
 *
 * @phpstan-import-type Structure from DefinitionStructure
 * @phpstan-import-type StructureInput from DefinitionStructure
 */
final readonly class DefinitionSummary
{
    /**
     * @param Structure|null                              $structure    null, wenn die gespeicherte Definition nicht lesbar ist
     * @param list<array{version: int, running: int}> $olderRunning laufende Durchläufe auf älteren Versionen (E-66)
     * @param int|null                                $activeVersion womit neue Durchläufe starten; null: ausgeschaltet oder nur Entwürfe (seit 4.1)
     * @param list<StructureInput>|null               $activeInputs  Startkontext der aktiven Version; null, wenn es keine gibt oder sie nicht lesbar ist
     */
    public function __construct(
        public string $id,
        public string $name,
        public int $version,
        public DefinitionStatus $status,
        public \DateTimeImmutable $updatedAt,
        public int $runningInstances,
        public int $totalInstances,
        public int $olderVersions,
        public ?array $structure,
        public array $olderRunning = [],
        public ?int $activeVersion = null,
        public ?array $activeInputs = null,
    ) {
    }
}
