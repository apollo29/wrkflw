<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Ein Ausdruck einer gespeicherten Version, der heute nicht zulässig ist ({@see ExpressionAudit}). */
final readonly class ExpressionFinding
{
    /**
     * @param bool $active  neue Durchläufe starten in dieser Version
     * @param int  $running laufende Durchläufe auf dieser Version
     */
    public function __construct(
        public string $definitionId,
        public int $version,
        public bool $active,
        public int $running,
        public string $message,
    ) {
    }

    public function toLine(): string
    {
        return sprintf(
            '%s, Version %d (%s%d laufend): %s',
            $this->definitionId,
            $this->version,
            $this->active ? 'aktiv, ' : '',
            $this->running,
            $this->message,
        );
    }
}
