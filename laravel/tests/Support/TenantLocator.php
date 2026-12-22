<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;

final class TenantLocator implements StorageLocatorInterface
{
    public static string $prefix = 'a_';

    public function connection(): ?string
    {
        return null;
    }

    public function prefix(): string
    {
        return self::$prefix;
    }
}
