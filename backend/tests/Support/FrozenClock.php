<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Psr\Clock\ClockInterface;

/** Eine Uhr, die nur weiterläuft, wenn der Test sie stellt. */
final class FrozenClock implements ClockInterface
{
    private \DateTimeImmutable $now;

    public function __construct(string $now = '2026-10-31 09:00:00')
    {
        $this->now = new \DateTimeImmutable($now, new \DateTimeZone('Europe/Zurich'));
    }

    /** Ein eindeutiger Zeitpunkt in UTC, angezeigt in der Zeitzone der Anwendung; auch in der doppelten Stunde. */
    public static function atUtc(string $utc, string $zone = 'Europe/Zurich'): self
    {
        $clock = new self();
        $clock->now = (new \DateTimeImmutable($utc, new \DateTimeZone('UTC')))->setTimezone(new \DateTimeZone($zone));

        return $clock;
    }

    /** Vergangene Zeit, auch über eine Zeitumstellung; {@see advance()} stellt die Uhr an der Wand. */
    public function elapse(int $seconds): void
    {
        $this->now = $this->now->setTimestamp($this->now->getTimestamp() + $seconds);
    }

    public function now(): \DateTimeImmutable
    {
        return $this->now;
    }

    public function advance(string $modifier): void
    {
        $this->now = $this->now->modify($modifier);
    }
}
