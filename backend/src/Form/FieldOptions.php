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

    /** Ein Wert als Text; `true` ist «true», wie in JavaScript. */
    public static function text(mixed $value): ?string
    {
        return match (true) {
            is_bool($value) => $value ? 'true' : 'false',
            is_scalar($value) => (string) $value,
            default => null,
        };
    }
}
