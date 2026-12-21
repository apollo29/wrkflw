<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

use WorkflowEngine\Approval\ApprovalDenial;

/** Diese Person darf diese Freigabe nicht entscheiden (Rolle oder Vier-Augen-Prinzip). */
final class ApprovalDeniedException extends WorkflowException
{
    public function __construct(public readonly ApprovalDenial $reason)
    {
        parent::__construct($reason->message());
    }
}
