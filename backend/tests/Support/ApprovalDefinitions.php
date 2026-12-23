<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

/** Abläufe «Formular mit Freigabe» für die Tests. */
final class ApprovalDefinitions
{
    /**
     * Formular → Freigabe Stufe 1 → Freigabe Stufe 2 → Aktion, wie in coach-admin
     * (`WorkflowPresets::formWithApproval()`).
     *
     * @return array{id: string, name: string, startStep: string, steps: array<string, array<string, mixed>>}
     */
    public static function spesen(string $id = 'spesen'): array
    {
        return [
            'id' => $id,
            'name' => 'Spesen',
            'startStep' => 'formular',
            'steps' => [
                'formular' => [
                    'type' => 'interactive',
                    'ui' => ['title' => 'Spesen erfassen', 'fields' => [
                        ['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number', 'required' => true],
                        ['name' => 'ahv', 'label' => 'AHV-Nummer', 'type' => 'text', 'sensitive' => true],
                    ]],
                    'transitions' => [['to' => 'freigabe1', 'event' => 'einreichen', 'label' => 'Einreichen']],
                ],
                'freigabe1' => [
                    'type' => 'approval',
                    'role' => 'leitung',
                    'dueDays' => 7,
                    'ui' => ['title' => 'Freigabe Leitung'],
                    'transitions' => [['to' => 'freigabe2']],
                ],
                'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail']]],
                'mail' => [
                    'action' => 'send_email',
                    'config' => ['to' => 'kasse@example.org', 'subject' => 'Spesen', 'body' => 'Betrag {{betrag}}'],
                    'transitions' => [['to' => 'ende']],
                ],
                'ende' => [],
            ],
        ];
    }

    /**
     * Wie {@see spesen()}, aber eine Ablehnung führt auf beiden Stufen zur Absage (#116).
     *
     * @return array{id: string, name: string, startStep: string, steps: array<string, array<string, mixed>>}
     */
    public static function mitAbsage(string $id = 'spesen'): array
    {
        $reject = ['to' => 'absage', 'event' => 'reject'];

        return self::spesenWith([
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'ui' => ['title' => 'Freigabe Leitung'], 'transitions' => [['to' => 'freigabe2'], $reject]],
            'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail'], $reject]],
            'absage' => [
                'action' => 'send_email',
                'config' => ['to' => 'erika@example.org', 'subject' => 'Absage', 'body' => '{{rejection.title}}: {{rejection.comment}}'],
                'transitions' => [['to' => 'ende']],
            ],
        ], $id);
    }

    /**
     * Wie {@see spesen()}, mit geänderten Schritten (`null` entfernt einen).
     *
     * @param array<string, array<string, mixed>|null> $steps
     *
     * @return array{id: string, name: string, startStep: string, steps: array<string, array<string, mixed>>}
     */
    public static function spesenWith(array $steps, string $id = 'spesen'): array
    {
        $definition = self::spesen($id);
        foreach ($steps as $name => $step) {
            if ($step === null) {
                unset($definition['steps'][$name]);
            } else {
                $definition['steps'][$name] = $step;
            }
        }

        return $definition;
    }
}
