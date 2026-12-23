<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Exception\InvalidDefinitionException;

/**
 * Ein Übergang zum nächsten Schritt, optional an eine Bedingung (`when`) und bei
 * interaktiven Schritten an ein Ereignis (`event`) gebunden.
 *
 * `skipRequired` nimmt das Ereignis von der Pflichtfeld-Prüfung aus (ADR 15), etwa für
 * einen Knopf «Abbrechen», der auch mit leeren Pflichtfeldern gehen soll.
 */
final readonly class Transition
{
    /** Ereignis am Übergang einer Freigabe, den eine Ablehnung nimmt (ADR 29). */
    public const string REJECT = 'reject';

    public function __construct(
        public string $to,
        public string $when = 'true',
        public ?string $event = null,
        public ?string $label = null,
        public bool $skipRequired = false,
    ) {
    }

    /**
     * @param array<mixed> $d
     */
    public static function fromArray(array $d, string $stepName): self
    {
        $to = $d['to'] ?? null;
        if (!is_string($to) || $to === '') {
            throw InvalidDefinitionException::single("Schritt '{$stepName}' hat einen Übergang ohne Ziel.");
        }

        $when = $d['when'] ?? 'true';
        if (!is_string($when) || trim($when) === '') {
            throw InvalidDefinitionException::single("Schritt '{$stepName}': Übergang nach '{$to}' hat eine ungültige Bedingung.");
        }

        $event = $d['event'] ?? null;
        if ($event !== null && (!is_string($event) || $event === '')) {
            throw InvalidDefinitionException::single("Schritt '{$stepName}': Übergang nach '{$to}' hat ein ungültiges Ereignis.");
        }

        $label = $d['label'] ?? null;

        $skip = $d['skipRequired'] ?? false;
        if (!is_bool($skip)) {
            throw InvalidDefinitionException::single("Schritt '{$stepName}': Übergang nach '{$to}' hat ein ungültiges 'skipRequired' (erwartet: true oder false).");
        }
        if ($skip && $event === null) {
            throw InvalidDefinitionException::single("Schritt '{$stepName}': 'skipRequired' gibt es nur an einem Übergang mit Ereignis (Übergang nach '{$to}').");
        }

        return new self($to, $when, $event, is_string($label) && $label !== '' ? $label : null, $skip);
    }

    public function isConditional(): bool
    {
        return trim($this->when) !== 'true';
    }

    public function isRejection(): bool
    {
        return $this->event === self::REJECT;
    }

    /**
     * @return array<string, string|true>
     */
    public function toArray(): array
    {
        $out = ['to' => $this->to];
        if ($this->when !== 'true') {
            $out['when'] = $this->when;
        }
        if ($this->event !== null) {
            $out['event'] = $this->event;
        }
        if ($this->label !== null) {
            $out['label'] = $this->label;
        }
        if ($this->skipRequired) {
            $out['skipRequired'] = true;
        }

        return $out;
    }
}
