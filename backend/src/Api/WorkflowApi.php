<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

use WorkflowEngine\Api\Handler\ApprovalHandler;
use WorkflowEngine\Api\Handler\CatalogHandler;
use WorkflowEngine\Api\Handler\DataSourceHandler;
use WorkflowEngine\Api\Handler\DefinitionHandler;
use WorkflowEngine\Api\Handler\InstanceHandler;
use WorkflowEngine\Api\Handler\PublicationHandler;
use WorkflowEngine\Api\Handler\TaskHandler;
use WorkflowEngine\Api\Handler\TemplateHandler;

/**
 * Die REST-API ohne Framework (#42, ADR 16): Ein Adapter trägt {@see routes()} in sein
 * Routing ein und ruft je Anfrage {@see handle()} mit dem Routen-Schlüssel und einem
 * {@see ApiRequest} auf. Heraus kommt ein {@see ApiResult} oder ein {@see ApiError}; der
 * Adapter schreibt beides nur noch als JSON.
 *
 * Hier und nicht im Adapter liegen: der Zugriff (401 ohne Anmeldung, 403 ohne Admin-Recht
 * in Datenquellen und Veröffentlichungen, 403 vom Guard der Host-App), die Prüfung der
 * Eingaben und das Fehlerformat (ADR 11). Ohne Guard verlangt die ganze Verwaltung das
 * Admin-Recht; offen bleibt nur {@see Routes::WITHOUT_ADMIN}. Die Engine selbst kennt weder diese Schicht noch
 * ein Framework (ADR 1).
 */
final class WorkflowApi
{
    /** @var array<string, array{route: Route, handler: object, action: string, adminMessage: string|null}> */
    private array $table = [];

    /**
     * @param (\Closure(string, Access): bool)|null $guard Rollen der Host-App je Route; bekommt
     *                                                     den Schlüssel, z. B. «POST /instances/{id}/events», und den Zugriff;
     *                                                     `false` heisst 403. Er entscheidet dann allein, ausser in
     *                                                     Datenquellen und Veröffentlichungen
     * @param (\Closure(\Throwable): void)|null $report bekommt jede Ausnahme, die zu 500 wird, etwa für
     *                                                     das Log der Host-App; die Antwort nennt sie nicht
     */
    public function __construct(
        private readonly ApiServices $services,
        private readonly ?\Closure $guard = null,
        private readonly ?\Closure $report = null,
    ) {
        $this->add(Routes::INSTANCE, '', new InstanceHandler($services), null);
        $this->add(Routes::DEFINITION, '', new DefinitionHandler($services), null);
        $this->add(Routes::CATALOG, '', new CatalogHandler($services), null);
        $this->add(Routes::TEMPLATE, '', new TemplateHandler($services, pagesOnly: $guard === null), null);
        if ($services->dataSources !== null) {
            $this->add(Routes::DATA_SOURCE, Routes::DATA_SOURCE_PREFIX, new DataSourceHandler($services->dataSources), 'Für Datenquellen ist das Admin-Recht nötig.');
        }
        if ($services->publications !== null) {
            $this->add(Routes::PUBLICATION, Routes::PUBLICATION_PREFIX, new PublicationHandler($services->publications), 'Für Veröffentlichungen ist das Admin-Recht nötig.');
        }
        if ($services->engine->approvals() !== null) {
            $this->add(Routes::APPROVAL, '', new ApprovalHandler($services, $services->engine->approvals()), null);
        }
        if ($services->engine->tasks() !== null) {
            $this->add(Routes::TASK, '', new TaskHandler($services, $services->engine->tasks()), null);
        }
    }

    public function services(): ApiServices
    {
        return $this->services;
    }

    /**
     * Die Routen, die mit diesen Diensten bestehen: ohne Datenquellen fehlen
     * `/data-sources/*`, ohne Veröffentlichungen `/publications/*`, ohne Freigaben in der
     * Engine `/approvals*`, ohne Aufgaben `/tasks*` und `/instances/{id}/tasks`.
     *
     * @return list<Route>
     */
    public function routes(): array
    {
        return array_values(array_map(static fn (array $entry): Route => $entry['route'], $this->table));
    }

    /**
     * Beantwortet eine Anfrage. Wirft nicht: jede Ausnahme wird zum {@see ApiError}, unbekannte
     * mit 500 und ohne Einzelheiten.
     *
     * @param string $route Schlüssel «METHODE /pfad» aus {@see routes()}
     */
    public function handle(string $route, ApiRequest $request): ApiResult|ApiError
    {
        $entry = $this->table[$route] ?? null;
        if ($entry === null) {
            return ApiError::notFound();
        }
        $access = $request->access;
        if ($access === null) {
            return ApiError::unauthorized();
        }
        if ($entry['adminMessage'] !== null && !$access->admin) {
            return ApiError::forbidden($entry['adminMessage']);
        }
        $allowed = $this->guard !== null
            ? ($this->guard)($route, $access)
            : $access->admin || in_array($route, Routes::WITHOUT_ADMIN, true);
        if (!$allowed) {
            return ApiError::forbidden();
        }

        $handler = [$entry['handler'], $entry['action']];
        assert(is_callable($handler));
        try {
            $this->checkBody($route, $entry['handler'], $request);
            $result = $handler($request);
        } catch (\Throwable $e) {
            $error = ApiError::fromThrowable($e);
            if ($error->status === 500 && $this->report !== null) {
                ($this->report)($e);
            }

            return $error;
        }

        return $result instanceof ApiResult ? $result : ApiError::fromThrowable(new \LogicException("Handler für '{$route}' lieferte kein ApiResult."));
    }

    /** Erst nach dem Zugriff: Wer nicht darf, erfährt das und nichts über den Body. */
    private function checkBody(string $route, object $handler, ApiRequest $request): void
    {
        $shape = BodyFields::of($route);
        if ($shape === null) {
            return;
        }
        $errors = $request->bodyError === null ? $shape->errors($request->body) : [];
        if ($request->bodyError === null && $errors === []) {
            return;
        }
        if ($handler instanceof ApprovalHandler) {
            $handler->assertMayDecide($request); // hier prüft sonst erst die Engine das Recht
        }
        if ($handler instanceof TaskHandler) {
            $handler->assertMayComplete($request);
        }

        throw $request->bodyError !== null
            ? new RequestValidationException($request->bodyError->message())
            : new RequestValidationException(implode(' ', array_merge(...array_values($errors))), $errors);
    }

    /**
     * @param list<array{0: string, 1: string, 2: string}> $routes
     */
    private function add(array $routes, string $prefix, object $handler, ?string $adminMessage): void
    {
        foreach ($routes as [$method, $path, $action]) {
            $route = new Route($method, $prefix . $path, $adminMessage !== null);
            $this->table[$route->key] = ['route' => $route, 'handler' => $handler, 'action' => $action, 'adminMessage' => $adminMessage];
        }
    }
}
