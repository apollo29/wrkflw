<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

use WorkflowEngine\Contracts\SubjectMoverInterface;

/** Durchläufe liessen sich nicht auf ein anderes Subjekt umhängen. Die Meldung nennt keine ID. */
final class SubjectMoveException extends WorkflowException
{
    public static function unsupported(object $storage): self
    {
        return new self(sprintf(
            "Die Ablage '%s' kann Durchläufe nicht umhängen: sie erfüllt %s nicht. Es wurde nichts geändert.",
            get_debug_type($storage),
            SubjectMoverInterface::class,
        ));
    }

    public static function emptySource(): self
    {
        return new self('Die ID des bisherigen Subjekts fehlt.');
    }

    public static function emptyTarget(): self
    {
        return new self('Beim Ziel fehlt die ID des Subjekts.');
    }

    public static function sameSubject(): self
    {
        return new self('Bisheriges und neues Subjekt sind dasselbe.');
    }

    /** @param string $what «ID» oder «Typ» */
    public static function tooLong(string $what, int $max): self
    {
        return new self("Beim Ziel ist die Angabe «{$what}» zu lang: höchstens {$max} Zeichen. Es wurde nichts geändert.");
    }

    public static function stillStarting(): self
    {
        return new self('Zum bisherigen Subjekt kommen dauernd Durchläufe dazu. Entweder werden noch welche gestartet, oder ein zweiter Aufruf hängt gleichzeitig in umgekehrter Richtung um. Das zuerst verhindern, dann erneut aufrufen.');
    }
}
