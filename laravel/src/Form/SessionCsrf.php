<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Form;

use Illuminate\Contracts\Foundation\Application;
use Illuminate\Http\Request;
use WorkflowEngine\Form\FormCsrfInterface;

/**
 * Das CSRF-Token der Sitzung von Laravel. Geprüft wird es zweimal: von der Middleware der App und
 * hier, damit eine Gruppe ohne `web` keine Formulare annimmt.
 *
 * @internal
 */
final readonly class SessionCsrf implements FormCsrfInterface
{
    public function __construct(private Application $app)
    {
    }

    public function fieldName(): string
    {
        return '_token';
    }

    public function token(): string
    {
        return $this->app->make(Request::class)->session()->token();
    }

    public function isValid(string $token): bool
    {
        return hash_equals($this->token(), $token);
    }
}
