<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Freiwillig: findet Eltern-Abläufe, die auf einen beendeten Unter-Ablauf warten (ADR 25). So steht es,
 * wenn ein Prozess zwischen dem Ende des Unter-Ablaufs und der Rückgabe abbrach. Der Hintergrundlauf holt
 * die Rückgabe nach; ohne diesen Port wartet der Eltern-Ablauf, bis ihn jemand abbricht.
 *
 * Verlangt die Sperre, weil mehrere Prozesse denselben Eltern-Ablauf finden können.
 */
interface WaitingParentsInterface extends InstanceLockInterface
{
    /**
     * IDs wartender Durchläufe, deren Unter-Ablauf beendet ist oder nicht mehr besteht. Erst beim
     * Durchgehen gelesen, denn der Aufrufer hört nach genug davon auf.
     *
     * @return iterable<string>
     */
    public function parentsOfFinishedChildren(): iterable;
}
