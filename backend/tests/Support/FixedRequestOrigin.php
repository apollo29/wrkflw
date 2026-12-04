<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\RequestOriginInterface;

/** Absender der laufenden Anfrage, im Test frei setzbar. */
final class FixedRequestOrigin implements RequestOriginInterface
{
    public function __construct(public string $requester = '')
    {
    }

    public function requester(): string
    {
        return $this->requester;
    }
}
