<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

use WorkflowEngine\Contracts\ActorEraserInterface;

/** Eine Person oder die Inhalte eines Subjekts liessen sich nicht entfernen. Die Meldung nennt weder ID noch Name. */
final class ErasureException extends WorkflowException
{
    public static function unsupported(object $storage): self
    {
        return new self(sprintf(
            "Die Ablage '%s' kann keine Person entfernen: sie erfüllt %s nicht. Es wurde nichts geändert.",
            get_debug_type($storage),
            ActorEraserInterface::class,
        ));
    }

    /** @param class-string $port */
    public static function cannotEraseSubject(object $storage, string $port): self
    {
        return new self(sprintf(
            "Die Ablage '%s' kann keine Inhalte eines Subjekts löschen: sie erfüllt %s nicht. Es wurde nichts geändert.",
            get_debug_type($storage),
            $port,
        ));
    }

    public static function emptySubject(): self
    {
        return new self('Die ID des Subjekts fehlt.');
    }

    public static function emptyReason(): self
    {
        return new self('Der Grund fehlt; er steht bei abgebrochenen Durchläufen im Verlauf.');
    }

    public static function stillStarting(): self
    {
        return new self('Zu diesem Subjekt entstehen dauernd neue Durchläufe. Zuerst neue Starts verhindern, dann erneut aufrufen.');
    }

    public static function emptyId(): self
    {
        return new self('Die ID der Person fehlt.');
    }

    public static function stillActive(): self
    {
        return new self('Die Person kommt immer wieder neu dazu: sie arbeitet noch. Zuerst das Konto sperren, dann erneut aufrufen.');
    }
}
