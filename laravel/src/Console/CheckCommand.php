<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\ExpressionCheckerInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Definition\ExpressionAudit;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;

/** Prüft die Ausdrücke aktiver Abläufe und solcher mit laufenden oder fortsetzbaren Durchläufen; ändert nichts. */
#[AsCommand('wrkflw:check')]
final class CheckCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:check
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: prüfen, ob die Ausdrücke gespeicherter Abläufe zulässig sind';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator): int
    {
        try {
            $findings = $this->inStorage($switch, $locator, static function () use ($app): array {
                $checker = $app->make(ExpressionEvaluatorInterface::class);
                if (!$checker instanceof ExpressionCheckerInterface) {
                    throw new \RuntimeException('Die Auswertung der App kann Ausdrücke nicht prüfen (ExpressionCheckerInterface).');
                }

                return (new ExpressionAudit($app->make(DefinitionRepositoryInterface::class), $checker))->run();
            });
        } catch (\Throwable $e) {
            $this->error('Prüfung fehlgeschlagen: ' . DatabaseFailure::messageOf($e));

            return self::INVALID; // 2: nicht geprüft
        }

        foreach ($findings as $finding) {
            $this->line($finding->toLine());
        }
        $this->line($findings === [] ? 'Alle Ausdrücke sind zulässig.' : count($findings) . ' Ausdruck/Ausdrücke anpassen.');

        return $findings === [] ? self::SUCCESS : self::FAILURE;
    }
}
