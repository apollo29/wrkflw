<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\Attributes\DataProviderExternal;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Persistence\LocalTime;
use WorkflowEngine\Tests\Support\ClockChanges;
use WorkflowEngine\Tests\Support\FrozenClock;

/** Grenzen in Ortszeit über die Zeitumstellungen in {@see ClockChanges}. */
final class LocalTimeTest extends TestCase
{
    private const string FORMAT = 'Y-m-d H:i:s';

    /** Was jünger ist als die Frist, liegt immer nach der Grenze. */
    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testNothingYoungerCountsAsOld(string $zone, string $change): void
    {
        $start = ClockChanges::clock($zone, $change, -180)->now();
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
    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testWhenAnEndIsReached(string $zone, string $change): void
    {
        $start = ClockChanges::clock($zone, $change, -180)->now();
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

    /** Eine gespeicherte Zeit liest sich je nach Jetzt als erste oder zweite der doppelten Stunden, in jeder Zeitzone gleich. */
    public function testReadingAStoredTime(): void
    {
        foreach ([['Europe/Zurich', '2027-10-31 01:00:00', '2027-10-31 02:15:00'], ['America/New_York', '2027-11-07 06:00:00', '2027-11-07 01:15:00'], ['Australia/Sydney', '2027-04-03 16:00:00', '2027-04-04 02:15:00']] as [$zone, $change, $text]) {
            $at = static fn (int $minutes): \DateTimeImmutable => ClockChanges::clock($zone, $change, $minutes)->now();
            $minutes = static fn (\DateTimeImmutable $read): int => intdiv($read->getTimestamp() - $at(0)->getTimestamp(), 60);

            self::assertSame([-45, -45, 15, 15], array_map(static fn (int $now): int => $minutes(LocalTime::upcoming($text, $at($now))), [-400_000, -1, 0, 20]), $zone);
            self::assertSame([-45, -45, 15, 15], array_map(static fn (int $now): int => $minutes(LocalTime::past($text, $at($now))), [-40, 14, 15, 90]), $zone);
            self::assertSame($zone, LocalTime::past($text, $at(0))->getTimezone()->getName());
        }
        foreach (['UTC', '+02:00', 'Europe/Zurich'] as $zone) {
            $now = FrozenClock::atUtc('2027-06-01 12:00:00', $zone)->now();
            self::assertEquals($now, LocalTime::past($now->format(self::FORMAT), $now));
            self::assertEquals($now, LocalTime::upcoming($now->format(self::FORMAT), $now));
        }
    }
}
