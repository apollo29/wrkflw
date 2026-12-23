<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\Transition;
use WorkflowEngine\Instance\ContextKeys;

/**
 * Pflichtfelder an interaktiven Schritten (ADR 15).
 *
 * Ein Feld in `ui.fields` mit `required: true` (genau `true`, nichts sonst) muss beim
 * Ereignis gefüllt sein. Geprüft wird der Kontext NACH dem Übernehmen der Eingaben: eine
 * vorher hochgeladene Datei steht dort schon und zählt.
 *
 *  - `boolean`: angehakt heisst `=== true`. Ein String «true» aus einem Formular ist
 *    kein Haken.
 *  - `file`: ein nicht-leerer Wert im Kontext.
 *  - sonst: ein String mit Inhalt (ohne Leerzeichen am Rand) oder ein Wert, der nicht
 *    `null` ist.
 *
 * Anzeigefelder und interne Schlüssel sind nie Pflicht: sie nehmen keine Eingabe an.
 */
final class RequiredFieldCheck
{
    public const string CONFIRM = 'Bitte bestätigen.';
    public const string UPLOAD = 'Bitte eine Datei hochladen.';
    public const string FILL = 'Bitte ausfüllen.';

    /**
     * Prüft dieses Ereignis? Nein, wenn jeder Übergang des Ereignisses `skipRequired` hat.
     */
    public static function appliesTo(Step $step, string $event): bool
    {
        $mine = array_filter($step->transitions, static fn (Transition $t): bool => $t->event === $event);
        if ($mine === []) {
            return true;
        }
        foreach ($mine as $t) {
            if (!$t->skipRequired) {
                return true;
            }
        }

        return false;
    }

    /**
     * @param array<string, mixed> $context
     *
     * @return array<string, string> Feldname => Meldung, leer wenn alles da ist
     */
    public static function missing(Step $step, array $context): array
    {
        $fields = $step->ui['fields'] ?? null;
        if (!is_array($fields)) {
            return [];
        }

        $missing = [];
        foreach ($fields as $field) {
            if (!is_array($field) || ($field['required'] ?? null) !== true) {
                continue;
            }
            $name = $field['name'] ?? null;
            $type = $field['type'] ?? 'text';
            if (!is_string($name) || $name === '' || ContextKeys::isInternal($name) || $type === Step::FIELD_DISPLAY) {
                continue;
            }

            $value = $context[$name] ?? null;
            $message = match ($type) {
                'boolean' => $value === true ? null : self::CONFIRM,
                'file' => self::filled($value) ? null : self::UPLOAD,
                // Auch `false` kann ein angebotener Wert sein.
                'select' => $value === false || self::filled($value) ? null : self::FILL,
                default => self::filled($value) ? null : self::FILL,
            };
            if ($message !== null) {
                $missing[$name] = $message;
            }
        }

        return $missing;
    }

    private static function filled(mixed $value): bool
    {
        if (is_string($value)) {
            return trim($value) !== '';
        }
        if (is_array($value)) {
            return $value !== [];
        }

        return $value !== null && $value !== false;
    }
}
