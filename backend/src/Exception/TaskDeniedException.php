<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/** Diese Person darf diese Aufgabe nicht erledigen: Ihr fehlt die Rolle. */
final class TaskDeniedException extends WorkflowException
{
    public function __construct()
    {
        parent::__construct('Diese Aufgabe erledigt nur, wer ihre Rolle hat.');
    }
}
