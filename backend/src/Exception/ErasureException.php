<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

use WorkflowEngine\Contracts\ActorEraserInterface;

/** Eine Person liess sich nicht entfernen. Die Meldung nennt weder ID noch Name. */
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

    public static function emptyId(): self
    {
        return new self('Die ID der Person fehlt.');
    }

    public static function stillActive(): self
    {
        return new self('Die Person kommt immer wieder neu dazu: sie arbeitet noch. Zuerst das Konto sperren, dann erneut aufrufen.');
    }
}
