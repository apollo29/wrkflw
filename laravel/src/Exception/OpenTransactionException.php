<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Exception;

use WorkflowEngine\Exception\WorkflowException;

/**
 * Die Host-App ändert einen Durchlauf in ihrer offenen Transaktion. Mails und API-Aufrufe gingen
 * dann vor dem Commit hinaus und liessen sich nicht zurückrollen, oder eingereihte Mails gingen bei
 * einem Rollback verloren (ADR 20).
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

    /** Die Transaktion ist auf der Verbindung offen, in der die Queue ihre Jobs ablegt. */
    public static function onQueue(string $method, string $connection): self
    {
        return new self(
            "WorkflowEngine::{$method}() läuft nicht, solange auf der Verbindung '{$connection}' eine Transaktion offen ist: "
            . 'Dort liegen die Jobs der Queue, und ein Rollback nähme eingereihte Mails still mit. '
            . ($method === 'start'
                ? 'Den Start teilen, mit prepareStart() jetzt und continueStart() in DB::afterCommit(), '
                : "Nach dem Commit aufrufen, etwa mit DB::afterCommit(fn () => \$engine->{$method}(…)), ")
            . 'oder der Queue eine eigene Datenbankverbindung geben.',
        );
    }
}
