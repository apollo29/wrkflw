<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\DataSources;
use WorkflowEngine\Api\Publications;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Contracts\UploadHandler;
use WorkflowEngine\Contracts\UploadHandlerCatalogInterface;
use WorkflowEngine\Model\DataCatalog;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Publication\PublicationAdmin;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\DataSourceAdmin;
use WorkflowEngine\Rest\RestDataModelSource;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Rest\RestPersistence;
use WorkflowEngine\Security\SafeHttpClient;
use WorkflowEngine\Security\UrlGuard;

/**
 * Die Anwendungsschicht der API ohne Framework (ADR 16): dieselben Dienste wie in
 * {@see ApiHarness}, aber ohne Slim und ohne PSR-7. Läuft auch, wenn `slim/*` fehlt.
 */
final class CoreApiHarness
{
    public readonly EngineHarness $h;

    public readonly InMemoryDataSourceStore $store;

    public readonly InMemoryPublicationRepository $publications;

    /** @var list<MockResponse> Antworten des externen REST-Systems */
    public array $responses = [];

    public readonly ApiServices $services;

    public function __construct(bool $withDataSources = true, bool $withPublications = true, bool $withApprovals = true, bool $withTasks = true)
    {
        $this->h = new EngineHarness(withApprovals: $withApprovals, withTasks: $withTasks);
        $this->h->addModel(Models::antrag());
        $this->store = new InMemoryDataSourceStore();
        $this->publications = new InMemoryPublicationRepository();

        $options = new RestOptions();
        $resolver = new FakeResolver(['api.example.org' => ['93.184.216.34'], 'intern.example.org' => ['10.0.0.2']]);
        $http = new SafeHttpClient(
            new MockHttpClient(fn (): MockResponse => array_shift($this->responses) ?? new MockResponse('', ['http_code' => 500])),
            new UrlGuard($resolver),
            $options,
        );
        $registry = new DataModelRegistry([$this->h->models, new RestDataModelSource($this->store, $options)]);
        $gateway = new DataGateway($registry, new PersistenceRegistry([
            'db' => $this->h->storage,
            'rest' => new RestPersistence($http, $this->store, $this->store, RestFixtures::secrets(), $options),
        ]));
        $admin = new DataSourceAdmin(
            $this->store,
            $this->store,
            $this->store,
            $this->store,
            RestFixtures::secrets(),
            new UrlGuard($resolver),
            $http,
            $registry,
            $gateway,
            $this->h->repo,
            $this->h->repo,
            $options,
            $this->h->clock,
            endpoints: $this->store,
        );

        $this->services = new ApiServices(
            engine: $this->h->engine,
            workflows: $this->h->repo,
            definitions: $this->h->repo,
            instances: $this->h->repo,
            templates: $this->h->templates,
            validator: $this->h->validator,
            actions: $this->h->actions,
            catalog: new DataCatalog($registry),
            uploadHandlers: new class () implements UploadHandlerCatalogInterface {
                public function handlers(): array
                {
                    return [new UploadHandler('pdf_max_5mb', 'PDF bis 5 MB', 'Nur PDF-Dateien bis 5 MB.')];
                }
            },
            dataSources: $withDataSources ? new DataSources($admin, $this->store, $this->store, $this->store, $this->store, $this->store) : null,
            publications: $withPublications
                ? new Publications(new PublicationAdmin($this->publications, $this->h->repo), $this->publications, 'https://coach.example.org/w/')
                : null,
        );
    }

    /** Zugriff wie über `X-Test-User` in {@see ApiHarness}: `admin`, `user`, `''` (anonym) oder eine Actor-ID. */
    public static function access(string $user): ?Access
    {
        return match ($user) {
            'admin' => new Access(new Actor('u-1', 'Admin Muster'), true),
            'user' => new Access(new Actor('u-2', 'Nutzer Muster'), false),
            '' => null,
            // Jede andere ID: eine Person ohne Admin-Recht (Freigaben, Rollen aus FakeApprovers).
            default => new Access(new Actor($user, ucfirst($user)), false),
        };
    }

    /**
     * Eine Anfrage an die Anwendungsschicht, wie sie ein Adapter (Slim, Laravel) stellt.
     *
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     * @param array<string, mixed>  $query
     * @param (\Closure(string, Access): bool)|null $guard
     */
    public function handle(
        string $route,
        array $args = [],
        array $body = [],
        string $user = 'admin',
        array $query = [],
        ?string $idempotencyKey = null,
        ?\Closure $guard = null,
    ): ApiResult|ApiError {
        $api = new WorkflowApi($this->services, $guard);

        return $api->handle($route, new ApiRequest(self::access($user), $args, $query, $body, $idempotencyKey));
    }
}
