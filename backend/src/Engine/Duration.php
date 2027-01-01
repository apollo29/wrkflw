<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

/**
 * Rechnet eine Dauer zu einem Zeitpunkt dazu, auch über eine Zeitumstellung hinweg.
 *
 * Sekunden, Minuten und Stunden sind vergangene Zeit und werden darum in UTC gerechnet; in Ortszeit
 * rechnet PHP mit der Uhr an der Wand. Das Ergebnis steht in der Zeitzone des Ausgangspunkts.
 *
 * @internal
 */
final class Duration
{
    private const int DAY = 86_400;

    /** Genau so viele Sekunden später. */
    public static function elapsed(\DateTimeImmutable $at, int $seconds): \DateTimeImmutable
    {
        return $at->setTimezone(new \DateTimeZone('UTC'))->modify(sprintf('%+d seconds', $seconds))->setTimezone($at->getTimezone());
    }

    /**
     * Für Angaben, die jemand auch in Tagen macht (Wartezeit, Takt, Sperrfrist): Ganze Tage sind
     * Kalendertage, es bleibt also dieselbe Uhrzeit. Alles andere ist vergangene Zeit.
     */
    public static function after(\DateTimeImmutable $at, int $seconds): \DateTimeImmutable
    {
        return $seconds % self::DAY === 0
            ? $at->modify(sprintf('%+d days', intdiv($seconds, self::DAY)))
            : self::elapsed($at, $seconds);
    }
}
