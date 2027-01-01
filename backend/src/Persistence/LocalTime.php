<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Engine\Duration;

/**
 * Grenzen für Zeitpunkte, die als DATETIME in Ortszeit gespeichert sind, also ohne Offset.
 *
 * Endet die Sommerzeit, gibt es eine Stunde doppelt, und der gespeicherte Text sagt nicht, welche gemeint
 * ist. Die Grenzen sind dort auf der sicheren Seite: Eine Frist endet höchstens um die Umstellung später,
 * nie früher.
 *
 * @internal
 */
final class LocalTime
{
    private const string FORMAT = 'Y-m-d H:i:s';

    /**
     * Was bis zu dieser Ortszeit gespeichert wurde, ist sicher mindestens `$seconds` alt.
     * Die frühere aus vergangener Zeit und Uhr an der Wand.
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
