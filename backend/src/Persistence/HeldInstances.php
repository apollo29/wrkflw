<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;

/**
 * Welche Durchläufe auf einer Verbindung gerade gesperrt sind ({@see LocksInstances}) und von welchen unter
 * dieser Sperre schon feststeht, dass es sie gibt und sie nicht geleert sind (ADR 23). Beides ändert bis zu
 * ihrem Ende niemand anderes; `logHistory()` spart sich damit das Nachsehen. Gemeinsam für alle Ablagen
 * einer Verbindung, denn mit Freigaben sperrt die Engine über deren Ablage.
 *
 * @internal
 */
final class HeldInstances
{
    /** @var \WeakMap<Connection, self>|null */
    private static ?\WeakMap $all = null;

    /** @var array<string, bool> ID → steht fest */
    private array $held = [];

    private function __construct()
    {
    }

    public static function on(Connection $db): self
    {
        self::$all ??= new \WeakMap();

        return self::$all[$db] ??= new self();
    }

    /**
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function during(string $instanceId, \Closure $work): mixed
    {
        $before = $this->held[$instanceId] ?? null;
        // Auch bei einer inneren Sperre neu nachsehen: Rollt sie zurück, gilt danach wieder der Stand davor.
        $this->held[$instanceId] = false;
        try {
            return $work();
        } finally {
            if ($before === null) {
                unset($this->held[$instanceId]);
            } else {
                $this->held[$instanceId] = false;
            }
        }
    }

    /** Unter der Sperre gelesen: Der Durchlauf besteht und ist nicht geleert. */
    public function confirm(string $instanceId): void
    {
        if (isset($this->held[$instanceId])) {
            $this->held[$instanceId] = true;
        }
    }

    /** Diese Verbindung leert ihn gerade selbst. */
    public function doubt(string $instanceId): void
    {
        if (isset($this->held[$instanceId])) {
            $this->held[$instanceId] = false;
        }
    }

    public function isConfirmed(string $instanceId): bool
    {
        return $this->held[$instanceId] ?? false;
    }
}
