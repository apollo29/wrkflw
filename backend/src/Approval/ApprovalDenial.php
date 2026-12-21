<?php

declare(strict_types=1);

namespace WorkflowEngine\Approval;

/** Warum eine Person eine Freigabe nicht entscheiden darf. */
enum ApprovalDenial: string
{
    /** Ihr fehlt die Rolle des Schritts. */
    case Role = 'role';

    /** Sie hat in diesem Durchlauf Angaben eingereicht (Vier-Augen-Prinzip). */
    case Submitter = 'submitter';

    /** Sie hat schon eine andere Stufe freigegeben (Vier-Augen-Prinzip). */
    case OtherLevel = 'other_level';

    public function message(): string
    {
        return match ($this) {
            self::Role => 'Diese Freigabe entscheidet nur, wer die Rolle des Schritts hat.',
            self::Submitter => 'Wer die Angaben eingereicht hat, darf sie nicht selbst freigeben oder ablehnen.',
            self::OtherLevel => 'Dieselbe Person darf nicht beide Stufen freigeben.',
        };
    }
}
