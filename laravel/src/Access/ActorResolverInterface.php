<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Rest\Actor;

/**
 * Macht aus der angemeldeten Person den Actor der Engine. Seine ID steht an Durchläufen,
 * Freigaben und im Protokoll. Sie muss je Person fest und eindeutig sein: Kommen Personen aus
 * mehreren Tabellen, genügt die Vorgabe `user:<Schlüssel>` nicht.
 */
interface ActorResolverInterface
{
    public function actor(Authenticatable $user): Actor;
}
