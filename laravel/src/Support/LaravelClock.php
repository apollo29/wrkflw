<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Support;

use Illuminate\Support\Carbon;
use Psr\Clock\ClockInterface;

/** Die Uhr von Laravel, damit `travelTo()` in Tests der Host-App auch für Abläufe gilt. */
final readonly class LaravelClock implements ClockInterface
{
    public function now(): \DateTimeImmutable
    {
        return \DateTimeImmutable::createFromInterface(Carbon::now());
    }
}
