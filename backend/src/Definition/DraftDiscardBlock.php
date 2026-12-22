<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Warum sich ein Entwurf nicht verwerfen lässt (#114). */
enum DraftDiscardBlock: string
{
    case NotFound = 'not_found';
    /** Die neueste Version hat einen anderen Stand als die gelesene. */
    case Stale = 'stale';
    case NotDraft = 'not_draft';
    case Referenced = 'referenced';
    case OnlyVersion = 'only_version';

    public function message(): string
    {
        return match ($this) {
            self::NotFound => 'Diesen Workflow gibt es nicht.',
            self::Stale => 'Der Workflow wurde inzwischen geändert.',
            self::NotDraft => 'Verwerfen lässt sich nur ein Entwurf.',
            self::Referenced => 'Ein Durchlauf verweist noch auf diesen Entwurf.',
            self::OnlyVersion => 'Es gibt keine Version unter diesem Entwurf.',
        };
    }
}
