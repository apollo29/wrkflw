<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

/** Bezug, Zustand und Verwandte eines Durchlaufs, ohne Inhalte. */
final readonly class InstanceLinks
{
    /**
     * @param string|null  $parentId       Durchlauf, der diesen gestartet hat
     * @param string|null  $awaitedChildId Unter-Ablauf, auf den er wartet
     * @param list<string> $childIds       bekannte Unter-Abläufe, soweit der Kontext sie nennt
     * @param list<string> $submitters     Actor-IDs der Einreichenden
     */
    public function __construct(
        public string $id,
        public string $definitionId,
        public ?string $subjectType,
        public ?string $subjectId,
        public bool $finished,
        public bool $erased,
        public ?string $parentId,
        public ?string $awaitedChildId,
        public array $childIds = [],
        public array $submitters = [],
    ) {
    }

    public function isOf(?string $subjectType, #[\SensitiveParameter] string $subjectId): bool
    {
        return $this->subjectType === $subjectType && $this->subjectId === $subjectId;
    }
}
