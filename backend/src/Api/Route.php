<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Eine Route der REST-API, wie ein Adapter sie einträgt: Methode, Pfad mit Platzhaltern
 * (`{id}`, gleiche Schreibweise in Slim und Laravel) und Schlüssel «METHODE /pfad», mit dem
 * der Adapter {@see WorkflowApi::handle()} aufruft.
 */
final readonly class Route
{
    public string $key;

    public function __construct(
        public string $method,
        public string $path,
        /** Immer nur mit Admin-Recht (Datenquellen, Veröffentlichungen); ohne Guard gilt {@see Routes::WITHOUT_ADMIN}. */
        public bool $adminOnly = false,
    ) {
        $this->key = "{$method} {$path}";
    }
}
