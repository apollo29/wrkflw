<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

/**
 * Laravel-Ereignis: Eine Mail aus einem Ablauf ist endgültig gescheitert, nach allen Versuchen
 * der Queue. Der Durchlauf ist unterdessen weitergegangen. Die Host-App entscheidet, wer davon
 * erfährt; der Job liegt wie üblich in `failed_jobs` und lässt sich mit `queue:retry` wiederholen.
 *
 * Betreff und Inhalt fehlen mit Absicht, sie können einen Bestätigungscode enthalten.
 */
final readonly class WorkflowMailFailed
{
    /**
     * @param list<string> $recipients alle Adressen, auch CC und BCC
     */
    public function __construct(public array $recipients, public \Throwable $exception)
    {
    }
}
