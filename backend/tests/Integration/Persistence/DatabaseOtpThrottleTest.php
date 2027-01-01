<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Persistence\DatabaseOtpThrottle;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Bremse für Bestätigungscodes in `wf_otp_throttle` (ADR 13, Nachtrag). */
final class DatabaseOtpThrottleTest extends IntegrationTestCase
{
    private FrozenClock $clock;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clock = new FrozenClock('2026-12-04 09:00:00');
    }

    private function acquire(DatabaseOtpThrottle $throttle, string $identifier, string $recipient, string $requester = 'anschluss'): bool
    {
        return $throttle->acquireFrom(hash('sha256', $identifier), hash('sha256', $recipient), hash('sha256', $requester), $this->clock->now(), 60, 5, 20);
    }

    private function rows(): int
    {
        return $this->connection()->table('wf_otp_throttle')->count();
    }

    public function testOneMailPerIdentifierAndPerRecipientWithinTheLock(): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        // Eine zweite Verbindung wie eine zweite Anfrage: die Sperre gilt über Anfragen hinweg.
        $other = new DatabaseOtpThrottle($this->newConnection());

        self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina'));
        self::assertFalse($this->acquire($other, 'kennung-a', 'ina'), 'dieselbe Kennung');
        self::assertFalse($this->acquire($other, 'kennung-b', 'ina'), 'andere Kennung, dieselbe Adresse');
        self::assertFalse($this->acquire($other, 'kennung-a', 'mia'), 'dieselbe Kennung, andere Adresse');
        self::assertTrue($this->acquire($other, 'kennung-b', 'mia'));

        $this->clock->advance('+59 seconds');
        self::assertFalse($this->acquire($throttle, 'kennung-a', 'ina'));

        $this->clock->advance('+1 second');
        self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina'), 'nach 60 s wieder frei');
    }

    public function testAtMostFivePerHourFromOneRequesterAndRejectedAttemptsDoNotCount(): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        for ($i = 0; $i < 5; $i++) {
            self::assertTrue($this->acquire($throttle, "kennung-{$i}", 'ina'));
            $this->clock->advance('+60 seconds');
        }

        for ($i = 0; $i < 10; $i++) {
            self::assertFalse($this->acquire($throttle, 'kennung-x', 'ina'));
        }
        self::assertTrue($this->acquire($throttle, 'kennung-y', 'mia'), 'Die Obergrenze gilt je Adresse.');
        self::assertSame(6, $this->rows(), 'Abgelehnte Anfragen hinterlassen nichts.');

        // Eine Stunde nach der ersten Mail ist wieder Platz für eine.
        $this->clock->advance('+3300 seconds');
        self::assertTrue($this->acquire($throttle, 'kennung-z', 'ina'));
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function clockChanges(): iterable
    {
        foreach (['Europe/Zurich', 'UTC'] as $zone) {
            yield "28.3.2027, {$zone}" => ['2027-03-28 00:30:00', $zone];
            yield "31.10.2027, {$zone}" => ['2027-10-31 00:30:00', $zone];
        }
    }

    /** Sperre und Obergrenze je Stunde gelten auch über die Zeitumstellung (01:00 UTC) hinweg. */
    #[DataProvider('clockChanges')]
    public function testTheLimitsHoldAcrossAClockChange(string $start, string $zone): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        $this->clock = FrozenClock::atUtc($start, $zone);
        $sent = [];
        for ($i = 0; $i < 360; $i++) { // drei Stunden lang alle 30 Sekunden
            if ($this->acquire($throttle, "kennung-{$i}", 'ina')) {
                $sent[] = $this->clock->now()->getTimestamp();
            }
            $this->clock->elapse(30);
        }

        foreach ($sent as $i => $at) {
            self::assertGreaterThanOrEqual(60, $at - ($sent[$i - 1] ?? 0));
            self::assertGreaterThanOrEqual(3600, $at - ($sent[$i - 5] ?? 0), 'höchstens fünf je Stunde');
        }
        self::assertGreaterThanOrEqual(10, count($sent), 'nach der Umstellung geht es weiter');
    }

    /** Die fünf gelten je Anfragendem; über alle Anfragenden zusammen höchstens 20. */
    public function testTheHourlyLimitIsPerRequesterWithAnOverallCap(): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        for ($i = 0; $i < 5; $i++) {
            self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina', 'angreifer'));
            $this->clock->advance('+60 seconds');
        }
        self::assertFalse($this->acquire($throttle, 'kennung-a', 'ina', 'angreifer'));
        self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina', 'ina'), 'die Person selbst hat ihr eigenes Kontingent');

        for ($r = 0; $r < 3; $r++) {
            for ($i = 0; $i < 5; $i++) {
                $this->clock->advance('+60 seconds');
                $this->acquire($throttle, 'kennung-a', 'ina', "anschluss-{$r}");
            }
        }
        $this->clock->advance('+60 seconds');
        self::assertFalse($this->acquire($throttle, 'kennung-a', 'ina', 'noch-einer'), 'insgesamt höchstens 20');
        self::assertSame(20, $this->rows());
    }

    /** `acquire()` aus 3.3 kennt keinen Anfragenden: je Adresse höchstens `$perHour`, von allen zusammen. */
    public function testAcquireWithoutRequesterKeepsTheLimitOf33(): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        for ($i = 0; $i < 5; $i++) {
            self::assertTrue($throttle->acquire(hash('sha256', "kennung-{$i}"), hash('sha256', 'ina'), $this->clock->now(), 60, 5));
            $this->clock->advance('+61 seconds');
        }

        self::assertFalse($throttle->acquire(hash('sha256', 'kennung-x'), hash('sha256', 'ina'), $this->clock->now(), 60, 5));
        self::assertSame(5, $this->rows());
    }

    public function testEntriesOlderThanAnHourAreRemoved(): void
    {
        $throttle = new DatabaseOtpThrottle($this->connection());
        self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina'));

        $this->clock->advance('+1 hour');
        self::assertTrue($this->acquire($throttle, 'kennung-b', 'mia'));

        self::assertSame(1, $this->rows());
    }
}
