<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Das Ergebnis einer Aktion: Werte für den Kontext, optional ein Kind-Durchlauf, auf
 * dessen Ende der Ablauf warten soll, oder eine abgelehnte Eingabe.
 *
 * Abgelehnt werden kann nur an einem interaktiven Schritt (ADR 13): die Engine übernimmt
 * den Kontext, der Schritt bleibt stehen, und der Aufrufer erfährt je Feld den Grund.
 */
final readonly class ActionResult
{
    /**
     * @param array<string, mixed>  $context
     * @param array<string, string> $fieldErrors Feldname => Meldung für die Person
     */
    private function __construct(
        public array $context,
        public ?string $awaitChildId,
        public array $fieldErrors = [],
    ) {
    }

    /**
     * @param array<string, mixed> $context
     */
    public static function of(array $context = []): self
    {
        return new self($context, null);
    }

    /**
     * @param array<string, mixed> $context
     */
    public static function awaitChild(string $childId, array $context = []): self
    {
        return new self($context, $childId);
    }

    /**
     * Lehnt die Eingabe ab. Die Meldungen gehen an die Person; sie dürfen keine Daten aus
     * dem Kontext oder dem Datensatz enthalten.
     *
     * @param non-empty-array<string, string> $fieldErrors
     * @param array<string, mixed>            $context
     */
    public static function reject(array $fieldErrors, array $context = []): self
    {
        return new self($context, null, $fieldErrors);
    }

    public function isRejected(): bool
    {
        return $this->fieldErrors !== [];
    }
}
