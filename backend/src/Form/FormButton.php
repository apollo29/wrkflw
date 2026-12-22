<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Ein Absende-Knopf: Name und Wert, die er mitschickt, und seine Beschriftung (roh). */
final readonly class FormButton
{
    public function __construct(
        public string $name,
        public string $value,
        public string $label,
    ) {
    }
}
