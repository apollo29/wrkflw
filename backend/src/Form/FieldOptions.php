<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Beschriftungen zu Werten nach dem Vertrag der Schritt-UI (docs/schritt-ui.md, `options`). */
final class FieldOptions
{
    private function __construct()
    {
    }

    /**
     * Beschriftung eines Werts oder `null`, wenn es keine gibt. Ein einfacher Text in einer Liste
     * gehört zum Wert seiner Position: `{"0": …, "1": …}` ist in PHP dieselbe Liste.
     */
    public static function label(mixed $options, mixed $value): ?string
    {
        $wanted = self::text($value);
        if ($wanted === null || !is_array($options)) {
            return null;
        }
        $list = array_is_list($options);
        foreach ($options as $key => $entry) {
            if (is_string($entry)) {
                [$candidate, $label] = [(string) $key, $entry];
            } elseif ($list && is_array($entry)) {
                $candidate = self::text($entry['value'] ?? null);
                $label = is_string($entry['label'] ?? null) && $entry['label'] !== '' ? $entry['label'] : $candidate;
            } else {
                continue;
            }
            if ($candidate === $wanted) {
                return $label === '' ? null : $label;
            }
        }

        return null;
    }

    /**
     * Was eine Auswahl (`type: select`) anbietet. Anders als bei {@see label()} ist ein einfacher Text in
     * einer Liste hier selbst der Wert. Leere und doppelte Werte entfallen; ohne brauchbare Einträge ist
     * das Feld ein Textfeld.
     *
     * @return list<array{value: string|int|float|bool, text: string, label: string}>
     */
    public static function choices(mixed $options): array
    {
        $out = [];
        $list = is_array($options) && array_is_list($options);
        foreach (is_array($options) ? $options : [] as $key => $entry) {
            if (is_string($entry)) {
                [$value, $label] = [$list ? $entry : (string) $key, $entry];
            } elseif ($list && is_array($entry) && is_scalar($entry['value'] ?? null)) {
                [$value, $label] = [$entry['value'], $entry['label'] ?? null];
            } else {
                continue;
            }
            $text = (string) self::text($value);
            if (trim($text) !== '' && !isset($out["={$text}"])) {
                $out["={$text}"] = ['value' => $value, 'text' => $text, 'label' => is_string($label) && $label !== '' ? $label : $text];
            }
        }

        return array_values($out);
    }

    /** Ein Wert als Text; `true` ist «true», wie in JavaScript. */
    public static function text(mixed $value): ?string
    {
        return match (true) {
            is_bool($value) => $value ? 'true' : 'false',
            // PHP schreibt 0.00001 als «1.0E-5»; das nähme ein Zahlenfeld nicht wieder an.
            is_float($value) && is_finite($value) && str_contains((string) $value, 'E-') => rtrim(sprintf('%.15F', $value), '0'),
            is_scalar($value) => (string) $value,
            default => null,
        };
    }
}
