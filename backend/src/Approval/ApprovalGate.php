<?php

declare(strict_types=1);

namespace WorkflowEngine\Approval;

use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\ApproverResolverInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;

/**
 * Was die Engine für Freigaben braucht, gebündelt (ADR 18). Ohne es kennt die Engine keine
 * Freigaben: ein Durchlauf schlägt an einem solchen Schritt mit klarer Meldung fehl.
 *
 * Ablage der Durchläufe, der Freigaben und des Protokolls müssen dieselbe
 * Datenbank-Verbindung nutzen, damit ein Entscheid ganz oder gar nicht gespeichert wird.
 */
final readonly class ApprovalGate
{
    /**
     * @param AuditLogInterface|null         $audit    Protokoll der Entscheide (Person, Zeit, Kommentar)
     * @param ApprovalListenerInterface|null $listener Erweiterungspunkt, etwa für Mails
     */
    public function __construct(
        public ApprovalRepositoryInterface $repository,
        public ApproverResolverInterface $approvers,
        public ?AuditLogInterface $audit = null,
        public ?ApprovalListenerInterface $listener = null,
    ) {
    }

    public function hasRole(Approval $approval, Actor $actor): bool
    {
        return in_array($approval->role, $this->approvers->rolesOf($actor), true);
    }

    public function hasSubmitted(WorkflowInstance $instance, Actor $actor): bool
    {
        return array_any($instance->submitters(), fn (string $submitter): bool => $this->samePerson($actor->id, $submitter));
    }

    /**
     * Rolle und Vier-Augen-Prinzip: Wer Angaben eingereicht oder eine andere Stufe
     * freigegeben hat, darf nicht entscheiden. null = darf.
     */
    public function denial(Approval $approval, WorkflowInstance $instance, Actor $actor): ?ApprovalDenial
    {
        if (!$this->hasRole($approval, $actor)) {
            return ApprovalDenial::Role;
        }
        if ($this->hasSubmitted($instance, $actor)) {
            return ApprovalDenial::Submitter;
        }
        foreach ($this->repository->approvalsOf($approval->instanceId) as $other) {
            if ($other->step !== $approval->step && $other->actor !== null && $this->samePerson($actor->id, $other->actor->id)) {
                return ApprovalDenial::OtherLevel;
            }
        }

        return null;
    }

    /** Die Host-App kann weitere IDs derselben Person nennen, gleiche IDs aber nicht trennen. */
    private function samePerson(string $a, string $b): bool
    {
        return $a === $b || $this->approvers->isSamePerson($a, $b);
    }
}
