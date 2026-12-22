<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Form\FormCsrfInterface;

/** CSRF-Schutz mit festem Token. */
final class FixedCsrf implements FormCsrfInterface
{
    public function __construct(public string $token = 'tok"en', private readonly string $field = '_token')
    {
    }

    public function fieldName(): string
    {
        return $this->field;
    }

    public function token(): string
    {
        return $this->token;
    }

    public function isValid(string $token): bool
    {
        return hash_equals($this->token, $token);
    }
}
