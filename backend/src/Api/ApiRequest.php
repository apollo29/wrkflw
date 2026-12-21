<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Eingabe-DTO der Anwendungsschicht: was ein Adapter (Slim, Laravel, …) aus der Anfrage
 * herausliest. Kein PSR-7, keine Framework-Klassen.
 *
 * Die Zugriffe prüfen und formen die Eingaben; Fehler werden zu
 * {@see RequestValidationException} (422, ADR 11).
 */
final readonly class ApiRequest
{
    /** @var array<string, string> */
    public array $args;

    /** @var array<string, mixed> */
    public array $query;

    /** @var array<string, mixed> */
    public array $body;

    /**
     * @param Access|null          $access         null = nicht angemeldet (401)
     * @param array<mixed>         $args           Platzhalter des Pfads, z. B. `id` aus `/instances/{id}`
     * @param array<mixed>         $query          Query-Parameter
     * @param mixed                $body           geparster JSON-Body; alles ausser einem Objekt gilt als leer
     * @param string|null          $idempotencyKey Header `Idempotency-Key`
     */
    public function __construct(
        public ?Access $access = null,
        array $args = [],
        array $query = [],
        mixed $body = [],
        public ?string $idempotencyKey = null,
    ) {
        $this->args = array_map(static fn (mixed $v): string => is_scalar($v) ? (string) $v : '', self::assoc($args));
        $this->query = self::assoc($query);
        $this->body = self::assoc($body);
    }

    /** Die handelnde Person; die Anwendungsschicht ruft Handler nur mit Zugriff auf. */
    public function access(): Access
    {
        return $this->access ?? throw new \LogicException('Kein Zugriff ermittelt.');
    }

    public function arg(string $key): string
    {
        return $this->args[$key] ?? '';
    }

    public function intArg(string $key): int
    {
        $value = $this->args[$key] ?? '';
        if (preg_match('/^\d{1,9}$/', $value) !== 1) {
            throw RequestValidationException::field($key, "'{$key}' muss eine positive ganze Zahl sein.");
        }

        return (int) $value;
    }

    public function query(string $key): ?string
    {
        $value = $this->query[$key] ?? null;

        return is_string($value) && $value !== '' ? $value : null;
    }

    public function queryInt(string $key, int $default, int $min, int $max): int
    {
        $value = $this->query($key);
        if ($value === null) {
            return $default;
        }
        if (preg_match('/^-?\d+$/', $value) !== 1) {
            throw RequestValidationException::field($key, "'{$key}' muss eine ganze Zahl sein.");
        }

        return max($min, min($max, (int) $value));
    }

    /** Ein Textfeld des Bodys; alles andere als Text gilt als fehlend. */
    public function string(string $key): ?string
    {
        return self::stringOf($this->body, $key);
    }

    /** Ein Textfeld, das nicht leer sein darf (sonst 422 mit dem Feld). */
    public function required(string $key): string
    {
        $value = $this->string($key);
        if ($value === null || trim($value) === '') {
            throw RequestValidationException::field($key, "Das Feld '{$key}' ist erforderlich.");
        }

        return $value;
    }

    /**
     * Ein Objekt im Body, z. B. `context` oder `payload`; fehlt es, ein leeres.
     *
     * @return array<string, mixed>
     */
    public function object(string $key): array
    {
        return self::assoc($this->body[$key] ?? null);
    }

    /**
     * @return array<string, mixed>
     */
    public static function assoc(mixed $value): array
    {
        if (!is_array($value)) {
            return [];
        }
        $out = [];
        foreach ($value as $key => $item) {
            $out[(string) $key] = $item;
        }

        return $out;
    }

    /**
     * @param array<string, mixed> $data
     */
    public static function stringOf(array $data, string $key): ?string
    {
        $value = $data[$key] ?? null;

        return is_string($value) ? $value : null;
    }
}
