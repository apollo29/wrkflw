<?php

declare(strict_types=1);

namespace WorkflowEngine\Rest;

use WorkflowEngine\Contracts\RestEndpointRepositoryInterface;
use WorkflowEngine\Contracts\StepRuleInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\ValidationCode;
use WorkflowEngine\Definition\ValidationError;
use WorkflowEngine\Definition\WorkflowDefinition;

/**
 * Prüft beim Speichern, dass ein Schritt «API-Aufruf» einen bekannten Endpunkt nennt und
 * dessen Pfad-Parameter und Pflichtfelder belegt (ADR 14). Ob die Werte zur Laufzeit
 * passen, prüft erst der Durchlauf gegen das Schema.
 */
final readonly class ApiCallStepRule implements StepRuleInterface
{
    public function __construct(private RestEndpointRepositoryInterface $endpoints)
    {
    }

    public function check(Step $step, WorkflowDefinition $definition): array
    {
        if ($step->action !== 'api_call') {
            return [];
        }

        return array_map(
            static fn (string $m): ValidationError => new ValidationError(ValidationCode::RuleViolation, "Schritt '{$step->name}': {$m}", $step->name),
            $this->messages($step->config),
        );
    }

    /**
     * @param array<string, mixed> $config
     *
     * @return list<string>
     */
    private function messages(array $config): array
    {
        $name = is_string($config['endpoint'] ?? null) ? trim($config['endpoint']) : '';
        if ($name === '') {
            return ['es ist kein Endpunkt gewählt.'];
        }
        $endpoint = $this->endpoints->findEndpoint($name);
        if ($endpoint === null) {
            return ["den Endpunkt '{$name}' gibt es nicht."];
        }

        $messages = [];
        $params = is_array($config['params'] ?? null) ? $config['params'] : [];
        foreach ($endpoint->pathParams() as $param) {
            $value = $params[$param] ?? null;
            if (!is_scalar($value) || trim((string) $value) === '') {
                $messages[] = "der Pfad-Parameter '{$param}' hat keinen Wert.";
            }
        }
        if ($endpoint->schema !== null) {
            $payload = is_array($config['payload'] ?? null) ? $config['payload'] : [];
            foreach ($endpoint->schema->unmappedRequired($payload) as $path) {
                $messages[] = "das Pflichtfeld «{$path}» ist nicht zugeordnet.";
            }
        }

        return $messages;
    }
}
