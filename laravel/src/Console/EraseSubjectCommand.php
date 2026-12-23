<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Privacy\SubjectEraser;

/** Löscht alle Inhalte der Durchläufe eines Subjekts (ADR 23). Die Ausgabe nennt nur Anzahlen. */
#[AsCommand('wrkflw:erase-subject')]
final class EraseSubjectCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:erase-subject
        {type : Typ des Subjekts, wie beim Start angegeben; "" für Durchläufe ohne Typ}
        {id : ID des Subjekts}
        {--reason=Inhalte gelöscht : steht bei abgebrochenen Durchläufen im Verlauf; ohne Angaben zur Person}
        {--related : nur die IDs verwandter Durchläufe eines anderen Subjekts ausgeben, nichts löschen}
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: alle Inhalte zu einem Subjekt löschen (vorher neue Starts verhindern)';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        [$type, $id, $reason] = array_map(
            static fn (mixed $value): string => is_string($value) ? $value : '',
            [$this->argument('type'), $this->argument('id'), $this->option('reason')],
        );
        $type = $type === '' ? null : $type;
        if ((bool) $this->option('related')) {
            foreach ($this->inStorage($switch, $locator, static fn (): array => $app->make(SubjectEraser::class)->related($type, $id)) as $instanceId) {
                $this->line($instanceId);
            }

            return self::SUCCESS;
        }

        $report = $this->inStorage($switch, $locator, static fn () => $app->make(SubjectEraser::class)->erase($type, $id, $reason));
        $this->line($report->instances === 0 ? 'Nichts gefunden. Stimmen Typ und ID?' : sprintf(
            'Geleert: %d Durchläufe, davon %d abgebrochen; %d offene Freigaben und %d Aufgaben geschlossen, %d Kommentare gelöscht.',
            $report->instances,
            $report->cancelled,
            $report->approvals,
            $report->tasks,
            $report->comments,
        ));
        if ($report->related > 0) {
            $this->warn("{$report->related} verwandte Durchläufe eines anderen Subjekts können Kopien enthalten. Ihre IDs nennt --related.");
        }

        return self::SUCCESS;
    }
}
