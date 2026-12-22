<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Auth\GenericUser;

/** Eine angemeldete Person der Host-App. */
final class Person extends GenericUser
{
    public function __construct(int $id, public readonly string $name)
    {
        parent::__construct(['id' => $id, 'name' => $name]);
    }
}
