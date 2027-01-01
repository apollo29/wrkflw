<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\ExpressionCheckerInterface;
use WorkflowEngine\Exception\InvalidDefinitionException;

/**
 * Prüft die Ausdrücke gespeicherter Abläufe: jede aktive Version und jede mit Durchläufen, die laufen oder
 * sich fortsetzen lassen.
 * Liest nur Definitionen und Zähler, keine Inhalte von Durchläufen, und ändert nichts.
 */
final readonly class ExpressionAudit
{
    private DefinitionValidator $validator;

    public function __construct(private DefinitionRepositoryInterface $definitions, ExpressionCheckerInterface $checker)
    {
        $this->validator = new DefinitionValidator($checker);
    }

    /**
     * @return list<ExpressionFinding>
     */
    public function run(): array
    {
        $findings = [];
        foreach ($this->definitions->listDefinitions() as $definition) {
            foreach ($this->definitions->versions($definition->id) as $version) {
                $active = $version->version === $definition->activeVersion;
                if (!$active && $version->runningInstances === 0 && $version->resumableInstances === 0) {
                    continue;
                }
                foreach ($this->messages($definition->id, $version->version) as $message) {
                    $findings[] = new ExpressionFinding($definition->id, $version->version, $active, $version->runningInstances, $message, $version->resumableInstances);
                }
            }
        }

        return $findings;
    }

    /**
     * @return list<string>
     */
    private function messages(string $id, int $version): array
    {
        try {
            $report = $this->validator->check(DefinitionParser::fromJson($this->definitions->findJson($id, $version) ?? '', $version));
        } catch (InvalidDefinitionException) {
            return ['Die gespeicherte Definition ist nicht lesbar.'];
        }
        $errors = array_filter($report->errors, static fn (ValidationError $e): bool => $e->code === ValidationCode::ExpressionInvalid);

        return array_values(array_map(static fn (ValidationError $e): string => $e->message, $errors));
    }
}
