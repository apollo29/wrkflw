<?php

declare(strict_types=1);

namespace WorkflowEngine\Publication;

/**
 * Eine öffentliche Adresse, über die Unbekannte einen Workflow starten. Der Name ist
 * der Teil der Adresse nach dem Präfix der Host-App, etwa `…/w/anmeldung`.
 */
final readonly class Publication
{
    /**
     * @param string|null           $validUntil  letzter gültiger Tag als `Y-m-d`, null = unbefristet
     * @param array<string, string> $fixedInputs Startangabe => fester Wert
     * @param list<string>          $urlInputs   Startangaben, die aus der Adresse kommen dürfen
     * @param bool                  $unreadable  die festen Eingaben liessen sich nicht entschlüsseln und fehlen
     *                                           hier (nur in der Liste, ADR 22); Speichern wird abgelehnt
     */
    public function __construct(
        public string $name,
        public string $definitionId,
        public string $title,
        public string $description,
        public bool $active,
        public ?string $validUntil,
        public array $fixedInputs,
        public array $urlInputs,
        public int $starts = 0,
        public ?\DateTimeImmutable $updatedAt = null,
        public bool $unreadable = false,
    ) {
    }

    /** Aktiv und am Tag von `$now` noch gültig; der letzte Tag zählt mit. */
    public function isOpen(\DateTimeImmutable $now): bool
    {
        return $this->active && ($this->validUntil === null || $now->format('Y-m-d') <= $this->validUntil);
    }

    public function withStarts(int $starts): self
    {
        return new self(
            $this->name,
            $this->definitionId,
            $this->title,
            $this->description,
            $this->active,
            $this->validUntil,
            $this->fixedInputs,
            $this->urlInputs,
            $starts,
            $this->updatedAt,
            $this->unreadable,
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(string $urlPrefix): array
    {
        return [
            'name' => $this->name,
            'definitionId' => $this->definitionId,
            'title' => $this->title,
            'description' => $this->description,
            'active' => $this->active,
            'validUntil' => $this->validUntil,
            // Ein leeres Objekt bleibt ein Objekt: `[]` käme als Liste an.
            'fixedInputs' => (object) $this->fixedInputs,
            'urlInputs' => $this->urlInputs,
            'starts' => $this->starts,
            'updatedAt' => $this->updatedAt?->format(\DATE_ATOM),
            'url' => $urlPrefix . $this->name,
        ] + ($this->unreadable ? ['unreadable' => true] : []);
    }
}
