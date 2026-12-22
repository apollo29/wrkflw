<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Verschlüsselt Inhalte von Durchläufen vor dem Speichern und öffnet sie nach dem Lesen (ADR 22):
 * Kontext, Fehlertexte, Verlauf, Kommentare, Protokoll und feste Eingaben veröffentlichter Abläufe.
 *
 * Freiwillig: Ohne diesen Port speichert die Engine wie bisher lesbar. Verfahren und Schlüssel
 * bestimmt die Host-App; alle Ablagen der Engine brauchen denselben Port. In Laravel genügt
 * `wrkflw.storage.encrypt`.
 *
 * Der Zweck soll in die Verschlüsselung eingehen, bei AEAD-Verfahren als zusätzliche Daten
 * ({@see ContentPurpose::toString()}). Sonst fällt ein vertauschter Inhalt nicht auf.
 */
interface ContentCipherInterface
{
    /**
     * @return string nur ASCII (etwa Base64), denn er steht auch in JSON; höchstens etwa doppelt so lang
     *                wie der Klartext, dazu ein fester Zuschlag
     */
    public function seal(#[\SensitiveParameter] string $plaintext, ContentPurpose $purpose): string;

    /**
     * Wirft eine Ausnahme, wenn der Text verändert wurde oder zu einem anderen Schlüssel oder Zweck
     * gehört, und gibt nie einen falschen Klartext zurück. Frühere Schlüssel muss er weiter kennen.
     *
     * @param string $sealed genau das Ergebnis von {@see seal()}
     */
    public function open(string $sealed, ContentPurpose $purpose): string;
}
