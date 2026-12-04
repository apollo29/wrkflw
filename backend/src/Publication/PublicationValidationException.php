<?php

declare(strict_types=1);

namespace WorkflowEngine\Publication;

use WorkflowEngine\Exception\WorkflowException;

/** Eine Veröffentlichung verletzt die Regeln beim Speichern; die API antwortet 422. */
final class PublicationValidationException extends WorkflowException
{
    /**
     * @param array<string, list<string>> $errors Feld => Meldungen
     */
    public function __construct(public readonly array $errors)
    {
        $parts = [];
        foreach ($errors as $field => $messages) {
            $parts[] = $field . ': ' . implode(' ', $messages);
        }
        parent::__construct('Ungültige Veröffentlichung – ' . implode('; ', $parts));
    }
}
