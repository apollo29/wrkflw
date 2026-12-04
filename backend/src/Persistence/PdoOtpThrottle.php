<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Contracts\RequesterAwareOtpThrottleInterface;

/**
 * Bremse für Bestätigungscodes in `wf_otp_throttle` (ADR 13, Nachträge 3.3 und 3.4).
 *
 * Jede erlaubte Sendung ist eine Zeile mit den Hashes von Kennung, Adresse und Anfragendem
 * (Spalte `requester_key` seit 3.4, '' für unbekannt). Prüfen und
 * Vermerken laufen ohne Sperre: zuerst die eigene Zeile einfügen, dann zählen, die eigene
 * mitgerechnet. Liegt eine Grenze darüber, wird die eigene Zeile wieder gelöscht. Zwei
 * parallele Anfragen sehen so mindestens eine die andere, und höchstens eine kommt durch
 * (oder keine). Das setzt voraus, dass der Aufrufer keine Transaktion offen hält, sonst
 * sehen parallele Anfragen die Zeile erst nach deren Ende.
 *
 * Zeilen, die für keine Grenze mehr zählen, löscht jeder Aufruf; die Tabelle hält also
 * höchstens die Sendungen der letzten Stunde.
 */
final readonly class PdoOtpThrottle implements RequesterAwareOtpThrottleInterface
{
    private const string FORMAT = 'Y-m-d H:i:s';

    private const int WINDOW_SECONDS = 3600;

    public function __construct(private \PDO $pdo)
    {
        $this->pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
    }

    /** Wie in 3.3: ohne Anfragenden, je Adresse höchstens `$perHour`. */
    public function acquire(
        string $identifierKey,
        string $recipientKey,
        \DateTimeImmutable $now,
        int $resendSeconds,
        int $perHour,
    ): bool {
        return $this->acquireFrom($identifierKey, $recipientKey, '', $now, $resendSeconds, $perHour, $perHour);
    }

    public function acquireFrom(
        string $identifierKey,
        string $recipientKey,
        string $requesterKey,
        \DateTimeImmutable $now,
        int $resendSeconds,
        int $perRequesterHour,
        int $perHour,
    ): bool {
        $before = static fn (int $seconds): string => $now->modify("-{$seconds} seconds")->format(self::FORMAT);

        $this->pdo->prepare('DELETE FROM wf_otp_throttle WHERE sent_at <= ?')
            ->execute([$before(max(self::WINDOW_SECONDS, $resendSeconds))]);
        $this->pdo->prepare('INSERT INTO wf_otp_throttle (identifier_key, recipient_key, requester_key, sent_at) VALUES (?, ?, ?, ?)')
            ->execute([$identifierKey, $recipientKey, $requesterKey, $now->format(self::FORMAT)]);
        $id = $this->pdo->lastInsertId();

        $hourAgo = $before(self::WINDOW_SECONDS);
        $statement = $this->pdo->prepare(
            'SELECT COALESCE(SUM(sent_at > ?), 0),
                    COALESCE(SUM(recipient_key = ? AND sent_at > ?), 0),
                    COALESCE(SUM(recipient_key = ? AND requester_key = ? AND sent_at > ?), 0)
             FROM wf_otp_throttle
             WHERE identifier_key = ? OR recipient_key = ?',
        );
        $statement->execute([
            $before($resendSeconds),
            $recipientKey, $hourAgo,
            $recipientKey, $requesterKey, $hourAgo,
            $identifierKey, $recipientKey,
        ]);
        $counts = $statement->fetch(\PDO::FETCH_NUM);
        $locked = is_array($counts) ? self::number($counts[0] ?? null) : \PHP_INT_MAX;
        $lastHour = is_array($counts) ? self::number($counts[1] ?? null) : \PHP_INT_MAX;
        $fromRequester = is_array($counts) ? self::number($counts[2] ?? null) : \PHP_INT_MAX;

        // Die eigene Zeile zählt in allen Summen mit.
        if ($locked > 1 || $fromRequester > $perRequesterHour || $lastHour > $perHour) {
            $this->pdo->prepare('DELETE FROM wf_otp_throttle WHERE id = ?')->execute([$id]);

            return false;
        }

        return true;
    }

    private static function number(mixed $value): int
    {
        return is_numeric($value) ? (int) $value : \PHP_INT_MAX;
    }
}
