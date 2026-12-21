<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Query\Builder;
use WorkflowEngine\Exception\WorkflowException;

/**
 * Hilfen für Zeilen und Unterabfragen der Ablage (ADR 17).
 *
 * @internal
 */
final class Rows
{
    private function __construct()
    {
    }

    /**
     * Macht aus einer Abfrage die Unterabfrage «Anzahl der Zeilen», etwa für
     * `selectSub(Rows::count($q), 'total')`. Den Text erzeugt die Grammatik des Builders
     * (`select count(*) as aggregate …`), wie bei `$q->count()`, nur ohne auszuführen.
     */
    public static function count(Builder $query): Builder
    {
        $query->aggregate = ['function' => 'count', 'columns' => ['*']];

        return $query;
    }

    /**
     * @return array<string, mixed>
     */
    public static function of(mixed $row): array
    {
        $out = [];
        foreach (is_object($row) ? get_object_vars($row) : (is_array($row) ? $row : []) as $key => $value) {
            $out[(string) $key] = $value;
        }

        return $out;
    }

    /**
     * @param iterable<mixed> $rows
     *
     * @return list<array<string, mixed>>
     */
    public static function all(iterable $rows): array
    {
        $out = [];
        foreach ($rows as $row) {
            $out[] = self::of($row);
        }

        return $out;
    }

    /**
     * Text einer Pflichtspalte; fehlt sie, ist die Ablage beschädigt.
     *
     * @param array<string, mixed> $row
     */
    public static function str(array $row, string $key): string
    {
        $value = $row[$key] ?? null;
        if (is_string($value)) {
            return $value;
        }
        if (is_int($value) || is_float($value)) {
            return (string) $value;
        }

        throw new WorkflowException("Spalte '{$key}' fehlt oder ist kein Text.");
    }

    /**
     * Zahl einer Pflichtspalte.
     *
     * @param array<string, mixed> $row
     */
    public static function int(array $row, string $key): int
    {
        $value = $row[$key] ?? null;
        if (is_int($value)) {
            return $value;
        }
        if (is_string($value) && is_numeric($value)) {
            return (int) $value;
        }

        throw new WorkflowException("Spalte '{$key}' fehlt oder ist keine Zahl.");
    }

    /**
     * Text oder '' (für Spalten, die fehlen oder leer sein dürfen).
     *
     * @param array<array-key, mixed> $row
     */
    public static function text(array $row, string $key): string
    {
        $value = $row[$key] ?? null;

        return is_scalar($value) ? (string) $value : '';
    }

    /**
     * @param array<array-key, mixed> $row
     */
    public static function nullableText(array $row, string $key): ?string
    {
        $value = $row[$key] ?? null;

        return is_string($value) ? $value : null;
    }

    /**
     * JSON-Spalte als Array ([] bei leer oder ungültig).
     *
     * @param array<array-key, mixed> $row
     *
     * @return array<mixed>
     */
    public static function json(array $row, string $key): array
    {
        $value = $row[$key] ?? null;
        if (!is_string($value) || $value === '') {
            return [];
        }
        $decoded = json_decode($value, true);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @param array<mixed> $data
     *
     * @return array<string, mixed>
     */
    public static function stringKeys(array $data): array
    {
        $out = [];
        foreach ($data as $key => $value) {
            $out[(string) $key] = $value;
        }

        return $out;
    }

    /** JSON für die Ablage; ein leeres Array wird `{}`. */
    public static function encode(mixed $value, bool $emptyAsObject = true): string
    {
        return json_encode(
            $emptyAsObject && $value === [] ? new \stdClass() : $value,
            JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE,
        );
    }
}
