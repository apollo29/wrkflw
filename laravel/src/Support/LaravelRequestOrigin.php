<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Support;

use Illuminate\Contracts\Container\Container;
use Illuminate\Http\Request;
use WorkflowEngine\Contracts\RequestOriginInterface;

/**
 * Kennung des Anfragenden aus der IP, für die Grenzen beim Bestätigungscode. Bei IPv6 das /64,
 * sonst umginge sie, wer die Adresse wechselt. Hinter einem Proxy gilt, was die Host-App in
 * `trustProxies` einstellt.
 */
final readonly class LaravelRequestOrigin implements RequestOriginInterface
{
    public function __construct(private Container $app, private bool $console)
    {
    }

    public function requester(): string
    {
        if ($this->console || !$this->app->bound('request')) {
            return '';
        }
        $ip = $this->app->make(Request::class)->ip() ?? '';
        $packed = filter_var($ip, FILTER_VALIDATE_IP, FILTER_FLAG_IPV6) === false ? false : inet_pton($ip);
        if ($packed === false) {
            return $ip;
        }
        if (str_starts_with($packed, str_repeat("\0", 10) . "\xff\xff")) {
            return (string) inet_ntop(substr($packed, 12)); // ::ffff:1.2.3.4 ist 1.2.3.4
        }

        return inet_ntop(substr($packed, 0, 8) . str_repeat("\0", 8)) . '/64';
    }
}
