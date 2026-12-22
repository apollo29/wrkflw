<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use WorkflowEngine\Laravel\Access\WorkflowStart;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Vor dem ersten Durchlauf: Die ID der Person (`user:1`) steht dauerhaft in den Daten.
        Relation::morphMap(['user' => User::class]);

        // Ohne diese Regel startet niemand etwas. Ausfüllen darf, wer gestartet hat.
        Gate::define('wrkflw.start', fn (User $user, WorkflowStart $start): bool => $start->definitionId === 'spesen');
    }
}
