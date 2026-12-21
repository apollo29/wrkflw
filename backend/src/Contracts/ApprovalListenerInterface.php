<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Erweiterungspunkt für Freigaben: Mails bei Anfrage und Entscheid, später Erinnerung und
 * Eskalation. Die Engine ruft ihn, nachdem der Stand gespeichert ist und ausserhalb der
 * Sperre. Eine Ausnahme hält den Ablauf nicht auf (sie steht ohne Text im Verlauf), und ein
 * verlorener Aufruf (Absturz) wird nicht wiederholt: für sicheren Versand hier nur einen Job
 * einreihen.
 */
interface ApprovalListenerInterface
{
    /** Der Durchlauf wartet jetzt auf diese Freigabe. */
    public function requested(Approval $approval, WorkflowInstance $instance): void;

    /** Freigegeben oder abgelehnt (`$approval->state`); die folgenden Schritte laufen erst danach. */
    public function decided(Approval $approval, WorkflowInstance $instance): void;
}
