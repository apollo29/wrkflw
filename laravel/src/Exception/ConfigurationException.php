<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Exception;

use WorkflowEngine\Exception\WorkflowException;

/** Falsche Angabe in `config/wrkflw.php`. Nennt den Schlüssel, nie den Wert. */
final class ConfigurationException extends WorkflowException
{
    public static function expected(string $key, string $what): self
    {
        return new self("config/wrkflw.php: '{$key}' muss {$what} sein.");
    }

    /** Die Vorgabe {@see \WorkflowEngine\Laravel\Access\UserActor} ergäbe keine eindeutige ID. */
    public static function actorNeeded(string $why): self
    {
        return new self("config/wrkflw.php: 'actor' fehlt. {$why} Sonst eine eigene Klasse mit ActorResolverInterface angeben.");
    }

    public static function notA(string $key, string $class, string $interface): self
    {
        return new self("config/wrkflw.php: '{$key}' nennt {$class}; die Klasse muss {$interface} erfüllen.");
    }
}
