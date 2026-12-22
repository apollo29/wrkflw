<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Instance\InstanceSummary;

/**
 * Freiwillig: kennzeichnet Durchläufe, deren Inhalt der Hintergrundlauf nicht lesen oder speichern kann
 * (ADR 22, ADR 25). Die Übersicht nennt sie dann ({@see InstanceSummary::$blockedSince}); ohne diesen Port
 * stehen sie nur im Log.
 */
interface BlockedInstancesInterface
{
    /**
     * Merkt sich den Zeitpunkt, ohne den Inhalt zu brauchen oder die Lease (`updated_at`) zu ändern. Steht
     * das Zeichen schon, ändert der Aufruf nichts. Das nächste `saveInstance()` entfernt es.
     */
    public function markBlocked(string $instanceId): void;
}
