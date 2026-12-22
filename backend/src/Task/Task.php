<?php

declare(strict_types=1);

namespace WorkflowEngine\Task;

use WorkflowEngine\Rest\Actor;

/**
 * Eine Aufgabe in einem Durchlauf (ADR 26). Alle Aufgaben eines Schritts entstehen zusammen, wenn der
 * Durchlauf ihn erreicht, und jede wird höchstens einmal erledigt.
 */
final readonly class Task
{
    /** Höchstlänge eines Kommentars in Zeichen. */
    public const int COMMENT_MAX = 2000;

    /**
     * @param int     $id       0 = noch nicht gespeichert
     * @param int     $round    fortlaufend je Durchlauf, ab 1: jedes Erreichen eines Aufgaben-Schritts zählt eins weiter
     * @param int     $position Reihenfolge in der Definition, ab 1
     * @param string  $key      Schlüssel in der Definition, eindeutig je Schritt
     * @param ?Actor  $actor    wer sie erledigt hat
     * @param ?string $comment  freiwillig, beim Erledigen
     */
    public function __construct(
        public int $id,
        public string $instanceId,
        public string $step,
        public int $round,
        public int $position,
        public string $key,
        public string $title,
        public string $role,
        public TaskState $state,
        public \DateTimeImmutable $openedAt,
        public ?\DateTimeImmutable $dueAt = null,
        public ?Actor $actor = null,
        public ?string $comment = null,
        public ?\DateTimeImmutable $doneAt = null,
    ) {
    }

    public function isOpen(): bool
    {
        return $this->state === TaskState::Open;
    }

    public function isOverdue(\DateTimeImmutable $now): bool
    {
        return $this->isOpen() && $this->dueAt !== null && $this->dueAt < $now;
    }

    public function withId(int $id): self
    {
        return $this->with($id, $this->state, $this->actor, $this->comment, $this->doneAt);
    }

    /** Von dieser Person erledigt, noch nicht gespeichert. */
    public function done(Actor $actor, ?string $comment, \DateTimeImmutable $at): self
    {
        return $this->with($this->id, TaskState::Done, $actor, $comment, $at);
    }

    public function skipped(): self
    {
        return $this->with($this->id, TaskState::Skipped, null, null, null);
    }

    private function with(int $id, TaskState $state, ?Actor $actor, ?string $comment, ?\DateTimeImmutable $doneAt): self
    {
        return new self($id, $this->instanceId, $this->step, $this->round, $this->position, $this->key, $this->title, $this->role, $state, $this->openedAt, $this->dueAt, $actor, $comment, $doneAt);
    }
}
