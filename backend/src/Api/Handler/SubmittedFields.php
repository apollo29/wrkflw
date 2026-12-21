<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Definition\ApprovalChain;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Die eingereichten Angaben eines Durchlaufs mit Beschriftung, für alle, die freigeben
 * (ADR 18). Felder mit `sensitive: true` erscheinen ohne Wert, Schritte für den
 * Bestätigungscode gar nicht.
 *
 * @internal
 */
final class SubmittedFields
{
    private const array OTP_ACTIONS = ['otp_request', 'otp_verify'];

    private function __construct()
    {
    }

    /**
     * @param list<HistoryEntry> $history
     *
     * @return list<array<string, mixed>>
     */
    public static function of(WorkflowDefinition $definition, WorkflowInstance $instance, array $history): array
    {
        $passed = [];
        foreach ($history as $entry) {
            if ($entry->kind === HistoryKind::Event && $entry->step !== null) {
                $passed[$entry->step] = true;
            }
        }

        $sensitive = self::sensitive($definition);
        $out = [];
        foreach (array_keys($passed) as $name) {
            $name = (string) $name;
            if (!$definition->hasStep($name) || in_array($definition->step($name)->action, self::OTP_ACTIONS, true)) {
                continue;
            }
            $step = $definition->step($name);
            foreach (ApprovalChain::isForm($step) ? self::inputs($step) : [] as $field => $spec) {
                $hidden = isset($sensitive[$field]);
                $out[$field] = [
                    'name' => $field,
                    'step' => $name,
                    'label' => is_string($spec['label'] ?? null) && $spec['label'] !== '' ? $spec['label'] : $field,
                    'type' => is_string($spec['type'] ?? null) ? $spec['type'] : 'text',
                ]
                    + (is_array($spec['options'] ?? null) && !$hidden ? ['options' => $spec['options']] : [])
                    + ($hidden ? ['hidden' => true] : ['value' => $instance->context[$field] ?? null]);
            }
        }

        return array_values($out);
    }

    /**
     * Feldnamen, die irgendwo in der Definition als heikel markiert sind.
     *
     * @return array<string, true>
     */
    public static function sensitive(WorkflowDefinition $definition): array
    {
        $out = [];
        foreach ($definition->steps as $step) {
            foreach (self::inputs($step) as $name => $field) {
                if (($field['sensitive'] ?? null) === true) {
                    $out[$name] = true;
                }
            }
        }

        return $out;
    }

    /**
     * @return array<string, array<mixed>> Eingabefelder nach Name
     */
    private static function inputs(Step $step): array
    {
        $names = array_flip($step->inputFieldNames());
        $fields = $step->ui['fields'] ?? null;
        $out = [];
        foreach (is_array($fields) ? $fields : [] as $field) {
            if (is_array($field) && is_string($field['name'] ?? null) && isset($names[$field['name']])) {
                $out[$field['name']] = $field;
            }
        }

        return $out;
    }
}
