<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\BodyError;

/**
 * Liest den Body einer PSR-7-Anfrage und schreibt Ergebnisse der Anwendungsschicht in eine Antwort.
 *
 * @internal
 */
final class JsonIo
{
    private function __construct()
    {
    }

    /**
     * Aus dem rohen Body, denn Slims Body-Parser macht aus unlesbarem JSON still nichts. Hat der Host
     * den Body schon gelesen (`withParsedBody()`), gilt sein Ergebnis.
     */
    public static function readBody(ServerRequestInterface $request): mixed
    {
        $raw = (string) $request->getBody();
        $parsed = $request->getParsedBody();
        $type = $request->getHeaderLine('Content-Type');
        // Felder eines Formulars liest PHP selbst; sie zählen nie als Body der API.
        if (is_array($parsed) && $parsed !== [] && !str_contains(strtolower($type), 'form')) {
            return $parsed;
        }
        if (is_object($parsed) && $raw === '') {
            return BodyError::Unreadable;
        }

        return ApiRequest::decodeBody($raw, $type, $parsed !== null && $parsed !== [] || $request->getUploadedFiles() !== []);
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
