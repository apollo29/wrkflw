<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Wer die laufende Anfrage stellt, soweit die Host-App das weiss (ADR 13, Nachtrag 3.4).
 *
 * Die Engine braucht das nur für Grenzen je Anfragendem, etwa bei Mails mit
 * Bestätigungscode, und gibt es nur als Hash weiter. Die Host-App setzt den Wert je
 * Anfrage, bevor sie die Engine aufruft, zum Beispiel aus der IP (bei IPv6 das /64).
 */
interface RequestOriginInterface
{
    /** Kennung des Anfragenden; '' wenn unbekannt (Cron, Kommandozeile). */
    public function requester(): string;
}
