<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;

/**
 * Optionen `--connection` und `--prefix` für Hosts mit mehreren Mandanten. Ohne beide gilt die
 * Ablage der App; mit nur einer kommt die andere von dort.
 *
 * @internal
 */
trait SelectsStorage
{
    /**
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    private function inStorage(StorageSwitch $switch, StorageLocatorInterface $locator, \Closure $work): mixed
    {
        $connection = $this->textOption('connection');
        $prefix = $this->textOption('prefix');
        if ($connection === null && $prefix === null) {
            return $work();
        }

        return $switch->using($connection ?? $locator->connection(), $prefix ?? $locator->prefix(), $work);
    }

    private function textOption(string $name): ?string
    {
        $value = $this->option($name);

        return is_string($value) && $value !== '' ? $value : null;
    }
}
