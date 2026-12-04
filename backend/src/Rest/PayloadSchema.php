<?php

declare(strict_types=1);

namespace WorkflowEngine\Rest;

use Opis\JsonSchema\Errors\ValidationError;
use Opis\JsonSchema\Exceptions\SchemaException;
use Opis\JsonSchema\Validator;

/**
 * Das JSON Schema des Payloads eines Endpunkts (ADR 14). Unterstützt wird, was sich im
 * Editor Feld für Feld zuordnen lässt: `type`, `properties`, `required`, `items`, interne
 * Referenzen (`#/$defs/…`) und alle Prüfregeln (`format`, `enum`, Längen, Grenzen …).
 * Varianten (`oneOf`, `anyOf`, `allOf`, `not`, `if`) und externe Referenzen werden beim
 * Speichern abgewiesen.
 *
 * Geprüft wird mit opis/json-schema (Draft 2020-12).
 */
final readonly class PayloadSchema
{
    private const array VARIANTS = ['oneOf', 'anyOf', 'allOf', 'not', 'if', 'then', 'else', 'dependentSchemas', 'patternProperties', 'prefixItems'];

    private const int MAX_ERRORS = 20;

    private const array TYPES = ['string', 'number', 'integer', 'boolean', 'object', 'array', 'null'];

    /**
     * @param string               $json  das Schema als Text, wie gespeichert
     * @param array<string, mixed> $array dasselbe Schema als Array, zum Durchlaufen
     */
    private function __construct(
        public string $json,
        private array $array,
    ) {
    }

    /**
     * @throws RestSpecException wenn das Schema kein gültiges oder kein unterstütztes ist
     */
    public static function fromJson(string $json): self
    {
        try {
            $data = json_decode($json, true, 64, JSON_THROW_ON_ERROR);
            $object = json_decode($json, false, 64, JSON_THROW_ON_ERROR);
        } catch (\JsonException) {
            throw new RestSpecException('Das Schema ist kein gültiges JSON.');
        }
        if (!is_array($data) || array_is_list($data) || !$object instanceof \stdClass) {
            throw new RestSpecException('Das Schema muss ein JSON-Objekt sein.');
        }
        /** @var array<string, mixed> $data */
        $schema = new self(json_encode($object, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES), $data);
        if (($data['type'] ?? null) !== 'object') {
            throw new RestSpecException('Die Wurzel des Schemas muss ein Objekt sein ("type": "object").');
        }
        $schema->check($data, '', 0);

        try {
            (new Validator())->validate(new \stdClass(), $object);
        } catch (SchemaException $e) {
            throw new RestSpecException('Das Schema ist ungültig: ' . $e->getMessage());
        }

        return $schema;
    }

    /**
     * @return array<string, mixed>
     */
    public function root(): array
    {
        return $this->array;
    }

    /**
     * Folgt einer internen Referenz; ein Knoten ohne `$ref` kommt unverändert zurück.
     *
     * @param array<mixed> $node
     *
     * @return array<mixed>
     */
    public function resolve(array $node, int $depth = 0): array
    {
        $ref = $node['$ref'] ?? null;
        if (!is_string($ref)) {
            return $node;
        }
        if ($depth > 16) {
            throw new RestSpecException("Die Referenz '{$ref}' verweist im Kreis.");
        }
        $target = $this->pointer($ref) ?? throw new RestSpecException("Die Referenz '{$ref}' gibt es im Schema nicht.");

        return $this->resolve($target, $depth + 1);
    }

    /**
     * Pflichtfelder, die die Zuordnung nicht belegt, als Punkt-Pfade. Ein Pflicht-Objekt
     * wird durchlaufen; ein optionales nicht, seine Pflichtfelder gelten nur, wenn es
     * gesendet wird (das prüft der Durchlauf).
     *
     * @param array<mixed> $mapping
     *
     * @return list<string>
     */
    public function unmappedRequired(array $mapping): array
    {
        return $this->missing($this->array, $mapping, '');
    }

    /**
     * @param array<mixed> $node
     * @param array<mixed> $map
     *
     * @return list<string>
     */
    private function missing(array $node, array $map, string $prefix): array
    {
        $node = $this->resolve($node);
        $properties = is_array($node['properties'] ?? null) ? $node['properties'] : [];
        $missing = [];
        foreach (is_array($node['required'] ?? null) ? $node['required'] : [] as $name) {
            if (!is_string($name)) {
                continue;
            }
            $child = is_array($properties[$name] ?? null) ? $this->resolve($properties[$name]) : [];
            $value = $map[$name] ?? null;
            $isObject = ($child['type'] ?? null) === 'object' || isset($child['properties']);
            if ($isObject && is_array($value) && !array_key_exists('value', $value)) {
                array_push($missing, ...$this->missing($child, $value, $prefix . $name . '.'));
            } elseif (!self::mapped($value)) {
                $missing[] = $prefix . $name;
            }
        }

        return $missing;
    }

    private static function mapped(mixed $value): bool
    {
        if (is_string($value)) {
            return trim($value) !== '';
        }
        if (is_array($value)) {
            if (array_key_exists('value', $value)) {
                return $value['value'] !== null && $value['value'] !== '';
            }
            if (array_key_exists('each', $value)) {
                return is_string($value['each']) && trim($value['each']) !== '';
            }
            if (array_key_exists('items', $value)) {
                return is_array($value['items']) && $value['items'] !== [];
            }

            return $value !== [];
        }

        return $value !== null;
    }

    /**
     * Prüft einen fertigen Payload. Die Fehler nennen Pfad und Regel, nie Werte.
     *
     * @return list<array{path: string, rule: string}>
     */
    public function validate(mixed $payload): array
    {
        $validator = new Validator();
        $validator->setMaxErrors(self::MAX_ERRORS);
        $validator->setStopAtFirstError(false);
        $schema = json_decode($this->json, false, 64, JSON_THROW_ON_ERROR);
        if (!$schema instanceof \stdClass) {
            throw new RestSpecException('Das Schema muss ein JSON-Objekt sein.');
        }
        $data = json_decode(json_encode($payload, JSON_THROW_ON_ERROR), false, 64, JSON_THROW_ON_ERROR);
        try {
            $error = $validator->validate($data, $schema)->error();
        } catch (SchemaException $e) {
            throw new RestSpecException('Das Schema ist ungültig: ' . $e->getMessage());
        }
        if ($error === null) {
            return [];
        }
        $errors = [];
        self::collect($error, $errors);

        return array_values(array_unique($errors, SORT_REGULAR));
    }

    /**
     * @param list<array{path: string, rule: string}> $errors
     */
    private static function collect(ValidationError $error, array &$errors): void
    {
        $sub = $error->subErrors();
        if ($sub !== []) {
            foreach ($sub as $child) {
                if ($child instanceof ValidationError) {
                    self::collect($child, $errors);
                }
            }

            return;
        }
        $path = array_map(strval(...), $error->data()->fullPath());
        if ($error->keyword() === 'required') {
            $missing = $error->args()['missing'] ?? [];
            foreach (is_array($missing) ? $missing : [$missing] as $name) {
                $errors[] = ['path' => implode('.', [...$path, is_scalar($name) ? (string) $name : '']), 'rule' => 'required'];
            }

            return;
        }
        $errors[] = ['path' => implode('.', $path), 'rule' => $error->keyword()];
    }

    /**
     * @param array<mixed> $node
     */
    private function check(array $node, string $path, int $depth): void
    {
        if ($depth > 32) {
            throw new RestSpecException('Das Schema ist zu tief verschachtelt.');
        }
        $where = $path === '' ? 'an der Wurzel' : "bei '{$path}'";
        foreach (self::VARIANTS as $keyword) {
            if (array_key_exists($keyword, $node)) {
                throw new RestSpecException("Das Schema verwendet {$keyword} {$where}; Varianten lassen sich nicht zuordnen.");
            }
        }
        $types = $node['type'] ?? [];
        foreach (is_array($types) ? $types : [$types] as $type) {
            if (!is_string($type) || !in_array($type, self::TYPES, true)) {
                throw new RestSpecException('Das Schema ist ungültig: unbekannter Typ ' . json_encode($type) . " {$where}.");
            }
        }
        if (array_key_exists('required', $node) && (!is_array($node['required']) || !array_is_list($node['required']) || array_filter($node['required'], is_string(...)) !== $node['required'])) {
            throw new RestSpecException("Das Schema ist ungültig: «required» muss eine Liste von Feldnamen sein {$where}.");
        }
        foreach (['properties', 'items'] as $keyword) {
            if (array_key_exists($keyword, $node) && (!is_array($node[$keyword]) || ($node[$keyword] !== [] && array_is_list($node[$keyword])))) {
                throw new RestSpecException("Das Schema ist ungültig: «{$keyword}» muss ein Objekt sein {$where}.");
            }
        }
        if (array_key_exists('$ref', $node)) {
            $ref = $node['$ref'];
            if (!is_string($ref) || !str_starts_with($ref, '#/')) {
                throw new RestSpecException("Nur interne Referenzen (#/\$defs/…) sind erlaubt {$where}.");
            }
            if ($this->pointer($ref) === null) {
                throw new RestSpecException("Die Referenz '{$ref}' gibt es im Schema nicht.");
            }
        }
        foreach (['properties', '$defs', 'definitions'] as $container) {
            foreach (is_array($node[$container] ?? null) ? $node[$container] : [] as $name => $child) {
                if (is_array($child)) {
                    $this->check($child, $container === 'properties' ? ltrim($path . '.' . $name, '.') : (string) $name, $depth + 1);
                }
            }
        }
        if (is_array($node['items'] ?? null)) {
            $this->check($node['items'], $path . '[]', $depth + 1);
        }
    }

    /**
     * @return array<mixed>|null
     */
    private function pointer(string $ref): ?array
    {
        if (!str_starts_with($ref, '#/')) {
            return null;
        }
        $node = $this->array;
        foreach (explode('/', substr($ref, 2)) as $segment) {
            $key = str_replace(['~1', '~0'], ['/', '~'], rawurldecode($segment));
            if (!is_array($node) || !array_key_exists($key, $node)) {
                return null;
            }
            $node = $node[$key];
        }

        return is_array($node) ? $node : null;
    }
}
