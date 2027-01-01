<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Engine\Duration;

/**
 * Grenzen für Zeitpunkte, die als DATETIME in Ortszeit gespeichert sind, also ohne Offset.
 *
 * Endet die Sommerzeit, gibt es eine Stunde doppelt, und der gespeicherte Text sagt nicht, welche gemeint
 * ist. Dann gilt die spätere.
 *
 * @internal
 */
final class LocalTime
{
    private const string FORMAT = 'Y-m-d H:i:s';

    /**
     * Was bis zu dieser Ortszeit gespeichert wurde, ist mindestens `$seconds` alt: die frühere aus
     * vergangener Zeit und Uhr an der Wand.
     */
    public static function before(\DateTimeImmutable $now, int $seconds): string
    {
        $wall = new \DateTimeImmutable($now->format(self::FORMAT), new \DateTimeZone('UTC'));

        return min(
            Duration::elapsed($now, -$seconds)->format(self::FORMAT),
            Duration::elapsed($wall, -$seconds)->format(self::FORMAT),
        );
    }

    /**
     * Liest ein gespeichertes Ende wie {@see \WorkflowEngine\Contracts\InstanceQueueInterface::claimDue()}, das die
     * Texte vergleicht: Bis zur Umstellung gilt die erste der doppelten Stunden, danach die zweite.
     */
    public static function upcoming(string $text, \DateTimeImmutable $now): \DateTimeImmutable
    {
        [$first, $second, $change] = self::readings($text, $now->getTimezone());

        return $now->setTimestamp($now->getTimestamp() < $change ? $first : $second);
    }

    /** Liest eine gespeicherte Zeit, die schon vorbei ist: in der doppelten Stunde die spätere, die es schon gab. */
    public static function past(string $text, \DateTimeImmutable $now): \DateTimeImmutable
    {
        [$first, $second] = self::readings($text, $now->getTimezone());

        return $now->setTimestamp($second <= $now->getTimestamp() ? $second : $first);
    }

    /**
     * Welche der doppelten Stunden PHP beim Lesen nimmt, hängt von der Zeitzone ab; darum hier von Hand.
     *
     * @return array{int, int, int} erste und zweite Lesart (meist dieselbe) und die Umstellung dazwischen
     */
    private static function readings(string $text, \DateTimeZone $zone): array
    {
        $at = new \DateTimeImmutable($text, $zone);
        $wall = $at->getTimestamp() + $at->getOffset();
        $found = [];
        foreach ([-86_400, 86_400] as $near) {
            $candidate = $wall - $at->setTimestamp($at->getTimestamp() + $near)->getOffset();
            if ($candidate + $at->setTimestamp($candidate)->getOffset() === $wall) {
                $found[] = $candidate;
            }
        }
        $found = $found === [] ? [$at->getTimestamp()] : $found;
        $first = min($found);
        $second = max($found);
        $changes = $first === $second ? [] : ($zone->getTransitions($first, $second + 1) ?: []);

        return [$first, $second, $changes[1]['ts'] ?? $second];
    }

    /**
     * Die Ortszeit für ein Ende in der Zukunft. Liegt es in der zweiten der doppelten Stunden und `$now` noch
     * vor der Umstellung, zeigte die Uhr diese Zeit schon vorher an; dann gilt das Ende der doppelten Stunde.
     *
     * @param \DateTimeImmutable $now bestimmt auch die Zeitzone
     */
    public static function until(\DateTimeImmutable $at, \DateTimeImmutable $now): string
    {
        $zone = $now->getTimezone();
        $end = $at->getTimestamp();
        $changes = $zone->getTransitions($end - 86_400, $end + 1) ?: [];
        for ($i = count($changes) - 1; $i > 0; --$i) { // der erste Eintrag ist der Anfang der Spanne
            $repeated = $changes[$i - 1]['offset'] - $changes[$i]['offset'];
            $change = $changes[$i]['ts'];
            if ($end < $change + $repeated && $now->getTimestamp() < $change) {
                return $at->setTimestamp($change + $repeated)->setTimezone($zone)->format(self::FORMAT);
            }
        }

        return $at->setTimezone($zone)->format(self::FORMAT);
    }
}
