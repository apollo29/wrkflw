<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ConfigurableActionInterface;
use WorkflowEngine\Contracts\RestConnectionRepositoryInterface;
use WorkflowEngine\Contracts\RestEndpointRepositoryInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\PayloadBuilder;
use WorkflowEngine\Rest\RestClient;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Rest\RestSpecException;

/**
 * Ruft einen Endpunkt einer REST-Verbindung auf (ADR 14):
 *
 *     "action": "api_call",
 *     "config": { "endpoint": "kontakt_anlegen",
 *                 "params": { "kundeId": "{{kunde_id}}" },
 *                 "query": { "quelle": "workflow" },
 *                 "payload": { "name": "{{name}}", "adresse": { "ort": "{{ort}}" } },
 *                 "as": "crm" }
 *
 * Den Payload baut der {@see PayloadBuilder} aus dem Schema des Endpunkts; leere
 * optionale Teile fehlen. Ergebnis: `crmStatus`, `crmOk` und je Antwort-Feld des
 * Endpunkts `crm_<feld>`. Ein 404 ist ein Ergebnis (`crmOk` false), auf das der Ablauf
 * verzweigen kann; technische Fehler werden wiederholt, abgelehnte Anfragen und ein
 * Payload, der nicht zum Schema passt, lassen den Schritt fehlschlagen.
 */
final readonly class ApiCallAction implements ActionInterface, ConfigurableActionInterface
{
    private PayloadBuilder $builder;

    public function __construct(
        private RestEndpointRepositoryInterface $endpoints,
        private RestConnectionRepositoryInterface $connections,
        private RestClient $client,
        private PlaceholderRenderer $renderer = new PlaceholderRenderer(),
        private RestOptions $options = new RestOptions(),
    ) {
        $this->builder = new PayloadBuilder($renderer);
    }

    public function label(): string
    {
        return 'API-Aufruf';
    }

    public function configSchema(): array
    {
        return [
            ['name' => 'endpoint', 'label' => 'Endpunkt', 'type' => 'api-endpoint'],
            ['name' => 'params', 'label' => 'Pfad-Parameter', 'type' => 'param-map'],
            ['name' => 'query', 'label' => 'Query-Parameter', 'type' => 'param-map'],
            ['name' => 'payload', 'label' => 'Payload', 'type' => 'payload-map'],
            ['name' => 'as', 'label' => 'Ergebnis-Variable', 'type' => 'text'],
        ];
    }

    public function execute(WorkflowInstance $instance, Step $step): ActionResult
    {
        $config = $step->config;
        $name = is_string($config['endpoint'] ?? null) ? trim($config['endpoint']) : '';
        $endpoint = $this->endpoints->findEndpoint($name)
            ?? throw new RestSpecException("Schritt '{$step->name}': den Endpunkt '{$name}' gibt es nicht.");
        $connection = $this->connections->findConnection($endpoint->connectionId)
            ?? throw new RestSpecException("Endpunkt '{$endpoint->name}': die Verbindung '{$endpoint->connectionId}' gibt es nicht.");
        if ($endpoint->method !== 'GET' && !$this->options->allowWrites) {
            throw new RestSpecException("Endpunkt '{$endpoint->name}': Schreiben über REST ist in dieser Anwendung gesperrt.");
        }
        $as = is_string($config['as'] ?? null) && trim($config['as']) !== '' ? trim($config['as']) : 'api';
        $context = $instance->publicContext();

        $paramConfig = self::map($config['params'] ?? null);
        $params = [];
        foreach ($endpoint->pathParams() as $param) {
            $value = trim($this->renderer->render($paramConfig[$param] ?? '', $context));
            if ($value === '') {
                throw new RestSpecException("Schritt '{$step->name}': der Pfad-Parameter '{$param}' ist leer.");
            }
            $params[$param] = $value;
        }
        $query = [];
        foreach (self::map($config['query'] ?? null) as $key => $template) {
            $value = trim($this->renderer->render($template, $context));
            if ($value !== '') {
                $query[$key] = $value;
            }
        }

        $payload = null;
        if ($endpoint->schema !== null) {
            $mapping = is_array($config['payload'] ?? null) ? $config['payload'] : [];
            $payload = $this->builder->build($endpoint->schema, $mapping, $context, $endpoint->name);
        }

        $result = $this->client->call($connection, $endpoint, $endpoint->url($connection->baseUrl, $params, $query), $payload);
        $ok = $result->status >= 200 && $result->status < 300;
        $data = $ok && $result->body !== '' ? json_decode($result->body, true) : null;

        $out = [$as . 'Status' => $result->status, $as . 'Ok' => $ok];
        foreach ($endpoint->responseFields as $field) {
            $out[$as . '_' . $field['name']] = self::pick($data, $field['path']);
        }

        return ActionResult::of($out);
    }

    /**
     * Wert an einem Punkt-Pfad der Antwort; Ziffern greifen auf Listen zu.
     */
    private static function pick(mixed $data, string $path): mixed
    {
        foreach (explode('.', $path) as $segment) {
            if (!is_array($data) || !array_key_exists($segment, $data)) {
                return null;
            }
            $data = $data[$segment];
        }

        return $data;
    }

    /**
     * @return array<string, string>
     */
    private static function map(mixed $raw): array
    {
        $out = [];
        foreach (is_array($raw) ? $raw : [] as $key => $value) {
            if (is_scalar($value)) {
                $out[(string) $key] = (string) $value;
            }
        }

        return $out;
    }
}
