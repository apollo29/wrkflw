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

    /** Nennt den Wert, denn er ist der Schlüssel einer Aktion und nie geheim. */
    public static function unknownAction(string $key): self
    {
        return new self("config/wrkflw.php: 'disabled_actions' nennt die Aktion '{$key}', die es nicht gibt.");
    }

    public static function apiDisabled(): self
    {
        return new self("config/wrkflw.php: 'api.enabled' ist false. Die Komponente braucht dann das Attribut api-base mit der Adresse der eigenen Gruppe.");
    }

    public static function assetsOutdated(): self
    {
        return new self('Die Skripte in public/vendor/wrkflw fehlen oder sind veraltet: php artisan vendor:publish --tag=wrkflw-assets --force');
    }

    public static function sanitizerNeeded(): self
    {
        return new self('Ein Formular ohne JavaScript zeigt eine Seitenvorlage; ihr HTML filtert symfony/html-sanitizer: composer require symfony/html-sanitizer');
    }
}
