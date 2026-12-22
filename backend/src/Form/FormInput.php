<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/**
 * Was ein Formular gebracht hat.
 *
 * @internal
 */
final readonly class FormInput
{
    /**
     * @param array<string, string|bool> $payload nach Feldname
     * @param array<string, string>      $errors  Meldung nach Feldname
     */
    public function __construct(
        public string $key,
        public array $payload = [],
        public array $errors = [],
    ) {
    }

    /**
     * @param array<string, string> $errors
     */
    public function withErrors(array $errors): self
    {
        return new self($this->key, $this->payload, $errors);
    }
}
