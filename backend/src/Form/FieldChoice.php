<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Ein Eintrag einer Auswahl; beide Texte sind roh. */
final readonly class FieldChoice
{
    public function __construct(
        public string $value,
        public string $label,
    ) {
    }
}
