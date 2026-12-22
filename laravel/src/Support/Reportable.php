<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Support;

use WorkflowEngine\Exception\DatabaseFailure;

/**
 * Was ins Log der App darf: Die Meldung eines Datenbankfehlers nennt Werte der Abfrage, hier
 * also Angaben aus Formularen, und auch jene des Treibers darunter.
 *
 * @internal
 */
final class Reportable
{
    public static function of(\Throwable $e): \Throwable
    {
        return DatabaseFailure::of($e);
    }
}
