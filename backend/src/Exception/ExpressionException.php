<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/** Ein Ausdruck (Bedingung, Zeitangabe) ist ungültig oder liess sich nicht auswerten. */
final class ExpressionException extends WorkflowException
{
    /** Der Ausdruck selbst ist ungültig: Die Meldung hängt nur an der Definition, nicht an den Daten. */
    private bool $invalid = false;

    public static function invalid(string $message, ?\Throwable $previous = null): self
    {
        $e = new self($message, 0, $previous);
        $e->invalid = true;

        return $e;
    }

    /**
     * Für Verlauf und Fehlertext: wo es geschah und was nicht ging, ohne Daten. Bei einem ungültigen Ausdruck
     * steht der Grund da, sonst die Art des Fehlers; der Fehler selbst hängt als Ursache an.
     *
     * @param string $where etwa «Schritt 'pruefen'»
     * @param string $what  etwa «Die Bedingung»
     */
    public static function at(string $where, string $what, \Throwable $e): self
    {
        if ($e instanceof self && $e->invalid) {
            return self::invalid("{$where}: {$what} lässt sich nicht auswerten. {$e->getMessage()}", $e);
        }
        $cause = $e instanceof self ? $e->getPrevious() : $e;
        $kind = $cause === null ? '' : ' (' . basename(str_replace('\\', '/', get_debug_type($cause))) . ')';

        return new self("{$where}: {$what} lässt sich nicht auswerten{$kind}.", 0, $e);
    }
}
