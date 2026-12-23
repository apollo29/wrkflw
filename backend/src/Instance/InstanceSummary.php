<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

/** Eine Zeile der Instanzen-Liste, ohne Kontext (der kann Personendaten tragen). */
final readonly class InstanceSummary
{
    /**
     * @param bool                    $resumable    fehlgeschlagen und nicht geleert, lässt sich also fortsetzen (ADR 25)
     * @param \DateTimeImmutable|null $blockedSince seit wann der Hintergrundlauf nicht weiterkommt, weil sich der
     *                                              Inhalt nicht lesen oder speichern lässt (ADR 22)
     */
    public function __construct(
        public string $id,
        public string $definitionId,
        public int $definitionVersion,
        public string $definitionName,
        public string $currentStep,
        public InstanceStatus $status,
        public ?string $subjectType,
        public ?string $subjectId,
        public ?\DateTimeImmutable $wakeAt,
        public ?string $lastError,
        public \DateTimeImmutable $createdAt,
        public \DateTimeImmutable $updatedAt,
        public bool $resumable = false,
        public ?\DateTimeImmutable $blockedSince = null,
    ) {
    }
}
