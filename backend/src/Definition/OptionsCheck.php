<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Hinweise zu `options` an Feldern: Ein einfacher Text in einer Liste gehört zum Wert seiner
 * Position (docs/schritt-ui.md). `["1", "2", "3"]` beschriftet darum den Wert 1 mit «2». Das ist
 * erlaubt, denn `{"0": "1", …}` ist in PHP dieselbe Liste, meist aber ein Versehen.
 */
final class OptionsCheck
{
    private function __construct()
    {
    }

    /**
     * @return list<ValidationError>
     */
    public static function warnings(Step $step): array
    {
        $fields = $step->ui['fields'] ?? null;
        $out = [];
        foreach (is_array($fields) ? $fields : [] as $field) {
            if (!is_array($field) || !isset($field['options'])) {
                continue;
            }
            $name = is_string($field['name'] ?? null) ? $field['name'] : '?';
            $text = match (true) {
                !is_array($field['options']) => "'options' ist weder Objekt noch Liste und bleibt ohne Wirkung.",
                self::looksLikeValues($field['options']) => "einfache Texte in 'options' gehören zum Wert ihrer Position (0, 1, …), nicht zu sich selbst. "
                    . 'Eindeutig ist {"value": "1", "label": "…"}.',
                default => null,
            };
            if ($text !== null) {
                $out[] = new ValidationError(ValidationCode::OptionsSuspicious, "Schritt '{$step->name}', Feld '{$name}': {$text}", $step->name);
            }
        }

        return $out;
    }

    /**
     * @param array<mixed> $options
     */
    private static function looksLikeValues(array $options): bool
    {
        return array_is_list($options) && array_any(
            $options,
            static fn (mixed $o): bool => is_int($o) || is_float($o) || is_bool($o)
                || (is_string($o) && (is_numeric($o) || in_array(strtolower(trim($o)), ['true', 'false'], true))),
        );
    }
}
