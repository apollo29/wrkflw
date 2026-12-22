<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\Route;
use WorkflowEngine\Api\WorkflowApi;

/**
 * Eine Route im Slim-Adapter: übersetzt PSR-7 in ein {@see ApiRequest}, ruft die
 * framework-freie {@see WorkflowApi} und schreibt deren Ergebnis zurück. Keine eigene Logik
 * (ADR 16).
 *
 * @internal
 */
final readonly class RouteAction
{
    public function __construct(
        private WorkflowApi $api,
        private Route $route,
        private AccessResolverInterface $access,
    ) {
    }

    /**
     * @param array<string, string> $args
     */
    public function __invoke(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $key = $request->getHeaderLine('Idempotency-Key');
        $input = new ApiRequest(
            $this->access->resolve($request),
            $args,
            $request->getQueryParams(),
            JsonIo::readBody($request),
            $key !== '' ? $key : null,
        );

        return JsonIo::write($response, $this->api->handle($this->route->key, $input));
    }
}
