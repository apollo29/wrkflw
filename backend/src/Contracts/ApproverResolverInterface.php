<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Rest\Actor;

/**
 * Rollen und Personen der Host-App für Freigaben (ADR 18), etwa aus Laravel-Rollen. Die
 * Regeln selbst (Rolle, Vier-Augen-Prinzip) prüft die Engine.
 */
interface ApproverResolverInterface
{
    /**
     * Die Rollen dieser Person, mit denselben Schlüsseln wie `role` in den Definitionen.
     * Wird bei jedem Entscheid neu gefragt.
     *
     * @return list<string>
     */
    public function rolesOf(Actor $actor): array;

    /**
     * Gehören zwei verschiedene Actor-IDs derselben Person? Etwa ein persönlicher
     * Formular-Link (`person:12`) und ihr Konto (`user:7`). Gleiche IDs gelten immer als
     * dieselbe Person; wer je Person genau eine ID hat, gibt `false` zurück.
     */
    public function isSamePerson(string $actorId, string $otherActorId): bool;
}
