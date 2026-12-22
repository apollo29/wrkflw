<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Vorgabe für `wrkflw.view` und `wrkflw.continue`: Ein Durchlauf gehört, wer ihn gestartet hat.
 *
 * @internal
 */
final readonly class StarterRule
{
    public function __construct(private ActorResolverInterface $actors)
    {
    }

    public function __invoke(Authenticatable $user, WorkflowInstance $instance): bool
    {
        return $instance->startedBy() === $this->actors->actor($user)->id;
    }
}
