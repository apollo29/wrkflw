<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

use WorkflowEngine\Contracts\SubjectMoverInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\SubjectMoveException;

/**
 * Hängt alle Durchläufe eines Subjekts auf ein anderes um (ADR 24), etwa wenn die Host-App doppelte
 * Datensätze zusammenführt. Laufende gehen normal weiter; geändert wird nur der Bezug.
 *
 * Darf in einer Transaktion der Host-App laufen.
 */
final readonly class SubjectMover
{
    /** So viele Durchgänge, bis nichts mehr da sein muss. Üblich sind zwei. */
    private const int MAX_PASSES = 10;

    public function __construct(private WorkflowRepositoryInterface $workflows)
    {
    }

    /**
     * Wiederholbar: Ein zweiter Aufruf findet nur, was unterdessen neu gestartet wurde. Die Host-App
     * verhindert darum zuerst neue Starts mit dem alten Subjekt. Nie gleichzeitig mit einem Aufruf in
     * umgekehrter Richtung oder mit dem Löschen des alten Subjekts.
     *
     * @return int Anzahl der umgehängten Durchläufe, samt Unter-Abläufen
     *
     * @throws SubjectMoveException die Ablage kann es nicht, Angaben fehlen oder sind zu lang (alles ohne
     *                              Änderung) oder es kommen dauernd Durchläufe dazu
     */
    public function move(?string $fromType, #[\SensitiveParameter] string $fromId, ?string $toType, #[\SensitiveParameter] string $toId): int
    {
        if ($fromId === '') {
            throw SubjectMoveException::emptySource();
        }
        if ($toId === '') {
            throw SubjectMoveException::emptyTarget();
        }
        if ($fromType === $toType && $fromId === $toId) {
            throw SubjectMoveException::sameSubject();
        }
        if (!$this->workflows instanceof SubjectMoverInterface) {
            throw SubjectMoveException::unsupported($this->workflows);
        }

        $total = 0;
        for ($pass = 0; $pass < self::MAX_PASSES; ++$pass) {
            $moved = $this->workflows->moveSubject($fromType, $fromId, $toType, $toId);
            if ($moved === 0) {
                return $total;
            }
            $total += $moved;
        }

        throw SubjectMoveException::stillStarting();
    }
}
