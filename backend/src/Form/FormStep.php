<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

use WorkflowEngine\Api\ApiRequest;

/**
 * Der aktuelle Schritt aus `GET /instances/{id}/current-step`, getypt.
 *
 * @internal
 */
final readonly class FormStep
{
    /**
     * @param list<FormField>          $fields
     * @param array<array-key, string> $events  Ereignis => Beschriftung
     * @param array<string, mixed>     $context
     */
    private function __construct(
        public string $instanceId,
        public string $name,
        public string $type,
        public string $status,
        public bool $interactive,
        public bool $finished,
        public bool $canGoBack,
        public string $title,
        public string $description,
        public ?string $template,
        public array $fields,
        public array $events,
        public array $context,
    ) {
    }

    /**
     * @param array<string, mixed> $step
     */
    public static function fromPayload(array $step): self
    {
        $ui = ApiRequest::assoc((array) ($step['ui'] ?? []));
        $text = static fn (array $data, string $key): string => is_string($data[$key] ?? null) ? $data[$key] : '';
        $events = [];
        foreach (is_array($step['events'] ?? null) ? $step['events'] : [] as $event) {
            if (is_array($event)) {
                $events[$text($event, 'event')] = $text($event, 'label');
            }
        }
        $template = $text($ui, 'template') ?: $text($ui, 'templateId');

        return new self(
            $text($step, 'instanceId'),
            $text($step, 'step'),
            $text($step, 'type'),
            $text($step, 'status'),
            ($step['interactive'] ?? null) === true,
            ($step['finished'] ?? null) === true,
            ($step['canGoBack'] ?? null) === true,
            $text($ui, 'title') ?: $text($step, 'step'),
            $text($ui, 'description'),
            $template === '' ? null : $template,
            FormField::listFrom($ui['fields'] ?? null),
            $events,
            ApiRequest::assoc((array) ($step['context'] ?? [])),
        );
    }

    public function isForm(): bool
    {
        return $this->interactive && !$this->finished && $this->status === 'waiting_event';
    }

    /** Schlüssel des Texts für einen Schritt ohne Formular, wie im Client. */
    public function stateMessageKey(): string
    {
        return match (true) {
            $this->finished => 'status.instance.finishedText.' . $this->status,
            $this->status === 'waiting_event' && !$this->interactive => match ($this->type) {
                'approval' => 'runner.waitingApproval',
                'tasks' => 'runner.waitingTasks',
                default => 'runner.waitingSub',
            },
            default => 'status.instance.waitingText.' . $this->status,
        };
    }
}
