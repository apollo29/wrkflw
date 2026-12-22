<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Storage;

use Illuminate\Container\Container;
use Illuminate\Database\DatabaseManager;
use Illuminate\Database\Migrations\Migration;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Persistence\SchemaMigrator;

/**
 * Eine Migration der Engine in `php artisan migrate`. Der {@see SchemaMigrator} führt eigene
 * Buchführung; beide Wege (auch `wrkflw:migrate`) lassen sich darum mischen.
 *
 * Ohne `down()`: `migrate:rollback` lässt die Tabellen samt Durchläufen stehen, und ein neues
 * `migrate` findet nichts zu tun.
 */
abstract class WorkflowMigration extends Migration
{
    public function __construct(private readonly string $name)
    {
    }

    public function getConnection(): ?string
    {
        return self::locator()->connection();
    }

    public function up(): void
    {
        // null = die Verbindung, die `migrate --database=…` gerade zum Standard macht.
        $connection = Container::getInstance()->make(DatabaseManager::class)->connection($this->getConnection());
        (new SchemaMigrator($connection, new TableNames(self::locator()->prefix())))->migrate($this->name);
    }

    private static function locator(): StorageLocatorInterface
    {
        return Container::getInstance()->make(StorageLocatorInterface::class);
    }
}
