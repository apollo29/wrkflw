<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use WorkflowEngine\Action\OtpVerifyAction;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Form\FieldOptions;
use WorkflowEngine\Instance\ContextKeys;

/**
 * Datum, Zahl und Auswahl an interaktiven Schritten (ADR 27).
 *
 *  - `date`: `JJJJ-MM-TT`, ein Tag, den es gibt.
 *  - `number`: gespeichert als Zahl; Komma oder Punkt vor den Nachkommastellen. Was sich nicht genau
 *    speichern lässt, wird abgelehnt statt gerundet.
 *  - `select`: einer der angebotenen Werte, gespeichert wie in `options`. Ohne brauchbare `options` ist
 *    es ein Textfeld.
 *
 * Leer ist immer gültig; ob etwas dastehen muss, sagt {@see RequiredFieldCheck}.
 *
 * @internal
 */
final readonly class FieldValueCheck
{
    public const string DATE = 'Bitte ein gültiges Datum angeben, zum Beispiel 1990-02-03.';
    public const string NUMBER = 'Bitte eine Zahl ohne Tausendertrennzeichen angeben, zum Beispiel 1250.50.';
    public const string DIGITS = 'Die Zahl hat zu viele Stellen. Möglich sind 14.';
    public const string CHOICE = 'Bitte einen der angebotenen Werte wählen.';

    /** So viele Stellen gibt PHP überall unverändert als Text aus (`precision`), etwa in einer Mail. */
    private const int MAX_DIGITS = 14;

    /** Bis hier ist jede ganze Zahl auch in JavaScript genau. */
    private const int MAX_INTEGER = 9_007_199_254_740_991;

    /**
     * @param array<string, mixed>  $payload was in den Kontext gehört, ohne die ungültigen Werte
     * @param array<string, string> $errors  Feldname => Meldung
     */
    private function __construct(public array $payload, public array $errors)
    {
    }

    /**
     * @param array<string, mixed> $payload
     */
    public static function of(Step $step, array $payload): self
    {
        $errors = [];
        $fields = $step->ui['fields'] ?? null;
        foreach (is_array($fields) ? $fields : [] as $field) {
            $name = is_array($field) ? $field['name'] ?? null : null;
            // Ein Bestätigungscode darf mit 0 beginnen und bleibt darum Text.
            if (!is_array($field) || !is_string($name) || !array_key_exists($name, $payload) || $name === OtpVerifyAction::INPUT) {
                continue;
            }
            $value = $payload[$name];
            if ($value === null || (is_string($value) && trim($value) === '')) {
                continue;
            }
            $error = match ($field['type'] ?? null) {
                'date' => self::date($value),
                'number' => self::number($value),
                'select' => self::choice($field['options'] ?? null, $value),
                default => null,
            };
            if ($error === null) {
                $payload[$name] = $value;
            } else {
                $errors[$name] = $error;
            }
        }

        return new self(array_diff_key($payload, $errors), $errors);
    }

    /**
     * Dasselbe für Felder, die nicht mitkamen: Startwerte hat noch niemand geprüft, etwa die aus der Adresse
     * eines öffentlichen Links. Ungültiges ist in `payload` `null`, also geleert: Eine Oberfläche, die das
     * Feld nicht zeigt, käme sonst nie weiter.
     *
     * @param array<string, mixed> $context
     * @param array<string, mixed> $sent
     */
    public static function stored(Step $step, array $context, array $sent): self
    {
        $names = [];
        $fields = $step->ui['fields'] ?? null;
        foreach (is_array($fields) ? $fields : [] as $field) {
            $name = is_array($field) && in_array($field['type'] ?? null, ['date', 'number', 'select'], true) ? $field['name'] ?? null : null;
            if (is_string($name) && !ContextKeys::isInternal($name)) {
                $names[$name] = true;
            }
        }
        $checked = self::of($step, array_diff_key(array_intersect_key($context, $names), $sent));

        return new self($checked->payload + array_fill_keys(array_keys($checked->errors), null), $checked->errors);
    }

    /** `JJJJ-MM-TT` und ein Tag, den es gibt? */
    public static function isDate(string $value): bool
    {
        return preg_match('/^(\d{4})-(\d{2})-(\d{2})$/D', $value, $m) === 1 && checkdate((int) $m[2], (int) $m[3], (int) $m[1]);
    }

    private static function date(mixed &$value): ?string
    {
        if (!is_string($value) || !self::isDate(trim($value))) {
            return self::DATE;
        }
        $value = trim($value);

        return null;
    }

    private static function number(mixed &$value): ?string
    {
        if (is_int($value) || is_float($value)) {
            if (!(abs($value) <= self::MAX_INTEGER)) {
                return self::DIGITS;
            }
            if ((float) (int) $value === (float) $value) {
                $value = (int) $value;

                return null;
            }
            // Dieselbe Grenze wie bei Text; die kürzeste Schreibweise steht so auch in der Ablage.
            $digits = preg_replace('/e.*|\D/i', '', json_encode($value, JSON_THROW_ON_ERROR));

            return strlen(ltrim((string) $digits, '0')) > self::MAX_DIGITS ? self::DIGITS : null;
        }
        if (!is_string($value) || preg_match('/^([+-]?)(\d+)(?:[.,](\d+))?$/D', trim($value), $m) !== 1) {
            return self::NUMBER;
        }
        $fraction = rtrim($m[3] ?? '', '0');
        if (strlen(ltrim($m[2], '0') . $fraction) > self::MAX_DIGITS) {
            return self::DIGITS;
        }
        $text = $m[1] . $m[2];
        $value = $fraction === '' ? (int) $text : (float) "{$text}.{$fraction}";

        return null;
    }

    private static function choice(mixed $options, mixed &$value): ?string
    {
        $choices = FieldOptions::choices($options);
        if ($choices === []) {
            return null;
        }
        $wanted = FieldOptions::text($value);
        foreach ($choices as $choice) {
            if ($choice['text'] === $wanted) {
                $value = $choice['value'];

                return null;
            }
        }

        return self::CHOICE;
    }
}
