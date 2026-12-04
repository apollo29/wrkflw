<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/** Die öffentliche Adresse ist ausgeschaltet oder abgelaufen. */
final class PublicationClosedException extends WorkflowException
{
    public static function for(string $name): self
    {
        return new self("Die Adresse '{$name}' ist nicht aktiv.");
    }
}
