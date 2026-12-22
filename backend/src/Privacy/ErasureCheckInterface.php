<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

/**
 * Eine Ablage, die vorher prüft, ob sie alles ändern kann. {@see ActorEraser} fragt alle, bevor die
 * erste etwas ändert; so bleibt keine halbe Arbeit.
 *
 * @internal
 */
interface ErasureCheckInterface
{
    /** Wirft, wenn sich ein Eintrag der Person nicht wie verlangt ändern lässt. Ändert nichts. */
    public function assertErasable(ActorErasure $erasure): void;
}
