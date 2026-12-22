<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

/** Anzahl der geänderten Einträge je Ort, ohne Angaben zur Person. */
final readonly class ErasureReport
{
    /**
     * @param int  $started         Durchläufe, die die Person gestartet hat
     * @param int  $submitted       Durchläufe, in denen sie Angaben eingereicht hat
     * @param int  $approvals       Freigaben, die sie entschieden hat
     * @param int  $history         Einträge im Verlauf
     * @param int  $audit           Einträge im Protokoll
     * @param int  $comments        Kommentare der Person, an Freigaben und Aufgaben und als Kopie im Protokoll
     * @param bool $commentsCleared Kommentare geleert (true) oder stehen geblieben (false)
     * @param int  $tasks           Aufgaben, die sie erledigt hat
     */
    public function __construct(
        public int $started = 0,
        public int $submitted = 0,
        public int $approvals = 0,
        public int $history = 0,
        public int $audit = 0,
        public int $comments = 0,
        public bool $commentsCleared = false,
        public int $tasks = 0,
    ) {
    }

    public function isEmpty(): bool
    {
        return $this->started + $this->submitted + $this->approvals + $this->history + $this->audit + $this->tasks === 0;
    }

    public function plus(self $other): self
    {
        return new self(
            $this->started + $other->started,
            $this->submitted + $other->submitted,
            $this->approvals + $other->approvals,
            $this->history + $other->history,
            $this->audit + $other->audit,
            $this->comments + $other->comments,
            $this->commentsCleared || $other->commentsCleared,
            $this->tasks + $other->tasks,
        );
    }
}
