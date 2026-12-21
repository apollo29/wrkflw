<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Ergebnis-DTO der Anwendungsschicht: Status, Nutzlast und Header. Der Adapter schreibt die
 * Nutzlast als JSON; `null` heisst «ohne Body» (204).
 */
final readonly class ApiResult
{
    /**
     * @param array<string, string> $headers
     */
    public function __construct(
        public int $status,
        public mixed $payload,
        public array $headers = [],
    ) {
    }

    public static function ok(mixed $payload): self
    {
        return new self(200, $payload);
    }

    public static function created(mixed $payload): self
    {
        return new self(201, $payload);
    }

    public static function noContent(): self
    {
        return new self(204, null);
    }

    /** Zeitpunkte im Format der API (ISO 8601 mit Zone). */
    public static function time(?\DateTimeImmutable $time): ?string
    {
        return $time?->format(\DateTimeInterface::ATOM);
    }
}
