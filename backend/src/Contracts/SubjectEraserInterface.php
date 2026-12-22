<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Privacy\InstanceErasure;
use WorkflowEngine\Privacy\SubjectErasureReport;

/**
 * Löscht die Inhalte eines Durchlaufs aus einer Ablage (ADR 23): Eingaben, Kommentare und freie Texte.
 * Jede Ablage, die solche speichert, erfüllt diesen Port; aufgerufen wird er über
 * {@see \WorkflowEngine\Privacy\SubjectEraser}. Die Ablage der Durchläufe erfüllt dazu
 * {@see SubjectInstancesInterface}, jene der Freigaben {@see SubjectApprovalsInterface}.
 */
interface SubjectEraserInterface
{
    /**
     * Läuft in der Transaktion und unter der Sperre dieses Durchlaufs. Offenes wird geschlossen, ohne
     * jemanden zu benachrichtigen. Muss auch gehen, wenn sich ein Inhalt nicht mehr entschlüsseln
     * lässt, und darf wiederholt werden. Fehlermeldungen nennen keine Inhalte.
     */
    public function eraseInstance(InstanceErasure $erasure): SubjectErasureReport;
}
