<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

/** Was das Löschen über das Subjekt geändert hat, nur Anzahlen. */
final readonly class SubjectErasureReport
{
    /**
     * @param int $instances geleerte Durchläufe, laufende und beendete
     * @param int $cancelled davon abgebrochen, weil sie noch liefen
     * @param int $approvals geschlossene offene Freigaben
     * @param int $comments  gelöschte Kommentare zu Freigaben und Aufgaben (ihre Kopien im Protokoll zählen nicht nochmals)
     * @param int $history   Einträge im Verlauf, die Inhalte verloren haben
     * @param int $related   verwandte Durchläufe eines anderen Subjekts. Sie bleiben und können Kopien
     *                       enthalten; ihre IDs nennt {@see SubjectEraser::related()}
     * @param int $tasks     geschlossene offene Aufgaben
     */
    public function __construct(
        public int $instances = 0,
        public int $cancelled = 0,
        public int $approvals = 0,
        public int $comments = 0,
        public int $history = 0,
        public int $related = 0,
        public int $tasks = 0,
    ) {
    }

    public function plus(self $other): self
    {
        return new self(
            $this->instances + $other->instances,
            $this->cancelled + $other->cancelled,
            $this->approvals + $other->approvals,
            $this->comments + $other->comments,
            $this->history + $other->history,
            $this->related + $other->related,
            $this->tasks + $other->tasks,
        );
    }
}
