<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use WorkflowEngine\Contracts\RequesterAwareOtpThrottleInterface;
use WorkflowEngine\Persistence\Schema\TableNames;

/**
 * Bremse für Bestätigungscodes in `wf_otp_throttle` (ADR 13, Nachträge 3.3 und 3.5), über
 * den Query-Builder (ADR 17).
 *
 * Jede erlaubte Sendung ist eine Zeile mit den Hashes von Kennung, Adresse und Anfragendem
 * (Spalte `requester_key` seit 3.5, '' für unbekannt). Prüfen und
 * Vermerken laufen ohne Sperre: zuerst die eigene Zeile einfügen, dann zählen, die eigene
 * mitgerechnet. Liegt eine Grenze darüber, wird die eigene Zeile wieder gelöscht. Zwei
 * parallele Anfragen sehen so mindestens eine die andere, und höchstens eine kommt durch
 * (oder keine). Das setzt voraus, dass der Aufrufer keine Transaktion offen hält, sonst
 * sehen parallele Anfragen die Zeile erst nach deren Ende.
 *
 * Zeilen, die für keine Grenze mehr zählen, löscht jeder Aufruf; die Tabelle hält also
 * höchstens die Sendungen der letzten Stunde.
 */
readonly class DatabaseOtpThrottle implements RequesterAwareOtpThrottleInterface
{
    private const string FORMAT = 'Y-m-d H:i:s';

    private const int WINDOW_SECONDS = 3600;

    public function __construct(private Connection $db, private TableNames $names = new TableNames())
    {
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

        $this->rows()->where('sent_at', '<=', $before(max(self::WINDOW_SECONDS, $resendSeconds)))->delete();
        $id = $this->rows()->insertGetId([
            'identifier_key' => $identifierKey,
            'recipient_key' => $recipientKey,
            'requester_key' => $requesterKey,
            'sent_at' => $now->format(self::FORMAT),
        ]);

        // Die eigene Zeile zählt in allen Zählungen mit.
        $hourAgo = $before(self::WINDOW_SECONDS);
        $locked = $this->rows()
            ->where(static fn (Builder $q) => $q->where('identifier_key', $identifierKey)->orWhere('recipient_key', $recipientKey))
            ->where('sent_at', '>', $before($resendSeconds))
            ->count();
        $lastHour = $this->rows()->where('recipient_key', $recipientKey)->where('sent_at', '>', $hourAgo)->count();
        $fromRequester = $this->rows()
            ->where('recipient_key', $recipientKey)
            ->where('requester_key', $requesterKey)
            ->where('sent_at', '>', $hourAgo)
            ->count();

        if ($locked > 1 || $fromRequester > $perRequesterHour || $lastHour > $perHour) {
            $this->rows()->where('id', $id)->delete();

            return false;
        }

        return true;
    }

    private function rows(): Builder
    {
        return $this->db->table($this->names->of('wf_otp_throttle'));
    }
}
