<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Was das Löschen über das Subjekt von der Ablage der Freigaben braucht (ADR 23). */
interface SubjectApprovalsInterface extends SubjectEraserInterface
{
    /**
     * Alle Freigaben des Durchlaufs, auch entschiedene. In einer Transaktion der aktuelle, nicht der beim
     * ersten Lesen festgelegte Stand: Sonst bliebe die Kopie eines Kommentars im Protokoll stehen.
     *
     * @return list<int>
     */
    public function approvalIdsOf(string $instanceId): array;
}
