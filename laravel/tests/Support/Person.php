<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Foundation\Auth\User;

/**
 * Eine angemeldete Person der Host-App, in der Morph-Map `user`.
 *
 * @property string $name
 */
final class Person extends User
{
    protected $table = 'users';

    public static function of(int $id, string $name): self
    {
        return (new self())->forceFill(['id' => $id, 'name' => $name]);
    }
}
