<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Persistence\LocalTime;
use WorkflowEngine\Tests\Support\FrozenClock;

/** Grenzen in Ortszeit über die Zeitumstellungen vom 28.3.2027 und 31.10.2027, jeweils um 01:00 UTC. */
final class LocalTimeTest extends TestCase
{
    private const string FORMAT = 'Y-m-d H:i:s';

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function days(): iterable
    {
        foreach (['Europe/Zurich', 'UTC', '+02:00'] as $zone) {
            yield "28.3.2027, {$zone}" => ['2027-03-27 22:00:00', $zone];
            yield "31.10.2027, {$zone}" => ['2027-10-30 22:00:00', $zone];
        }
    }

    /** Was jünger ist als die Frist, liegt immer nach der Grenze. */
    #[DataProvider('days')]
    public function testNothingYoungerCountsAsOld(string $from, string $zone): void
    {
        $start = FrozenClock::atUtc($from, $zone)->now();
        for ($minute = 0; $minute < 360; $minute += 5) {
            $now = $start->setTimestamp($start->getTimestamp() + $minute * 60);
            foreach ([60, 900, 3600] as $seconds) {
                $before = LocalTime::before($now, $seconds);
                for ($age = 0; $age < $seconds; $age += 30) {
                    $stored = $now->setTimestamp($now->getTimestamp() - $age)->format(self::FORMAT);
                    self::assertGreaterThan($before, $stored, $now->format('c'));
                }
            }
        }
    }

    /** Wann die Uhr ein Ende in der Zukunft erreicht: frühestens dann, spätestens eine Stunde danach. */
    #[DataProvider('days')]
    public function testWhenAnEndIsReached(string $from, string $zone): void
    {
        $start = FrozenClock::atUtc($from, $zone)->now();
        for ($minute = 0; $minute < 300; $minute += 10) {
            $now = $start->setTimestamp($start->getTimestamp() + $minute * 60);
            for ($wait = 300; $wait <= 7200; $wait += 300) {
                $at = $now->setTimestamp($now->getTimestamp() + $wait);
                $stored = LocalTime::until($at->setTimezone(new \DateTimeZone('UTC')), $now);
                for ($passed = 0; $passed < $wait; $passed += 300) {
                    self::assertGreaterThan($now->setTimestamp($now->getTimestamp() + $passed)->format(self::FORMAT), $stored, $now->format('c'));
                }
                self::assertLessThanOrEqual($at->setTimestamp($at->getTimestamp() + 3600)->format(self::FORMAT), $stored);
            }
        }
    }

    public function testOutsideOfAClockChangeTheLimitIsExact(): void
    {
        $now = FrozenClock::atUtc('2027-03-28 01:05:00')->now();

        self::assertSame('2027-03-28 03:05:00', $now->format(self::FORMAT));
        self::assertSame('2027-03-28 01:50:00', LocalTime::before($now, 900));
        self::assertSame('2027-03-28 03:20:00', LocalTime::until($now->setTimestamp($now->getTimestamp() + 900), $now));
    }

    public function testAnEndInTheRepeatedHourWaitsForItsEnd(): void
    {
        $at = FrozenClock::atUtc('2027-10-31 01:15:00')->now();

        self::assertSame('2027-10-31 03:00:00', LocalTime::until($at, FrozenClock::atUtc('2027-10-31 00:45:00')->now()));
        self::assertSame('2027-10-31 02:15:00', LocalTime::until($at, FrozenClock::atUtc('2027-10-31 01:10:00')->now()));
    }
}
