<?php

declare(strict_types=1);

namespace App\Providers;

use App\Models\User;
use Illuminate\Database\Eloquent\Relations\Relation;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\ServiceProvider;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Access\ActorResolverInterface;
use WorkflowEngine\Laravel\Access\WorkflowStart;

class AppServiceProvider extends ServiceProvider
{
    public function boot(): void
    {
        // Vor dem ersten Durchlauf: Die ID der Person (`user:1`) steht dauerhaft in den Daten.
        Relation::morphMap(['user' => User::class]);

        // Ohne diese Regel startet niemand etwas.
        Gate::define('wrkflw.start', fn (User $user, WorkflowStart $start): bool => $start->definitionId === 'spesen');

        // Ohne diese beiden darf nur ausfüllen, wer gestartet hat. Hier gehört ein Schritt der Buchhaltung.
        $rule = fn (User $user, WorkflowInstance $instance): bool => $instance->currentStep === 'verbuchen'
            ? $user->email === 'kim@example.org'
            : $instance->startedBy() === app(ActorResolverInterface::class)->actor($user)->id;
        Gate::define('wrkflw.view', $rule);
        Gate::define('wrkflw.continue', $rule);
    }
}
