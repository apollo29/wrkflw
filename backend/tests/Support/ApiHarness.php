<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use Slim\App;
use Slim\Psr7\Factory\ServerRequestFactory;
use Symfony\Component\HttpClient\Response\MockResponse;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Contracts\AccessResolverInterface;
use WorkflowEngine\Http\Access;
use WorkflowEngine\Http\ApiFactory;
use WorkflowEngine\Rest\Actor;

/**
 * Die API auf In-Memory-Fakes. Anfragen tragen `X-Test-User` (`admin` oder `user`);
 * ohne diesen Header gilt man als nicht angemeldet.
 */
final class ApiHarness
{
    public readonly EngineHarness $h;

    public readonly InMemoryDataSourceStore $store;

    public readonly InMemoryPublicationRepository $publications;

    /** @var list<MockResponse> Antworten des externen REST-Systems */
    public array $responses = [];

    /** @var App<\Psr\Container\ContainerInterface|null> */
    public readonly App $app;

    /** Für Tests, die die API selbst einhängen ({@see ApiFactory::mount()}). */
    public readonly ApiServices $services;

    /** Test-Zugriff über den Header `X-Test-User` (admin, user). */
    public readonly AccessResolverInterface $access;

    public function __construct(bool $withDataSources = true, bool $withPublications = true)
    {
        // Die Dienste baut die Anwendungsschicht ohne Slim (ADR 16); hier kommt nur der
        // Slim-Adapter dazu.
        $core = new CoreApiHarness($withDataSources, $withPublications);
        $this->h = $core->h;
        $this->store = $core->store;
        $this->publications = $core->publications;
        $this->responses = &$core->responses;
        $this->services = $core->services;
        // Bewusst über die 3.x-Namen (Contracts\AccessResolverInterface, Http\Access): Resolver
        // aus 3.x laufen in 4.0 unverändert (Migrationsleitfaden).
        $this->access = new class () implements AccessResolverInterface {
            public function resolve(ServerRequestInterface $request): ?Access
            {
                return match ($request->getHeaderLine('X-Test-User')) {
                    'admin' => new Access(new Actor('u-1', 'Admin Muster'), true),
                    'user' => new Access(new Actor('u-2', 'Nutzer Muster'), false),
                    default => null,
                };
            }
        };
        $this->app = ApiFactory::create($this->services, $this->access);
    }

    /**
     * @param array<string, mixed>|null $body
     * @param array<string, string>     $headers
     */
    public function send(string $method, string $path, ?array $body = null, string $user = 'admin', array $headers = []): ResponseInterface
    {
        [$path, $query] = array_pad(explode('?', $path, 2), 2, '');
        $request = (new ServerRequestFactory())->createServerRequest($method, $path);
        if ($query !== '') {
            parse_str($query, $params);
            $request = $request->withQueryParams($params);
        }
        if ($user !== '') {
            $request = $request->withHeader('X-Test-User', $user);
        }
        foreach ($headers as $name => $value) {
            $request = $request->withHeader($name, $value);
        }
        if ($body !== null) {
            $request = $request->withHeader('Content-Type', 'application/json')->withParsedBody($body);
        }

        return $this->app->handle($request);
    }

    /**
     * @return array<mixed>
     */
    public static function json(ResponseInterface $response): array
    {
        $data = json_decode((string) $response->getBody(), true, 512, JSON_THROW_ON_ERROR);

        return is_array($data) ? $data : throw new \LogicException('Keine JSON-Antwort: ' . $response->getBody());
    }

    /** Wert in einer JSON-Antwort über einen Pfad wie `error.code` oder `instances.0.id`. */
    public static function at(ResponseInterface $response, string $path): mixed
    {
        $data = self::json($response);
        foreach (explode('.', $path) as $segment) {
            if (!is_array($data) || !array_key_exists($segment, $data)) {
                return null;
            }
            $data = $data[$segment];
        }

        return $data;
    }

    public static function str(ResponseInterface $response, string $path): string
    {
        $value = self::at($response, $path);

        return is_scalar($value) ? (string) $value : throw new \LogicException("Kein Text unter '{$path}'.");
    }

    /**
     * @return list<mixed>
     */
    public static function column(ResponseInterface $response, string $listPath, string $key): array
    {
        $list = self::at($response, $listPath);

        return is_array($list) ? array_values(array_map(static fn (mixed $row): mixed => is_array($row) ? ($row[$key] ?? null) : null, $list)) : [];
    }
}
