<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

/**
 * Der Zustand eines Durchlaufs (F-22). Die Werte sind dieselben wie in 2.x (`rejected` seit
 * 4.0) und so in der Datenbank abgelegt. Wer auf eine Freigabe wartet, ist `waiting_event`.
 */
enum InstanceStatus: string
{
    case Running = 'running';
    case WaitingEvent = 'waiting_event';
    case WaitingTimer = 'waiting_timer';
    case Completed = 'completed';
    case Failed = 'failed';
    case Cancelled = 'cancelled';
    case Rejected = 'rejected';

    /** Beendet: abgeschlossen, fehlgeschlagen, abgebrochen oder abgelehnt. */
    public function isFinished(): bool
    {
        return match ($this) {
            self::Completed, self::Failed, self::Cancelled, self::Rejected => true,
            default => false,
        };
    }
}
