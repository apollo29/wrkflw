<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Eine Vorlage für E-Mails (Betreff und Inhalt) oder Seiten (nur Inhalt), F-70. */
final readonly class Template
{
    public function __construct(
        public string $id,
        public string $name,
        public TemplateType $type,
        public string $subject,
        public string $body,
    ) {
    }

    /**
     * Kennzeichen des Stands: Zwei Vorlagen mit gleichem Inhalt haben dasselbe. Wer es beim
     * Speichern mitgibt, überschreibt keine fremde Änderung ({@see TemplateRepositoryInterface::replaceTemplate()}).
     */
    public function revision(): string
    {
        return hash('sha256', serialize([$this->name, $this->type->value, $this->subject, $this->body]));
    }
}
