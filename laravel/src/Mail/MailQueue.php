<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

use Illuminate\Contracts\Config\Repository;
use WorkflowEngine\Laravel\Support\Settings;

/**
 * Über welche Queue die Mails gehen und in welchen Datenbanken sie liegt.
 *
 * @internal
 */
final readonly class MailQueue
{
    public function __construct(private Settings $settings, private Repository $config)
    {
    }

    /** Ohne Queue (`sync`) geht die Mail sofort hinaus, und ein Fehler kommt zur Engine zurück. */
    public function isSync(): bool
    {
        return $this->option($this->name(), 'driver') === 'sync';
    }

    /**
     * Datenbankverbindungen, in denen die Queue ihre Jobs ablegt; leer bei Redis, SQS und anderen.
     *
     * @return list<string>
     */
    public function databases(): array
    {
        $found = [];
        $seen = [];
        $open = [$this->name()];
        while (($name = array_pop($open)) !== null) {
            if (isset($seen[$name])) {
                continue;
            }
            $seen[$name] = true;
            $driver = $this->option($name, 'driver');
            if ($driver === 'database') {
                $database = $this->option($name, 'connection') ?? $this->config->get('database.default');
                if (is_string($database)) {
                    $found[] = $database;
                }
            } elseif ($driver === 'failover') {
                $next = $this->option($name, 'connections');
                array_push($open, ...array_values(array_filter(is_array($next) ? $next : [], is_string(...))));
            }
        }

        return array_values(array_unique($found));
    }

    private function name(): string
    {
        $name = $this->settings->text('mail.queue_connection') ?? $this->config->get('queue.default');

        return is_string($name) ? $name : '';
    }

    private function option(string $connection, string $key): mixed
    {
        return $this->config->get("queue.connections.{$connection}.{$key}");
    }
}
