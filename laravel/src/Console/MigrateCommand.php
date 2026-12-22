<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Illuminate\Log\LogManager;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Laravel\Storage\WorkflowStorage;
use WorkflowEngine\Laravel\Support\Settings;
use WorkflowEngine\Persistence\SchemaMigrator;

/**
 * Legt die Tabellen an oder hebt sie, ohne `php artisan migrate`: für Hosts mit
 * `storage.migrations = false` und je Mandant.
 */
#[AsCommand('wrkflw:migrate')]
final class MigrateCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:migrate
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: Tabellen anlegen oder auf den neuesten Stand bringen';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        $done = $this->inStorage($switch, $locator, static function () use ($app): array {
            $storage = $app->make(WorkflowStorage::class);

            return (new SchemaMigrator(
                $storage->connection,
                $storage->names,
                $app->make(LogManager::class)->channel($app->make(Settings::class)->text('log.channel')),
            ))->migrate();
        });

        $this->line(match ($done) {
            [] => 'Die Tabellen sind bereits auf dem neuesten Stand.',
            [SchemaMigrator::FRESH] => 'Tabellen angelegt.',
            default => 'Angewendet: ' . implode(', ', $done),
        });

        return self::SUCCESS;
    }
}
