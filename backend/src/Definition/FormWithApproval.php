<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Muster «Formular mit Freigabe» (#50): Formular, eine oder mehrere Freigabestufen mit je
 * einer Rolle, danach die übrigen Schritte. So stellt eine Host-App Stufen und Rollen ein,
 * ohne den Editor zu brauchen; das Ergebnis ist eine gewöhnliche Definition.
 */
final class FormWithApproval
{
    private function __construct()
    {
    }

    /**
     * @param list<array<string, mixed>>          $fields        Felder des Formulars (`ui.fields`)
     * @param list<string>                        $roles         eine Rolle je Stufe; die Höchstzahl prüft der {@see DefinitionValidator}
     * @param array<string, array<string, mixed>> $afterApproval Schritte nach der letzten Freigabe, ohne
     *                                                           Übergänge: sie laufen der Reihe nach
     * @param int|null                            $dueDays       Frist je Stufe in Tagen
     *
     * @return array<string, mixed> Definition für {@see DefinitionParser::fromArray()}
     */
    public static function definition(string $id, string $name, array $fields, array $roles, array $afterApproval = [], ?int $dueDays = null): array
    {
        if ($roles === []) {
            throw new \InvalidArgumentException('Das Muster «Formular mit Freigabe» braucht mindestens eine Rolle.');
        }

        $steps = ['formular' => [
            'type' => StepType::Interactive->value,
            'ui' => ['title' => 'Formular', 'fields' => $fields],
            'transitions' => [['to' => 'freigabe_1', 'event' => 'einreichen', 'label' => 'Einreichen']],
        ]];
        $names = [];
        foreach ($roles as $index => $role) {
            $level = $index + 1;
            $names[] = "freigabe_{$level}";
            $steps["freigabe_{$level}"] = [
                'type' => StepType::Approval->value,
                'role' => $role,
                'ui' => ['title' => count($roles) === 1 ? 'Freigabe' : "Freigabe Stufe {$level}"],
            ] + ($dueDays === null ? [] : ['dueDays' => $dueDays]);
        }
        foreach ($afterApproval as $stepName => $step) {
            $stepName = (string) $stepName;
            if (isset($steps[$stepName]) || $stepName === 'ende') {
                throw new \InvalidArgumentException("Der Schrittname '{$stepName}' ist im Muster schon vergeben.");
            }
            $names[] = $stepName;
            $steps[$stepName] = $step;
        }
        $steps['ende'] = [];
        foreach ($names as $index => $stepName) {
            $steps[$stepName]['transitions'] = [['to' => $names[$index + 1] ?? 'ende']];
        }

        return ['id' => $id, 'name' => $name, 'startStep' => 'formular', 'steps' => $steps];
    }
}
