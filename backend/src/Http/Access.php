<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

/**
 * @deprecated seit 4.0, entfällt in 5.0: {@see \WorkflowEngine\Api\Access} verwenden. Der
 * Zugriff gehört zur framework-freien Anwendungsschicht (ADR 16); dieser Name bleibt nur,
 * damit Resolver und Guards aus 3.x unverändert laufen.
 */
final readonly class Access extends \WorkflowEngine\Api\Access
{
    /** Request-Attribut aus 3.x; der Adapter setzt es nicht mehr. */
    public const string ATTRIBUTE = 'wf.access';
}
