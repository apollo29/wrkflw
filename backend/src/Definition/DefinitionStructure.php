<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Die Form eines Ablaufs ohne Inhalte, für das Vorschaubild der Übersicht (E-63, 9.13):
 * Schritte mit ihrer Art, wie der Editor sie zeigt, und die Ziele ihrer Übergänge.
 *
 * @phpstan-type StructureStep array{name: string, kind: string, transitions: list<array{to: string, conditional: bool, event: ?string}>}
 * @phpstan-type StructureInput array{name: string, label: string, required: bool}
 * @phpstan-type Structure array{startStep: string, steps: list<StructureStep>, inputs: list<StructureInput>}
 */
final class DefinitionStructure
{
    /** Aktionen mit eigener Karte im Editor (F-80). */
    private const array ACTION_KINDS = [
        'start_workflow' => 'workflow',
        'check_data' => 'check',
        'write_data' => 'write',
        'api_call' => 'api',
    ];

    /** Interaktive Schritte mit eigener Karte: der Bestätigungscode (ADR 13). */
    private const array INTERACTIVE_KINDS = [
        'otp_request' => 'otp-request',
        'otp_verify' => 'otp-verify',
    ];

    private function __construct()
    {
    }

    /**
     * @return Structure
     */
    public static function of(WorkflowDefinition $definition): array
    {
        $steps = [];
        foreach ($definition->steps as $step) {
            $steps[] = [
                'name' => $step->name,
                'kind' => self::kind($step),
                'transitions' => array_map(
                    static fn (Transition $t): array => ['to' => $t->to, 'conditional' => $t->isConditional(), 'event' => $t->event],
                    $step->transitions,
                ),
            ];
        }

        // Der Startkontext, damit der Editor ihn am Schritt «Workflow» zuordnen kann (F-39).
        $inputs = array_map(
            static fn (WorkflowInput $i): array => ['name' => $i->name, 'label' => $i->label, 'required' => $i->required],
            $definition->inputs,
        );

        return ['startStep' => $definition->startStep, 'steps' => $steps, 'inputs' => $inputs];
    }

    /** automatic, interactive, timer, approval, tasks, workflow, check, write, api, otp-request oder otp-verify. */
    public static function kind(Step $step): string
    {
        if ($step->isAutomatic() && $step->action !== null && isset(self::ACTION_KINDS[$step->action])) {
            return self::ACTION_KINDS[$step->action];
        }
        if ($step->isInteractive() && $step->action !== null && isset(self::INTERACTIVE_KINDS[$step->action])) {
            return self::INTERACTIVE_KINDS[$step->action];
        }

        return $step->type->value;
    }
}
