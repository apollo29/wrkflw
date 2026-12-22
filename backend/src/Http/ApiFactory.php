<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\App;
use Slim\Factory\AppFactory;
use Slim\Interfaces\RouteCollectorProxyInterface;
use Slim\Middleware\BodyParsingMiddleware;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\Routes;
use WorkflowEngine\Api\WorkflowApi;

/**
 * Slim-Adapter der REST-API (ADR 16): trägt die Routen der framework-freien
 * {@see WorkflowApi} in eine Slim-Anwendung ein. Zugriff, Prüfung der Eingaben und das
 * Fehlerformat (ADR 11) liegen in der Anwendungsschicht; hier wird nur übersetzt
 * ({@see RouteAction}), dazu Body-Parsing und die Fehler des Routings (404, 405).
 *
 * Braucht `slim/slim` und `slim/psr7`; beide stehen seit 4.0 nur unter `suggest`.
 *
 * Die Host-App muss einen {@see AccessResolverInterface} angeben; für Entwicklung und Demo
 * gibt es {@see OpenAccessResolver}, ausdrücklich.
 */
final class ApiFactory
{
    /** @var list<array{0: string, 1: string, 2: string}> Methode, Pfad, Aktion */
    public const array INSTANCE_ROUTES = Routes::INSTANCE;

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array DEFINITION_ROUTES = Routes::DEFINITION;

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array CATALOG_ROUTES = Routes::CATALOG;

    /** @var list<array{0: string, 1: string, 2: string}> */
    public const array TEMPLATE_ROUTES = Routes::TEMPLATE;

    /** @var list<array{0: string, 1: string, 2: string}> Pfade unter `/data-sources`, nur Admin */
    public const array DATA_SOURCE_ROUTES = Routes::DATA_SOURCE;

    public const string DATA_SOURCE_PREFIX = Routes::DATA_SOURCE_PREFIX;

    /** @var list<array{0: string, 1: string, 2: string}> Pfade unter `/publications`, nur Admin */
    public const array PUBLICATION_ROUTES = Routes::PUBLICATION;

    public const string PUBLICATION_PREFIX = Routes::PUBLICATION_PREFIX;

    /** @var list<array{0: string, 1: string, 2: string}> Freigaben, nur wenn die Engine welche kennt */
    public const array APPROVAL_ROUTES = Routes::APPROVAL;

    /**
     * Eine eigene Slim-Anwendung. Ohne Guard verlangt die Verwaltung das Admin-Recht
     * ({@see Routes::WITHOUT_ADMIN}); mit Guard entscheidet er wie bei {@see mount()}.
     *
     * @param (\Closure(string, Access): bool)|null $guard
     *
     * @return App<\Psr\Container\ContainerInterface|null>
     */
    public static function create(ApiServices $services, AccessResolverInterface $access, ?\Closure $guard = null): App
    {
        $app = AppFactory::create();
        $responses = $app->getResponseFactory();
        self::mapAll($app, new WorkflowApi($services, $guard), $access);

        $app->addBodyParsingMiddleware();
        $app->addRoutingMiddleware();
        $app->addErrorMiddleware(false, false, false)->setDefaultErrorHandler(
            static fn (ServerRequestInterface $request, \Throwable $e): ResponseInterface => ErrorMapper::respond($e, $responses->createResponse()),
        );

        return $app;
    }

    /**
     * Hängt die API als Gruppe in eine bestehende Slim-Anwendung der Host-App, z. B. unter
     * `/api/v1/wf` neben deren eigenen Routen (ADR 11, Nachtrag 3.1).
     *
     * Zugriff, Body-Parsing und das Fehlerformat gelten nur in dieser Gruppe; die
     * Routing-Middleware stellt die Host-App. Der Guard entscheidet nach dem Zugriff je
     * Route, etwa nach Rollen der Host-App; er bekommt den Schlüssel aus {@see routeList()}
     * («POST /instances/{id}/events») und den Zugriff. `false` heisst 403. Ohne Guard verlangt
     * die Verwaltung das Admin-Recht ({@see Routes::WITHOUT_ADMIN}).
     *
     * @param RouteCollectorProxyInterface<\Psr\Container\ContainerInterface|null> $parent
     * @param (\Closure(string, Access): bool)|null                                    $guard
     */
    public static function mount(
        RouteCollectorProxyInterface $parent,
        string $prefix,
        ApiServices $services,
        AccessResolverInterface $access,
        ?\Closure $guard = null,
    ): void {
        $api = new WorkflowApi($services, $guard);
        // Als Objekt, nicht als Closure: Slim bindet Gruppen-Closures an den Container
        // der Host-App, und eine aus statischem Kontext liesse sich nicht binden.
        $parent->group($prefix, new RouteGroup(static function (RouteCollectorProxyInterface $group) use ($api, $access): void {
            self::mapAll($group, $api, $access);
        }))
            ->add(new BodyParsingMiddleware())
            ->add(new ErrorBoundaryMiddleware($parent->getResponseFactory()));
    }

    /**
     * Alle Routen als «METHODE /pfad», z. B. für den Abgleich mit `docs/openapi.yaml`.
     *
     * @return list<string>
     */
    public static function routeList(bool $withDataSources = true, bool $withPublications = true, bool $withApprovals = true, bool $withTasks = true): array
    {
        return Routes::routeList($withDataSources, $withPublications, $withApprovals, $withTasks);
    }

    /**
     * @param RouteCollectorProxyInterface<\Psr\Container\ContainerInterface|null> $collector
     */
    private static function mapAll(RouteCollectorProxyInterface $collector, WorkflowApi $api, AccessResolverInterface $access): void
    {
        foreach ($api->routes() as $route) {
            $collector->map([$route->method], $route->path, new RouteAction($api, $route, $access));
        }
    }
}
