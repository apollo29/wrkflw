<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Access\Gate;
use Illuminate\Contracts\Auth\Authenticatable;

/**
 * Vorgabe für `wrkflw.resume`: Fortsetzen darf, wer verwaltet.
 *
 * @internal
 */
final readonly class AdminRule
{
    public function __construct(private Gate $gate)
    {
    }

    public function __invoke(Authenticatable $user): bool
    {
        return $this->gate->forUser($user)->allows(WorkflowAccess::ADMIN);
    }
}
