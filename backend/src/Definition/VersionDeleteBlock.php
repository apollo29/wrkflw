<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Warum eine Version nicht entfernt werden darf (F-13, E-66). */
enum VersionDeleteBlock: string
{
    case Latest = 'latest';
    /** Die neueste Version, die kein Entwurf ist: Sie bestimmt, ob und womit Durchläufe starten (seit 4.1). */
    case Current = 'current';
    case Referenced = 'referenced';
    case NotFound = 'not_found';

    public function message(): string
    {
        return match ($this) {
            self::Latest => 'Die neueste Version bleibt immer erhalten.',
            self::Current => 'Diese Version bestimmt, ob neue Durchläufe starten, und lässt sich darum nicht entfernen.',
            self::Referenced => 'Ein Durchlauf verweist noch darauf.',
            self::NotFound => 'Diese Version gibt es nicht.',
        };
    }
}
