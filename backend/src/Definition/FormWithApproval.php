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
     * @param array<string, array<string, mixed>> $afterRejection Schritte nach einer Ablehnung, gleich für jede Stufe
     *                                                           und ohne Übergänge; leer = der Durchlauf endet damit
     *
     * @return array<string, mixed> Definition für {@see DefinitionParser::fromArray()}
     */
    public static function definition(string $id, string $name, array $fields, array $roles, array $afterApproval = [], ?int $dueDays = null, array $afterRejection = []): array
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
        $approvals = $names;
        $rejected = array_map(strval(...), array_keys($afterRejection));
        foreach ([...array_map(null, array_keys($afterApproval), $afterApproval), ...array_map(null, $rejected, $afterRejection)] as [$stepName, $step]) {
            $stepName = (string) $stepName;
            if (isset($steps[$stepName]) || $stepName === 'ende') {
                throw new \InvalidArgumentException("Der Schrittname '{$stepName}' ist im Muster schon vergeben.");
            }
            $steps[$stepName] = $step;
        }
        array_push($names, ...array_map(strval(...), array_keys($afterApproval)));
        $steps['ende'] = [];
        foreach ([$names, $rejected] as $path) {
            foreach ($path as $index => $stepName) {
                $steps[$stepName]['transitions'] = [['to' => $path[$index + 1] ?? 'ende']];
            }
        }
        foreach ($approvals as $stepName) {
            if ($rejected !== []) {
                $steps[$stepName]['transitions'][] = ['to' => $rejected[0], 'event' => Transition::REJECT];
            }
        }

        return ['id' => $id, 'name' => $name, 'startStep' => 'formular', 'steps' => $steps];
    }
}
