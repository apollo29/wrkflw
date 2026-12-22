<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Zu welchem Feld eine Datei gehört. */
final readonly class FormUploadContext
{
    /**
     * @param string|null $handler Datei-Prüfung des Felds, wie im Editor gewählt
     */
    public function __construct(
        public ?string $handler,
        public string $instanceId,
        public string $step,
        public string $field,
    ) {
    }
}
