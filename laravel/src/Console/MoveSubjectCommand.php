<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Instance\SubjectMover;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;

/** Hängt alle Durchläufe eines Subjekts auf ein anderes um (ADR 24). */
#[AsCommand('wrkflw:move-subject')]
final class MoveSubjectCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:move-subject
        {from-type : Typ des bisherigen Subjekts; "" für Durchläufe ohne Typ}
        {from-id : ID des bisherigen Subjekts}
        {to-type : Typ des neuen Subjekts; "" für keinen}
        {to-id : ID des neuen Subjekts}
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: Durchläufe auf ein anderes Subjekt umhängen (vorher neue Starts mit dem alten verhindern)';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        [$fromType, $fromId, $toType, $toId] = array_map(
            fn (string $name): string => is_string($value = $this->argument($name)) ? $value : '',
            ['from-type', 'from-id', 'to-type', 'to-id'],
        );
        $moved = $this->inStorage($switch, $locator, static fn (): int => $app->make(SubjectMover::class)
            ->move($fromType === '' ? null : $fromType, $fromId, $toType === '' ? null : $toType, $toId));
        $this->line($moved === 0 ? 'Nichts gefunden. Stimmen Typ und ID?' : "Umgehängt: {$moved} Durchläufe.");

        return self::SUCCESS;
    }
}
