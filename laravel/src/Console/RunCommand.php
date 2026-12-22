<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;

/** Ein Hintergrundlauf: fällige Durchläufe weiterschalten und Trigger prüfen. */
#[AsCommand('wrkflw:run')]
final class RunCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:run
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: fällige Durchläufe weiterführen und Trigger prüfen';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        $stats = $this->inStorage($switch, $locator, static fn () => $app->make(WorkflowRunner::class)->tick());

        $this->line(sprintf(
            'geweckt: %d, gestartet: %d, gesperrt: %d, Fehler: %d',
            $stats->woken,
            $stats->started,
            $stats->locked,
            $stats->errors,
        ));

        return $stats->errors > 0 ? self::FAILURE : self::SUCCESS;
    }
}
