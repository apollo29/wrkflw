<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/**
 * Die Aktion eines interaktiven Schritts hat die Eingabe abgelehnt (ADR 13). Der Schritt
 * bleibt stehen; `fields` nennt je Feld den Grund für die Person.
 */
final class InputRejectedException extends WorkflowException
{
    /**
     * @param array<string, string> $fields
     */
    public function __construct(public readonly array $fields)
    {
        parent::__construct('Bitte die markierten Angaben prüfen.');
    }
}
