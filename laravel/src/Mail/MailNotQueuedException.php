<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

use WorkflowEngine\Exception\WorkflowException;

/**
 * Die Queue nimmt die Mail nicht an; die Engine versucht es später nochmals. Die Meldung steht am
 * Durchlauf und nennt darum nur die Art des Fehlers: Laravel nennt sonst Server, Datenbank und Job.
 */
final class MailNotQueuedException extends WorkflowException
{
    public static function because(\Throwable $e): self
    {
        return new self('Die E-Mail liess sich nicht in die Queue einreihen (' . new \ReflectionClass($e)->getShortName() . ').', 0, $e);
    }
}
