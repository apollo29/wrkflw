<?php

declare(strict_types=1);

namespace WorkflowEngine\Approval;

/** Zustand einer Freigabe. `skipped`: der Durchlauf ging ohne Entscheid zu Ende. */
enum ApprovalState: string
{
    case Open = 'open';
    case Approved = 'approved';
    case Rejected = 'rejected';
    case Skipped = 'skipped';
}
