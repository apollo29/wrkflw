<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

/**
 * Was jemand über die API starten will, für die Regel `wrkflw.start`. Alles ausser dem Workflow
 * bestimmt die anfragende Person frei: Die Regel prüft, ob sie es für diesen Bezug darf.
 */
final readonly class WorkflowStart
{
    /**
     * @param array<string, mixed> $context Startangaben, noch ungeprüft
     */
    public function __construct(
        public string $definitionId,
        public ?string $subjectType = null,
        public ?string $subjectId = null,
        public array $context = [],
    ) {
    }
}
