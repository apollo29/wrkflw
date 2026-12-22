<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Rest\Actor;

/**
 * Vorgabe: ID `user:<Schlüssel>`, Name aus dem Attribut `name`. Fehlt der Name, steht die ID da, nie
 * ein anderes Attribut wie die E-Mail.
 */
final class UserActor implements ActorResolverInterface
{
    public function actor(Authenticatable $user): Actor
    {
        $key = $user->getAuthIdentifier();
        if (!is_scalar($key) || (string) $key === '') {
            throw new \LogicException('Die angemeldete Person hat keinen Schlüssel.');
        }
        $id = "user:{$key}";
        $name = $user->name ?? null;

        return new Actor($id, is_string($name) && $name !== '' ? $name : $id);
    }
}
