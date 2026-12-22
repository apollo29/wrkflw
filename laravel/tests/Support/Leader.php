<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Foundation\Auth\User;

/** Zweites Modell auf der Tabelle der Personen, etwa für einen eigenen Guard. Stellbar je Test. */
class Leader extends User
{
    /** @var array{morph?: string, table?: string, connection?: string, key?: string} */
    public static array $as = [];

    public function getMorphClass(): string
    {
        return self::$as['morph'] ?? parent::getMorphClass();
    }

    public function getTable(): string
    {
        return self::$as['table'] ?? 'users';
    }

    public function getConnectionName(): ?string
    {
        return self::$as['connection'] ?? null;
    }

    public function getKeyName(): string
    {
        return self::$as['key'] ?? 'id';
    }

    public static function of(int $id): Model&\Illuminate\Contracts\Auth\Authenticatable
    {
        return (new self())->forceFill(['id' => $id, 'nummer' => $id, 'name' => 'Alex']);
    }
}
