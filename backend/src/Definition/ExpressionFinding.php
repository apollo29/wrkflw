<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Ein Ausdruck einer gespeicherten Version, der heute nicht zulässig ist ({@see ExpressionAudit}). */
final readonly class ExpressionFinding
{
    /**
     * @param bool $active    neue Durchläufe starten in dieser Version
     * @param int  $running   laufende Durchläufe auf dieser Version
     * @param int  $resumable fehlgeschlagene Durchläufe auf dieser Version, die sich fortsetzen lassen
     */
    public function __construct(
        public string $definitionId,
        public int $version,
        public bool $active,
        public int $running,
        public string $message,
        public int $resumable = 0,
    ) {
    }

    public function toLine(): string
    {
        return sprintf(
            '%s, Version %d (%s%d laufend%s): %s',
            $this->definitionId,
            $this->version,
            $this->active ? 'aktiv, ' : '',
            $this->running,
            $this->resumable > 0 ? ", {$this->resumable} fehlgeschlagen und fortsetzbar" : '',
            $this->message,
        );
    }
}
