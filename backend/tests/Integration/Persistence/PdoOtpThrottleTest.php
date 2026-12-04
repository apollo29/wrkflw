<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Persistence\PdoOtpThrottle;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Bremse für Bestätigungscodes in `wf_otp_throttle` (ADR 13, Nachtrag). */
final class PdoOtpThrottleTest extends IntegrationTestCase
{
    private FrozenClock $clock;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clock = new FrozenClock('2026-12-04 09:00:00');
    }

    private function acquire(PdoOtpThrottle $throttle, string $identifier, string $recipient): bool
    {
        return $throttle->acquire(hash('sha256', $identifier), hash('sha256', $recipient), $this->clock->now(), 60, 5);
    }

    private function rows(): int
    {
        $result = $this->pdo()->query('SELECT COUNT(*) FROM wf_otp_throttle');
        self::assertNotFalse($result);

        return (int) $result->fetchColumn();
    }

    public function testOneMailPerIdentifierAndPerRecipientWithinTheLock(): void
    {
        $throttle = new PdoOtpThrottle($this->pdo());
        // Eine zweite Verbindung wie eine zweite Anfrage: die Sperre gilt über Anfragen hinweg.
        $other = new PdoOtpThrottle($this->newConnection());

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

    public function testAtMostFivePerHourAndRecipientAndRejectedAttemptsDoNotCount(): void
    {
        $throttle = new PdoOtpThrottle($this->pdo());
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

    public function testEntriesOlderThanAnHourAreRemoved(): void
    {
        $throttle = new PdoOtpThrottle($this->pdo());
        self::assertTrue($this->acquire($throttle, 'kennung-a', 'ina'));

        $this->clock->advance('+1 hour');
        self::assertTrue($this->acquire($throttle, 'kennung-b', 'mia'));

        self::assertSame(1, $this->rows());
    }
}
