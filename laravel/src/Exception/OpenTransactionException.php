<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Exception;

use WorkflowEngine\Exception\WorkflowException;

/**
 * Die Host-App ändert einen Durchlauf in ihrer offenen Transaktion. Mails und API-Aufrufe gingen
 * dann vor dem Commit hinaus und liessen sich nicht zurückrollen (ADR 20).
 */
final class OpenTransactionException extends WorkflowException
{
    public static function during(string $method): self
    {
        return new self(
            "WorkflowEngine::{$method}() läuft nicht in einer offenen Transaktion: Mails und API-Aufrufe gingen vor dem Commit hinaus. "
            . "Nach dem Commit aufrufen, etwa mit DB::afterCommit(fn () => \$engine->{$method}(…)).",
        );
    }
}
