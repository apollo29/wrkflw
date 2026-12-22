<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureReport;

/**
 * Entfernt eine Person aus einer Ablage. Jede Ablage, die Actor-IDs oder Namen speichert
 * (Durchläufe und Verlauf, Freigaben, Protokoll), erfüllt diesen Port; aufgerufen wird er über
 * {@see \WorkflowEngine\Privacy\ActorEraser}.
 */
interface ActorEraserInterface
{
    /**
     * Ersetzt ID und Name überall in dieser Ablage. Vergleicht IDs genau, auch wenn die Datenbank
     * Gross- und Kleinschreibung nicht unterscheidet. Ein zweiter Aufruf findet nichts mehr.
     *
     * Den Kontext eines Durchlaufs ändert sie nur unter der Sperre des {@see InstanceLockInterface}.
     * Fehlermeldungen nennen weder ID noch Name.
     */
    public function eraseActor(ActorErasure $erasure): ErasureReport;
}
