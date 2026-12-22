<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Hängt Durchläufe auf ein anderes Subjekt um (ADR 24). Freiwillig für die Ablage der Durchläufe;
 * aufgerufen wird er über {@see \WorkflowEngine\Instance\SubjectMover}.
 */
interface SubjectMoverInterface
{
    /**
     * Ändert bei allen Durchläufen mit genau diesem Subjekt nur Typ und ID, auch bei beendeten und
     * geleerten; alle Zeiten bleiben. In einer Transaktion der Host-App gilt der aktuelle, nicht der beim
     * ersten Lesen festgelegte Stand.
     *
     * Danach darf `saveInstance()` mit einem vorher gelesenen Durchlauf das alte Subjekt nicht zurückbringen.
     *
     * @return int Anzahl der umgehängten
     */
    public function moveSubject(?string $fromType, #[\SensitiveParameter] string $fromId, ?string $toType, #[\SensitiveParameter] string $toId): int;
}
