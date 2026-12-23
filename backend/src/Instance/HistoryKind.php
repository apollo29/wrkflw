<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

/** Die Arten von Verlaufseinträgen (F-90). Werte wie in 2.x. */
enum HistoryKind: string
{
    case Start = 'start';
    case WaitEvent = 'wait_event';
    case WaitTimer = 'wait_timer';
    case WaitApproval = 'wait_approval';
    case WaitSubWorkflow = 'wait_subworkflow';
    case SubWorkflowDone = 'subworkflow_done';
    case Action = 'action';
    case Transition = 'transition';
    case Event = 'event';
    case EventDuplicate = 'event_duplicate';
    case EventPayloadRejected = 'event_payload_rejected';
    case Retry = 'retry';
    case Error = 'error';
    case Complete = 'complete';
    case Back = 'back';
    case Cancelled = 'cancelled';
    case Approved = 'approved';
    case Rejected = 'rejected';

    /** Nach einem Fehlschlag fortgesetzt (ADR 25). */
    case Resumed = 'resumed';

    /** Wartet auf Aufgaben, und eine davon ist erledigt (ADR 26). */
    case WaitTasks = 'wait_tasks';
    case TaskDone = 'task_done';
}
