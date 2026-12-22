<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

/** Auftrag an eine Ablage, die Inhalte eines Durchlaufs zu löschen. */
final readonly class InstanceErasure
{
    /**
     * @param string    $reason      Grund für den Verlauf laufender Durchläufe
     * @param list<int> $approvalIds die Freigaben des Durchlaufs, etwa für das Protokoll
     */
    public function __construct(
        public string $instanceId,
        public string $reason,
        public array $approvalIds = [],
    ) {
    }
}
