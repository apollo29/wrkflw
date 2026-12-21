<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Api\Access;

/**
 * Wer fragt an, und was darf die Person (F-104)? Anmeldung und Rechte bleiben bei der
 * Host-App (ADR 11). Port des PSR-7-Adapters ({@see ApiFactory}); Hosts ohne PSR-7, etwa
 * Laravel, ermitteln den {@see Access} selbst und geben ihn im
 * {@see \WorkflowEngine\Api\ApiRequest} mit (ADR 16).
 */
interface AccessResolverInterface
{
    /** null = nicht angemeldet (401). */
    public function resolve(ServerRequestInterface $request): ?Access;
}
