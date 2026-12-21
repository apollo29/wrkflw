<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

/**
 * @deprecated seit 4.0, entfällt in 5.0: {@see \WorkflowEngine\Api\DataSources} verwenden. Die
 * Klasse gehört zur framework-freien Anwendungsschicht (ADR 16); dieser Name bleibt nur,
 * damit Host-Apps aus 3.x unverändert laufen.
 */
final readonly class DataSources extends \WorkflowEngine\Api\DataSources
{
}
