<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

use WorkflowEngine\Instance\ContextKeys;

/**
 * Ein Feld aus `ui.fields`, gelesen wie im Client (`parseStepUi`).
 *
 * @internal
 */
final readonly class FormField
{
    private const array TYPES = ['text', 'number', 'date', 'select', 'boolean', 'file', 'display'];

    /**
     * @param array<mixed>      $options
     * @param list<FieldChoice> $choices was eine Auswahl anbietet
     */
    private function __construct(
        public string $name,
        public string $label,
        public string $type,
        public bool $required,
        public ?string $handler,
        public array $options,
        public array $choices,
    ) {
    }

    /**
     * @return list<self>
     */
    public static function listFrom(mixed $fields): array
    {
        $out = [];
        foreach (is_array($fields) ? $fields : [] as $field) {
            $name = is_array($field) && is_string($field['name'] ?? null) ? trim($field['name']) : '';
            if (!is_array($field) || $name === '' || ContextKeys::isInternal($name)) {
                continue;
            }
            $label = is_string($field['label'] ?? null) ? trim($field['label']) : '';
            $type = in_array($field['type'] ?? null, self::TYPES, true) ? $field['type'] : 'text';
            $choices = $type === 'select' ? FieldOptions::choices($field['options'] ?? null) : [];
            if (($type === 'select' && $choices === []) || ($name === StepForms::OTP_CODE && in_array($type, ['number', 'date', 'select'], true))) {
                $type = 'text';
            }
            $handler = $field['handler'] ?? null;
            $out[] = new self(
                $name,
                $label === '' ? $name : $label,
                $type,
                ($field['required'] ?? null) === true && $type !== 'display',
                is_string($handler) && $handler !== '' ? $handler : null,
                is_array($field['options'] ?? null) ? $field['options'] : [],
                array_map(static fn (array $c): FieldChoice => new FieldChoice($c['text'], $c['label']), $choices),
            );
        }

        return $out;
    }
}
