<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Die Routentabellen der REST-API (`docs/openapi.yaml`). Framework-frei; jeder Adapter
 * trägt sie in sein Routing ein, die Slim-{@see \WorkflowEngine\Http\ApiFactory} ebenso wie
 * eine Laravel-Integration.
 */
final class Routes
{
    /** @var list<array{0: string, 1: string, 2: string}> Methode, Pfad, Aktion */
    public const array INSTANCE = [
        ['POST', '/workflows/{def}/instances', 'start'],
        ['GET', '/instances', 'list'],
        ['GET', '/instances/{id}', 'show'],
        ['GET', '/instances/{id}/current-step', 'currentStep'],
        ['POST', '/instances/{id}/events', 'postEvent'],
        ['POST', '/instances/{id}/back', 'back'],
        ['POST', '/instances/{id}/cancel', 'cancel'],
        ['POST', '/instances/{id}/resume', 'resume'],
        ['GET', '/instances/{id}/history', 'history'],
    ];

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array DEFINITION = [
        ['GET', '/workflows', 'list'],
        ['POST', '/workflows/validate', 'validate'],
        ['GET', '/workflows/{def}', 'get'],
        ['POST', '/workflows/{def}', 'save'],
        ['DELETE', '/workflows/{def}', 'delete'],
        ['POST', '/workflows/{def}/discard-draft', 'discardDraft'],
        ['GET', '/workflows/{def}/versions', 'versions'],
        ['GET', '/workflows/{def}/versions/{version}', 'getVersion'],
        ['DELETE', '/workflows/{def}/versions/{version}', 'deleteVersion'],
    ];

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array CATALOG = [
        ['GET', '/actions', 'actions'],
        ['GET', '/data-models', 'dataModels'],
        ['GET', '/upload-handlers', 'uploadHandlers'],
        ['GET', '/roles', 'roles'],
        ['GET', '/capabilities', 'capabilities'],
        ['GET', '/api-endpoints', 'apiEndpoints'],
    ];

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array TEMPLATE = [
        ['GET', '/templates', 'list'],
        ['GET', '/templates/{id}', 'get'],
        ['POST', '/templates/{id}', 'save'],
        ['DELETE', '/templates/{id}', 'delete'],
        ['GET', '/templates/{id}/usage', 'usage'],
    ];

    /** @var list<array{0: string, 1: string, 2: string}> Pfade unter {@see DATA_SOURCE_PREFIX}, nur Admin */
    public const array DATA_SOURCE = [
        ['GET', '/connections', 'listConnections'],
        ['POST', '/connections', 'createConnection'],
        ['GET', '/connections/{id}', 'getConnection'],
        ['PUT', '/connections/{id}', 'updateConnection'],
        ['DELETE', '/connections/{id}', 'deleteConnection'],
        ['PUT', '/connections/{id}/secret', 'replaceSecret'],
        ['POST', '/connections/{id}/test', 'testConnection'],
        ['GET', '/connections/{id}/usage', 'connectionUsage'],
        ['GET', '/models', 'listModels'],
        ['POST', '/models', 'createModel'],
        ['POST', '/models/sample', 'sample'],
        ['GET', '/models/{name}', 'getModel'],
        ['PUT', '/models/{name}', 'updateModel'],
        ['DELETE', '/models/{name}', 'deleteModel'],
        ['GET', '/models/{name}/usage', 'modelUsage'],
        ['GET', '/endpoints', 'listEndpoints'],
        ['POST', '/endpoints', 'createEndpoint'],
        ['GET', '/endpoints/{name}', 'getEndpoint'],
        ['PUT', '/endpoints/{name}', 'updateEndpoint'],
        ['DELETE', '/endpoints/{name}', 'deleteEndpoint'],
        ['GET', '/triggers', 'listTriggers'],
        ['POST', '/triggers', 'createTrigger'],
        ['GET', '/triggers/{id}', 'getTrigger'],
        ['PUT', '/triggers/{id}', 'updateTrigger'],
        ['DELETE', '/triggers/{id}', 'deleteTrigger'],
        ['POST', '/triggers/{id}/check-now', 'checkTrigger'],
        ['GET', '/audit', 'audit'],
    ];

    public const string DATA_SOURCE_PREFIX = '/data-sources';

    /** @var list<array{0: string, 1: string, 2: string}> Pfade unter {@see PUBLICATION_PREFIX}, nur Admin */
    public const array PUBLICATION = [
        ['GET', '', 'list'],
        ['POST', '', 'create'],
        ['GET', '/{name}', 'get'],
        ['PUT', '/{name}', 'update'],
        ['DELETE', '/{name}', 'delete'],
    ];

    public const string PUBLICATION_PREFIX = '/publications';

    /** @var list<array{0: string, 1: string, 2: string}> Freigaben (ADR 18); welche, entscheidet die Rolle */
    public const array APPROVAL = [
        ['GET', '/approvals', 'list'],
        ['GET', '/approvals/{id}', 'show'],
        ['POST', '/approvals/{id}/approve', 'approve'],
        ['POST', '/approvals/{id}/reject', 'reject'],
    ];

    /** @var list<array{0: string, 1: string, 2: string}> Aufgaben (ADR 26); welche, entscheidet die Rolle */
    public const array TASK = [
        ['GET', '/tasks', 'list'],
        ['GET', '/instances/{id}/tasks', 'ofInstance'],
        ['POST', '/tasks/{id}/complete', 'complete'],
    ];

    /**
     * Was ohne Guard der Host-App auch ohne Admin-Recht geht: an einem Durchlauf teilnehmen und
     * über Freigaben entscheiden, Aufgaben erledigen. Alles andere ist Verwaltung, auch jede neue Route, die hier fehlt
     * (ADR 11, Nachtrag 4.0). `GET /templates/{id}` liefert dann nur Seitenvorlagen.
     *
     * @var list<string> Schlüssel «METHODE /pfad»
     */
    public const array WITHOUT_ADMIN = [
        'POST /workflows/{def}/instances',
        'GET /instances/{id}',
        'GET /instances/{id}/current-step',
        'POST /instances/{id}/events',
        'POST /instances/{id}/back',
        'GET /templates/{id}',
        'GET /approvals',
        'GET /approvals/{id}',
        'POST /approvals/{id}/approve',
        'POST /approvals/{id}/reject',
        'GET /tasks',
        'GET /instances/{id}/tasks',
        'POST /tasks/{id}/complete',
    ];

    private function __construct()
    {
    }

    /**
     * Alle Routen als «METHODE /pfad», z. B. für den Abgleich mit `docs/openapi.yaml`.
     *
     * @return list<string>
     */
    public static function routeList(bool $withDataSources = true, bool $withPublications = true, bool $withApprovals = true, bool $withTasks = true): array
    {
        return array_map(static fn (Route $r): string => $r->key, self::all($withDataSources, $withPublications, $withApprovals, $withTasks));
    }

    /**
     * @return list<Route>
     */
    public static function all(bool $withDataSources = true, bool $withPublications = true, bool $withApprovals = true, bool $withTasks = true): array
    {
        $routes = [];
        foreach ([self::INSTANCE, self::DEFINITION, self::CATALOG, self::TEMPLATE] as $table) {
            foreach ($table as [$method, $path]) {
                $routes[] = new Route($method, $path);
            }
        }
        if ($withDataSources) {
            foreach (self::DATA_SOURCE as [$method, $path]) {
                $routes[] = new Route($method, self::DATA_SOURCE_PREFIX . $path, true);
            }
        }
        if ($withPublications) {
            foreach (self::PUBLICATION as [$method, $path]) {
                $routes[] = new Route($method, self::PUBLICATION_PREFIX . $path, true);
            }
        }

        foreach ([[$withApprovals, self::APPROVAL], [$withTasks, self::TASK]] as [$with, $table]) {
            foreach ($with ? $table : [] as [$method, $path]) {
                $routes[] = new Route($method, $path);
            }
        }

        return $routes;
    }
}
