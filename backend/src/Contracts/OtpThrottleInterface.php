<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Bremse für Mails mit Bestätigungscode (ADR 13, Nachtrag).
 *
 * Gilt über Anfragen und Durchläufe hinweg, nicht nur im Kontext eines Durchlaufs: Wer
 * zwischen Kennungen wechselt oder neue Durchläufe startet, löst innerhalb der Sperre keine
 * zweite Mail an dieselbe Adresse aus. Die Umsetzung bekommt nur Hashes, nie Kennung oder
 * Adresse im Klartext.
 */
interface OtpThrottleInterface
{
    /**
     * Prüft die Grenzen und vermerkt, wenn sie es erlauben, die Sendung — in einem Schritt,
     * damit parallele Anfragen die Grenzen nicht gemeinsam überschreiten.
     *
     * Erlaubt ist die Sendung, wenn in den letzten `$resendSeconds` Sekunden weder unter
     * `$identifierKey` noch unter `$recipientKey` eine vermerkt ist und unter `$recipientKey`
     * in den letzten 3600 Sekunden weniger als `$perHour`. Eine abgelehnte Anfrage zählt
     * nicht. Eine vermerkte Sendung bleibt vermerkt, auch wenn der Versand danach scheitert:
     * im Zweifel lieber keine zweite Mail.
     *
     * @param string $identifierKey Hash der Kennung (64 Hex-Zeichen)
     * @param string $recipientKey  Hash der Empfängeradresse (64 Hex-Zeichen)
     *
     * @return bool true, wenn die Mail jetzt gehen darf
     */
    public function acquire(string $identifierKey, string $recipientKey, \DateTimeImmutable $now, int $resendSeconds, int $perHour): bool;
}
