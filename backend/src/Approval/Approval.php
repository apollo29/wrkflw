<?php

declare(strict_types=1);

namespace WorkflowEngine\Approval;

use WorkflowEngine\Rest\Actor;

/**
 * Eine Freigabe in einem Durchlauf: angefragt, wenn er den Schritt erreicht, und höchstens
 * einmal entschieden (ADR 18). Sie gilt für die Daten, für die sie angefragt wurde: kommt
 * der Durchlauf erneut zum Schritt, entsteht eine neue.
 */
final readonly class Approval
{
    /** Höchstlänge eines Kommentars in Zeichen. */
    public const int COMMENT_MAX = 2000;

    /**
     * @param int    $id    0 = noch nicht gespeichert
     * @param int    $level Stufe, ab 1
     * @param ?Actor $actor wer entschieden hat
     */
    public function __construct(
        public int $id,
        public string $instanceId,
        public string $step,
        public string $title,
        public string $role,
        public int $level,
        public ApprovalState $state,
        public \DateTimeImmutable $requestedAt,
        public ?\DateTimeImmutable $dueAt = null,
        public ?Actor $actor = null,
        public ?string $comment = null,
        public ?\DateTimeImmutable $decidedAt = null,
    ) {
    }

    public function isOpen(): bool
    {
        return $this->state === ApprovalState::Open;
    }

    public function isOverdue(\DateTimeImmutable $now): bool
    {
        return $this->isOpen() && $this->dueAt !== null && $this->dueAt < $now;
    }

    public function withId(int $id): self
    {
        return $this->with($id, $this->state, $this->actor, $this->comment, $this->decidedAt);
    }

    /** Der Entscheid dieser Person, noch nicht gespeichert. */
    public function decided(ApprovalState $state, Actor $actor, ?string $comment, \DateTimeImmutable $at): self
    {
        return $this->with($this->id, $state, $actor, $comment, $at);
    }

    public function skipped(): self
    {
        return $this->with($this->id, ApprovalState::Skipped, null, null, null);
    }

    private function with(int $id, ApprovalState $state, ?Actor $actor, ?string $comment, ?\DateTimeImmutable $decidedAt): self
    {
        return new self($id, $this->instanceId, $this->step, $this->title, $this->role, $this->level, $state, $this->requestedAt, $this->dueAt, $actor, $comment, $decidedAt);
    }
}
