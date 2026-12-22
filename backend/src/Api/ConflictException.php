<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

use WorkflowEngine\Exception\WorkflowException;

/** Die Anfrage passt nicht zum aktuellen Stand (409), z. B. ID schon vergeben. */
final class ConflictException extends WorkflowException
{
    /**
     * @param array<string, mixed>|null $details
     */
    public function __construct(string $message, public readonly string $errorCode = 'conflict', public readonly ?array $details = null)
    {
        parent::__construct($message);
    }
}
