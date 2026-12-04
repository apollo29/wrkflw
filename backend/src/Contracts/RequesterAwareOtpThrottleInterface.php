<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Bremse für Bestätigungscodes, die den Anfragenden kennt (ADR 13, Nachtrag 3.4).
 *
 * Mit `OtpThrottleInterface` allein zählt die Grenze je Stunde für alle zusammen: Wer die
 * Kennung einer Person kennt, kann ihr Kontingent aufbrauchen und sie aussperren. Setzt die
 * Bremse auch dieses Interface um, zählt `otp_request` je Adresse und Anfragendem und
 * deckelt je Adresse insgesamt höher. Ein eigenes Interface statt einer neuen Signatur,
 * damit Umsetzungen von 3.3 unverändert weiterlaufen (Q-10).
 */
interface RequesterAwareOtpThrottleInterface extends OtpThrottleInterface
{
    /**
     * Prüft die Grenzen und vermerkt, wenn sie es erlauben, die Sendung — in einem Schritt,
     * damit parallele Anfragen die Grenzen nicht gemeinsam überschreiten.
     *
     * Erlaubt ist die Sendung, wenn
     * - in den letzten `$resendSeconds` Sekunden weder unter `$identifierKey` noch unter
     *   `$recipientKey` eine vermerkt ist,
     * - unter `$recipientKey` und `$requesterKey` zusammen in den letzten 3600 Sekunden
     *   weniger als `$perRequesterHour` vermerkt sind (wer die Kennung einer Person kennt,
     *   braucht so nur sein eigenes Kontingent auf, nicht ihres),
     * - und unter `$recipientKey` insgesamt weniger als `$perHour` (gegen Spam über viele
     *   Anschlüsse).
     *
     * Eine abgelehnte Anfrage zählt nicht. Eine vermerkte Sendung bleibt vermerkt, auch wenn
     * der Versand danach scheitert: im Zweifel lieber keine zweite Mail.
     *
     * @param string $identifierKey Hash der Kennung (64 Hex-Zeichen)
     * @param string $recipientKey  Hash der Empfängeradresse (64 Hex-Zeichen)
     * @param string $requesterKey  Hash des Anfragenden (64 Hex-Zeichen), siehe `RequestOriginInterface`
     *
     * @return bool true, wenn die Mail jetzt gehen darf
     */
    public function acquireFrom(
        string $identifierKey,
        string $recipientKey,
        string $requesterKey,
        \DateTimeImmutable $now,
        int $resendSeconds,
        int $perRequesterHour,
        int $perHour,
    ): bool;
}
