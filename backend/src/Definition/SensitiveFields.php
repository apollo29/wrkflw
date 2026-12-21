<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Felder mit `sensitive: true` (ADR 18). Ihre Werte braucht der Ablauf, die REST-API gibt sie
 * aber nicht aus.
 *
 * @internal
 */
final class SensitiveFields
{
    private function __construct()
    {
    }

    /**
     * @return list<string> Feldnamen, die in irgendeinem Schritt als heikel markiert sind
     */
    public static function of(WorkflowDefinition $definition): array
    {
        $out = [];
        foreach ($definition->steps as $step) {
            $fields = $step->ui['fields'] ?? null;
            foreach (is_array($fields) ? $fields : [] as $field) {
                if (is_array($field) && ($field['sensitive'] ?? null) === true && is_string($field['name'] ?? null) && $field['name'] !== '') {
                    $out[$field['name']] = $field['name'];
                }
            }
        }

        return array_values($out);
    }
}
