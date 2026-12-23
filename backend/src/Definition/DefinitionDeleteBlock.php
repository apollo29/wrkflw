<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Warum sich ein Ablauf nicht löschen lässt (#115). */
enum DefinitionDeleteBlock: string
{
    case NotFound = 'not_found';
    /** Die neueste Version hat einen anderen Stand als die gelesene. */
    case Stale = 'stale';
    case Active = 'active';
    /** Laufende, wartende und fehlgeschlagene Durchläufe. */
    case OpenInstances = 'open_instances';
    /** Andere Abläufe, Trigger oder Veröffentlichungen zeigen darauf. */
    case Used = 'used';
    /** Die Ablage kann es noch nicht, etwa weil eine Migration fehlt. */
    case NotReady = 'not_ready';
}
