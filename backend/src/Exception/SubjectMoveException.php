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

    public static function stillStarting(): self
    {
        return new self('Zum bisherigen Subjekt entstehen dauernd neue Durchläufe. Zuerst neue Starts verhindern, dann erneut aufrufen.');
    }
}
