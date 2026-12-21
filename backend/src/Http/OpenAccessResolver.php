<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Rest\Actor;

/**
 * Jede Anfrage ist erlaubt, als anonymer Admin. Nur für Entwicklung und Demo; die Host-App
 * muss das ausdrücklich so einbauen.
 *
 * Implementiert den Port unter dem 3.x-Namen, damit Typangaben der Host-App weiter passen
 * (bis 5.0).
 */
final readonly class OpenAccessResolver implements \WorkflowEngine\Contracts\AccessResolverInterface
{
    public function resolve(ServerRequestInterface $request): Access
    {
        return new Access(new Actor('anonym', 'Ohne Anmeldung'), true);
    }
}
