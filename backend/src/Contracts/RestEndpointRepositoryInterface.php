<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Rest\RestEndpoint;

/** Ablage der Endpunkte für den Schritt «API-Aufruf». Nicht versioniert (ADR 14). */
interface RestEndpointRepositoryInterface
{
    public function findEndpoint(string $name): ?RestEndpoint;

    /**
     * @return list<RestEndpoint>
     */
    public function allEndpoints(): array;

    public function saveEndpoint(RestEndpoint $endpoint): void;

    public function deleteEndpoint(string $name): void;
}
