<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Privacy\ActorEraser;

/** Entfernt eine Person aus allen Tabellen der Engine (ADR 21). Die Ausgabe nennt nur Anzahlen. */
#[AsCommand('wrkflw:forget')]
final class ForgetCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:forget
        {actor : ID der Person, wie die Engine sie kennt, etwa user:7 oder App\\Models\\User:7}
        {--clear-comments : auch ihre Kommentare an Freigaben leeren (später nicht mehr möglich)}
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: eine gelöschte Person entfernen (vorher ihr Konto sperren)';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        $actor = $this->argument('actor');
        $clear = (bool) $this->option('clear-comments');
        $report = $this->inStorage($switch, $locator, static fn () => $app->make(ActorEraser::class)->forget(is_string($actor) ? $actor : '', $clear));

        if ($report->isEmpty()) {
            $this->line('Nichts gefunden. Stimmt die ID, samt dem Namen des Modells davor?');

            return self::SUCCESS;
        }
        $this->line(sprintf(
            'Entfernt: %d gestartete Durchläufe, %d mit Eingaben, %d Freigaben, %d Einträge im Verlauf, %d im Protokoll, %d Aufgaben.',
            $report->started,
            $report->submitted,
            $report->approvals,
            $report->history,
            $report->audit,
            $report->tasks,
        ));
        $this->line(sprintf($report->commentsCleared ? 'Kommentare geleert: %d.' : 'Kommentare, die stehen bleiben: %d.', $report->comments));

        return self::SUCCESS;
    }
}
