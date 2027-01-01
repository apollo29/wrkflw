<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

/** Zeitumstellungen 2027 in beiden Richtungen und auf beiden Halbkugeln. */
final class ClockChanges
{
    private const array CHANGES = [
        ['Europe/Zurich', '2027-03-28 01:00:00'], ['Europe/Zurich', '2027-10-31 01:00:00'],
        ['America/New_York', '2027-03-14 07:00:00'], ['America/New_York', '2027-11-07 06:00:00'],
        ['Australia/Sydney', '2027-10-02 16:00:00'], ['Australia/Sydney', '2027-04-03 16:00:00'],
        // Hier sind es nur 30 Minuten.
        ['Australia/Lord_Howe', '2027-10-02 15:30:00'], ['Australia/Lord_Howe', '2027-04-03 15:00:00'],
        ['UTC', '2027-10-31 01:00:00'],
    ];

    /**
     * @return iterable<string, array{string, string}> Zeitzone, Zeitpunkt der Umstellung in UTC
     */
    public static function all(): iterable
    {
        foreach (self::CHANGES as [$zone, $change]) {
            yield "{$zone}, {$change}" => [$zone, $change];
        }
    }

    /** Die Uhr so viele Minuten vor (negativ) oder nach der Umstellung. */
    public static function clock(string $zone, string $change, int $minutes): FrozenClock
    {
        $clock = FrozenClock::atUtc($change, $zone);
        $clock->elapse($minutes * 60);

        return $clock;
    }
}
