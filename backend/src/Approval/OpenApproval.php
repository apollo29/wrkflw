<?php

declare(strict_types=1);

namespace WorkflowEngine\Approval;

/** Eine Zeile der Liste «Meine Freigaben»: die Freigabe mit Ablauf und Bezug, ohne Eingaben. */
final readonly class OpenApproval
{
    public function __construct(
        public Approval $approval,
        public string $definitionId,
        public int $definitionVersion,
        public string $definitionName,
        public ?string $subjectType,
        public ?string $subjectId,
    ) {
    }
}
