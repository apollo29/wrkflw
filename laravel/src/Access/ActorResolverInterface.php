<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Rest\Actor;

/**
 * Macht aus der angemeldeten Person den Actor der Engine. Seine ID steht an Durchläufen,
 * Freigaben und im Protokoll, auch nach Jahren. Sie muss je Person fest und eindeutig sein und darf
 * höchstens 64 Zeichen lang sein.
 */
interface ActorResolverInterface
{
    public function actor(Authenticatable $user): Actor;
}
