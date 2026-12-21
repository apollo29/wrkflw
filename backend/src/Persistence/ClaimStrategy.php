<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;

/**
 * Wie der Hintergrundlauf fällige Durchläufe belegt (ADR 4, Nachtrag 4.0).
 *
 * Beide Wege garantieren, dass parallele Läufe keine Instanz doppelt bekommen.
 */
enum ClaimStrategy
{
    /**
     * `SELECT … FOR UPDATE SKIP LOCKED` in einer Transaktion, dann belegen: Gesperrte
     * Zeilen anderer Läufe werden übersprungen, jeder Lauf bekommt sofort eigene.
     * MariaDB ≥ 10.6 und MySQL ≥ 8.
     */
    case SkipLocked;

    /**
     * Ausweichweg ohne `SKIP LOCKED` (SQLite, ältere Server): Kandidaten ohne Sperre lesen,
     * dann jede Zeile einzeln belegen, nur wenn Status und `updated_at` noch so sind wie
     * gelesen (Vergleichen und Setzen in einer Anweisung). Wer verliert, lässt die Zeile
     * aus. Kein Doppel, aber bei vielen parallelen Läufen kleinere Stapel.
     */
    case CompareAndSet;

    /** MariaDB und MySQL: `SkipLocked`; alle anderen: `CompareAndSet`. */
    public static function for(Connection $connection): self
    {
        return DatabaseConnection::isMySqlFamily($connection) ? self::SkipLocked : self::CompareAndSet;
    }
}
