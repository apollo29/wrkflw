<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Contracts\Auth\Authenticatable;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Laravel\Access\WorkflowAccess;

/**
 * Rechte an einem Durchlauf als Antwort, gleich für die API und die Formulare ohne JavaScript.
 *
 * @internal
 */
final class InstanceGuard
{
    private function __construct()
    {
    }

    public static function view(WorkflowAccess $access, Authenticatable $user, string $id): ?ApiError
    {
        return $access->mayView($user, $id) ? null : self::unknown($id);
    }

    public static function continue(WorkflowAccess $access, Authenticatable $user, string $id): ?ApiError
    {
        return match (true) {
            $access->mayContinue($user, $id) => null,
            $access->mayView($user, $id) => ApiError::forbidden(),
            default => self::unknown($id),
        };
    }

    /** Dieselbe Antwort wie bei einer unbekannten ID, damit niemand fremde Durchläufe findet. */
    public static function unknown(string $id): ApiError
    {
        return ApiError::fromThrowable(NotFoundException::instance($id));
    }
}
