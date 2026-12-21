<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * @deprecated seit 4.0, entfällt in 5.0: {@see \WorkflowEngine\Http\AccessResolverInterface}
 * verwenden. Der Port hängt an PSR-7 und gehört deshalb zum HTTP-Adapter, nicht zum Kern
 * (ADR 16). Resolver aus 3.x laufen über diesen Namen unverändert weiter.
 */
interface AccessResolverInterface extends \WorkflowEngine\Http\AccessResolverInterface
{
}
