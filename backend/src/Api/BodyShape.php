<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Erwarteter Typ eines Feldes im Body. Fehlt ein Feld oder ist es `null`, prüft es niemand hier: ob
 * es nötig ist, wissen die Handler.
 *
 * @internal
 */
final readonly class BodyShape
{
    /**
     * @param \Closure(mixed): bool $accepts
     * @param array<string, self>   $fields bekannte Felder eines Objekts
     * @param self|null             $items  Typ jedes Eintrags einer Liste oder Zuordnung
     */
    private function __construct(
        private string $expected,
        private \Closure $accepts,
        private array $fields = [],
        private ?self $items = null,
        private bool $named = false,
    ) {
    }

    public static function text(): self
    {
        return new self('ein Text', is_string(...));
    }

    public static function flag(): self
    {
        return new self('true oder false', is_bool(...));
    }

    public static function integer(): self
    {
        return new self('eine ganze Zahl', is_int(...));
    }

    /** Text oder Zahl, wo beides denselben Wert meint. */
    public static function textOrNumber(): self
    {
        return new self('ein Text oder eine Zahl', static fn (mixed $v): bool => is_string($v) || is_int($v) || is_float($v));
    }

    /** Text, Zahl, true oder false. */
    public static function value(): self
    {
        return new self('ein einzelner Wert', is_scalar(...));
    }

    public static function textOrObject(): self
    {
        return new self('ein Text oder ein Objekt', static fn (mixed $v): bool => is_string($v) || self::isObject($v));
    }

    /**
     * @param array<string, self> $fields weitere Felder bleiben erlaubt
     */
    public static function object(array $fields = []): self
    {
        return new self('ein Objekt', self::isObject(...), $fields);
    }

    /** Objekt mit freien Namen, alle Werte vom selben Typ. */
    public static function map(self $items): self
    {
        return new self('ein Objekt', self::isObject(...), items: $items, named: true);
    }

    public static function list(self $items): self
    {
        return new self('eine Liste', static fn (mixed $v): bool => is_array($v) && array_is_list($v), items: $items);
    }

    /**
     * Freie Namen erscheinen als `*`, damit nichts aus dem Body in der Meldung steht.
     *
     * @return array<string, list<string>> Feld => Meldungen, leer = in Ordnung
     */
    public function errors(mixed $value, string $path = ''): array
    {
        if ($value === null) {
            return [];
        }
        if (!($this->accepts)($value)) {
            return [$path => ["'{$path}' muss {$this->expected} sein."]];
        }
        if (!is_array($value)) {
            return [];
        }
        $prefix = $path === '' ? '' : "{$path}.";
        $errors = [];
        foreach ($this->fields as $name => $field) {
            $errors += $field->errors($value[$name] ?? null, $prefix . $name);
        }
        if ($this->items !== null) {
            foreach ($value as $key => $item) {
                $errors += $this->items->errors($item, $prefix . ($this->named ? '*' : $key));
            }
        }

        return $errors;
    }

    /** `{}` und `[]` sind nach dem Lesen dasselbe; beides gilt als leeres Objekt. */
    private static function isObject(mixed $value): bool
    {
        return is_array($value) && ($value === [] || !array_is_list($value));
    }
}
