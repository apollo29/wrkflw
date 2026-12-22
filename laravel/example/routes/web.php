<?php

declare(strict_types=1);

use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Route;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Laravel\Access\ActorResolverInterface;

Route::view('/', 'start')->middleware('auth');

Route::post('/spesen', function (Request $request, WorkflowEngine $engine, ActorResolverInterface $actors) {
    // Eigener Code nennt die Person; ohne sie gehörte der Durchlauf niemandem.
    $instance = $engine->start('spesen', ['mail' => $request->user()->email], startedBy: $actors->actor($request->user()));

    return redirect("/spesen/{$instance->id}");
})->middleware('auth');

Route::view('/spesen/{id}', 'spesen')->middleware('auth');

// Nur zum Ausprobieren: eine echte App hat ihre eigene Anmeldung.
if (app()->environment('local')) {
    Route::get('/anmelden/{name?}', function (Request $request, string $name = 'alex') {
        Auth::login(User::where('email', "{$name}@example.org")->firstOrFail());
        $request->session()->regenerate();

        return redirect('/');
    })->name('login');
}
