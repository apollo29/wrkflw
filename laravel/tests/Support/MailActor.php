<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Laravel\Access\ActorResolverInterface;
use WorkflowEngine\Rest\Actor;

final class MailActor implements ActorResolverInterface
{
    public function actor(Authenticatable $user): Actor
    {
        $name = $user instanceof Person ? $user->name : '';

        return new Actor(strtolower($name) . '@example.org', $name);
    }
}
