<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

use WorkflowEngine\Contracts\PermanentFailureInterface;

/**
 * Der Payload eines API-Aufrufs passt nicht zum Schema des Endpunkts (ADR 14). Die
 * Meldung nennt Pfad und Regel, nie Werte: der Verlauf kann auf öffentlichen Seiten
 * sichtbar sein und die Werte tragen oft Personendaten.
 */
final class PayloadInvalidException extends WorkflowException implements PermanentFailureInterface
{
    private const array RULES = [
        'required' => 'fehlt',
        'type' => 'hat den falschen Typ',
        'format' => 'hat das falsche Format',
        'enum' => 'ist kein erlaubter Wert',
        'const' => 'ist kein erlaubter Wert',
        'minLength' => 'ist zu kurz',
        'maxLength' => 'ist zu lang',
        'pattern' => 'passt nicht zum Muster',
        'minimum' => 'ist zu klein',
        'exclusiveMinimum' => 'ist zu klein',
        'maximum' => 'ist zu gross',
        'exclusiveMaximum' => 'ist zu gross',
        'minItems' => 'hat zu wenige Einträge',
        'maxItems' => 'hat zu viele Einträge',
        'additionalProperties' => 'enthält nicht erlaubte Felder',
    ];

    /**
     * @param list<array{path: string, rule: string}> $errors
     */
    public function __construct(string $endpoint, public readonly array $errors)
    {
        $parts = array_map(
            static fn (array $e): string => ($e['path'] === '' ? 'Payload' : "«{$e['path']}»") . ' ' . (self::RULES[$e['rule']] ?? "verletzt «{$e['rule']}»"),
            $errors,
        );
        parent::__construct("Der Payload für '{$endpoint}' passt nicht zum Schema: " . implode(', ', $parts) . '.');
    }
}
