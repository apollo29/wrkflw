<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Contracts\Role;
use WorkflowEngine\Contracts\RoleCatalogInterface;

final class TeamRoles implements RoleCatalogInterface
{
    public function roles(): array
    {
        return [new Role('leitung', 'Leitung')];
    }
}
