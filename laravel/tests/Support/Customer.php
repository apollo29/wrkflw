<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Foundation\Auth\User;

/** Zweite Benutzertabelle der Host-App. */
class Customer extends User
{
    protected $table = 'customers';

    public static function of(int $id, string $name): static
    {
        return (new static())->forceFill(['id' => $id, 'name' => $name]);
    }

    final public function __construct(array $attributes = [])
    {
        parent::__construct($attributes);
    }
}
