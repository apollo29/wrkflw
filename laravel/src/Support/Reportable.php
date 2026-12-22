<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Support;

use Illuminate\Database\QueryException;

/**
 * Was ins Log der App darf: Laravel schreibt in die Meldung eines Datenbankfehlers alle Werte
 * der Abfrage, hier also Angaben aus Formularen. Die Ursache darunter nennt sie nicht.
 *
 * @internal
 */
final class Reportable
{
    public static function of(\Throwable $e): \Throwable
    {
        return $e instanceof QueryException ? $e->getPrevious() ?? $e : $e;
    }
}
