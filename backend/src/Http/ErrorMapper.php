<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Slim\Exception\HttpException;
use Slim\Exception\HttpMethodNotAllowedException;
use Slim\Exception\HttpNotFoundException;
use WorkflowEngine\Api\ApiError;

/**
 * Fehler im Slim-Adapter im Format `{error: {code, message, details?}}` (ADR 11). Die
 * Fehler der Engine übersetzt {@see ApiError::fromThrowable()}; hier kommen nur die des
 * Routings dazu (404, 405 und andere HTTP-Fehler von Slim).
 */
final class ErrorMapper
{
    private function __construct()
    {
    }

    public static function toError(\Throwable $e): ApiError
    {
        return match (true) {
            $e instanceof HttpNotFoundException => ApiError::notFound(),
            $e instanceof HttpMethodNotAllowedException => ApiError::methodNotAllowed($e->getAllowedMethods()),
            $e instanceof HttpException => new ApiError($e->getCode() >= 400 && $e->getCode() < 500 ? $e->getCode() : 400, 'http_error', $e->getMessage()),
            default => ApiError::fromThrowable($e),
        };
    }

    public static function respond(\Throwable $e, ResponseInterface $response): ResponseInterface
    {
        return JsonIo::write($response, self::toError($e));
    }
}
