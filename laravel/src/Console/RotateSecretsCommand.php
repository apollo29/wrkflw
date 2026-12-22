<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Console;

use Illuminate\Console\Command;
use Illuminate\Contracts\Container\Container;
use Symfony\Component\Console\Attribute\AsCommand;
use WorkflowEngine\Laravel\Storage\StorageLocatorInterface;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Laravel\Support\Settings;
use WorkflowEngine\Security\SecretRotation;

/** Nach einem Wechsel des `APP_KEY`: Zugangsdaten der Datenquellen neu verschlüsseln. */
#[AsCommand('wrkflw:rotate-secrets')]
final class RotateSecretsCommand extends Command
{
    use SelectsStorage;

    protected $signature = 'wrkflw:rotate-secrets
        {--connection= : Datenbank-Verbindung statt jener der App (Mandanten)}
        {--prefix= : Präfix der Tabellen statt jenes der App (Mandanten)}';

    protected $description = 'Workflows: Zugangsdaten der Datenquellen mit dem heutigen APP_KEY neu verschlüsseln';

    public function handle(Container $app, StorageSwitch $switch, StorageLocatorInterface $locator, Settings $settings): int
    {
        $count = $this->inStorage($switch, $locator, static fn () => $app->make(SecretRotation::class)->run());
        $this->line("Neu verschlüsselt: {$count} Verbindung(en).");
        if ($settings->bool('storage.encrypt', false)) {
            $this->warn('Inhalte der Durchläufe sind nicht dabei: Den alten Schlüssel in APP_PREVIOUS_KEYS lassen, sonst sind sie verloren.');
        }

        return self::SUCCESS;
    }
}
