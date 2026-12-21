<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiResult;

/**
 * Schreibt Ergebnisse der Anwendungsschicht in eine PSR-7-Antwort.
 *
 * @internal
 */
final class JsonIo
{
    private function __construct()
    {
    }

    public static function write(ResponseInterface $response, ApiResult|ApiError $out): ResponseInterface
    {
        $result = $out instanceof ApiError ? $out->toResult() : $out;
        foreach ($result->headers as $name => $value) {
            $response = $response->withHeader($name, $value);
        }
        if ($result->payload === null) {
            return $response->withStatus($result->status);
        }
        $response->getBody()->write(json_encode($result->payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES | JSON_THROW_ON_ERROR));

        return $response->withHeader('Content-Type', 'application/json')->withStatus($result->status);
    }
}
