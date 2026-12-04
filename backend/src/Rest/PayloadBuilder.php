<?php

declare(strict_types=1);

namespace WorkflowEngine\Rest;

use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Exception\PayloadInvalidException;

/**
 * Baut den Payload eines API-Aufrufs aus dem Schema des Endpunkts und der Zuordnung im
 * Schritt (ADR 14). Schema und Zuordnung werden gemeinsam durchlaufen.
 *
 * Zuordnung je Feld:
 * - Text: genau `{{variable}}` übernimmt den Wert mit seinem Typ, sonst wird der Text mit
 *   seinen Platzhaltern gefüllt. Danach wird in den Typ des Schemas umgewandelt
 *   («42» → 42, «ja» → true).
 * - Zahl oder Wahrheitswert: fester Wert. `{"value": …}` für einen festen Wert beliebiger Art.
 * - Objekt: die Zuordnung seiner Felder, verschachtelt.
 * - Array: `{"items": [ … ]}` feste Einträge oder `{"each": "{{liste}}", "item": … }` je
 *   Element einer Liste; im Element steht es als `{{item}}` bzw. `{{item.feld}}` bereit.
 *   Ein Array oder Objekt lässt sich auch als Ganzes mit `{{variable}}` übernehmen.
 *
 * Weglassen: ein Feld ohne Wert (nicht gesetzt, null, leerer Text) wird nicht gesendet,
 * ebenso ein Objekt, Array oder Array-Eintrag, das danach leer ist. `false` und `0` sind
 * Werte. Fehlt dadurch ein Pflichtfeld, meldet das die Prüfung gegen das Schema; ein
 * Pflicht-Objekt oder -Array bleibt leer stehen. Nicht zugeordnete Felder fehlen, ein
 * `default` des Schemas wird nicht eingesetzt.
 */
final readonly class PayloadBuilder
{
    private const array TRUE = ['1', 'true', 'ja', 'yes', 'on'];

    private const array FALSE = ['0', 'false', 'nein', 'no', 'off'];

    public function __construct(private PlaceholderRenderer $renderer = new PlaceholderRenderer())
    {
    }

    /**
     * @param array<mixed>         $mapping
     * @param array<string, mixed> $context öffentlicher Kontext des Durchlaufs
     *
     * @throws PayloadInvalidException wenn der Payload nicht zum Schema passt
     */
    public function build(PayloadSchema $schema, array $mapping, array $context, string $endpoint = 'payload'): \stdClass
    {
        $result = $this->object($schema, $schema->root(), $mapping, $context, true);
        $payload = $result[0] ?? new \stdClass();

        $errors = $schema->validate($payload);
        if ($errors !== []) {
            throw new PayloadInvalidException($endpoint, $errors);
        }

        return $payload;
    }

    /**
     * @param array<mixed>         $node
     * @param array<string, mixed> $context
     *
     * @return array{0: mixed}|null null heisst: weglassen
     */
    private function node(PayloadSchema $schema, array $node, mixed $map, array $context, bool $required): ?array
    {
        $node = $schema->resolve($node);
        $type = self::type($node);

        if (is_array($map) && self::isLiteral($map, $node, $type)) {
            $value = $map['value'];

            return is_string($value) ? $this->present($this->resolve($value, $context), $node, $required) : $this->present($value, $node, $required, true);
        }
        if (is_string($map)) {
            return $this->present($this->resolve($map, $context), $node, $required);
        }
        if (is_bool($map) || is_int($map) || is_float($map)) {
            return [self::convert($map, $node)];
        }
        if (!is_array($map)) {
            return null;
        }
        if ($type === 'array') {
            return $this->list($schema, $node, $map, $context, $required);
        }

        return $this->object($schema, $node, $map, $context, $required);
    }

    /**
     * @param array<mixed>         $node
     * @param array<mixed>         $map
     * @param array<string, mixed> $context
     *
     * @return array{0: \stdClass}|null
     */
    private function object(PayloadSchema $schema, array $node, array $map, array $context, bool $required): ?array
    {
        $properties = is_array($node['properties'] ?? null) ? $node['properties'] : [];
        $requiredNames = is_array($node['required'] ?? null) ? $node['required'] : [];
        $out = new \stdClass();
        foreach ($properties as $name => $child) {
            $name = (string) $name;
            if (!array_key_exists($name, $map) || !is_array($child)) {
                continue;
            }
            $result = $this->node($schema, $child, $map[$name], $context, in_array($name, $requiredNames, true));
            if ($result !== null) {
                $out->{$name} = $result[0];
            }
        }
        if (!$required && get_object_vars($out) === []) {
            return null;
        }

        return [$out];
    }

    /**
     * @param array<mixed>         $node
     * @param array<mixed>         $map
     * @param array<string, mixed> $context
     *
     * @return array{0: list<mixed>}|null
     */
    private function list(PayloadSchema $schema, array $node, array $map, array $context, bool $required): ?array
    {
        $items = is_array($node['items'] ?? null) ? $node['items'] : [];
        $values = [];
        if (array_key_exists('each', $map)) {
            $source = is_string($map['each']) ? PlaceholderRenderer::singlePlaceholder($map['each']) : null;
            $list = $source === null ? null : $this->renderer->lookup($source, $context);
            foreach (is_array($list) ? array_values($list) : [] as $element) {
                $result = $this->node($schema, $items, $map['item'] ?? null, ['item' => $element] + $context, false);
                if ($result !== null) {
                    $values[] = $result[0];
                }
            }
        } elseif (is_array($map['items'] ?? null)) {
            foreach ($map['items'] as $entry) {
                $result = $this->node($schema, $items, $entry, $context, false);
                if ($result !== null) {
                    $values[] = $result[0];
                }
            }
        } else {
            return null;
        }
        if (!$required && $values === []) {
            return null;
        }

        return [$values];
    }

    /**
     * Ein gefundener Wert, in den Typ des Schemas umgewandelt, oder null zum Weglassen.
     *
     * @param array<mixed> $node
     *
     * @return array{0: mixed}|null
     */
    private function present(mixed $value, array $node, bool $required, bool $literal = false): ?array
    {
        if ($value === null) {
            return $required && self::allowsNull($node) ? [null] : null;
        }
        if (is_string($value) && trim($value) === '') {
            return null;
        }
        if (!$literal && !$required && $value === []) {
            return null;
        }

        return [self::convert($value, $node)];
    }

    /**
     * @param array<string, mixed> $context
     */
    private function resolve(string $template, array $context): mixed
    {
        $single = PlaceholderRenderer::singlePlaceholder($template);

        return $single !== null ? $this->renderer->lookup($single, $context) : $this->renderer->render($template, $context);
    }

    /**
     * @param array<mixed> $map
     * @param array<mixed> $node
     */
    private static function isLiteral(array $map, array $node, ?string $type): bool
    {
        if (count($map) !== 1 || !array_key_exists('value', $map)) {
            return false;
        }
        // Ein Objekt mit einem Feld «value» wird verschachtelt zugeordnet.
        return $type !== 'object' || !is_array($node['properties'] ?? null) || !array_key_exists('value', $node['properties']);
    }

    /**
     * @param array<mixed> $node
     */
    private static function type(array $node): ?string
    {
        $type = $node['type'] ?? null;
        if (is_string($type)) {
            return $type;
        }
        foreach (is_array($type) ? $type : [] as $candidate) {
            if (is_string($candidate) && $candidate !== 'null') {
                return $candidate;
            }
        }
        if (isset($node['properties'])) {
            return 'object';
        }

        return isset($node['items']) ? 'array' : null;
    }

    /**
     * @param array<mixed> $node
     */
    private static function allowsNull(array $node): bool
    {
        $type = $node['type'] ?? null;

        return $type === 'null' || (is_array($type) && in_array('null', $type, true));
    }

    /**
     * @param array<mixed> $node
     */
    private static function convert(mixed $value, array $node): mixed
    {
        $text = is_string($value) ? trim($value) : null;

        return match (self::type($node)) {
            'string' => match (true) {
                is_bool($value) => $value ? 'true' : 'false',
                is_int($value), is_float($value) => (string) $value,
                default => self::json($value, false),
            },
            'integer' => match (true) {
                $text !== null && preg_match('/^-?\d+$/', $text) === 1 => (int) $text,
                is_float($value) && floor($value) === $value => (int) $value,
                default => self::json($value, false),
            },
            'number' => $text !== null && is_numeric($text) ? $text + 0 : self::json($value, false),
            'boolean' => match (true) {
                $text !== null && in_array(mb_strtolower($text), self::TRUE, true) => true,
                $text !== null && in_array(mb_strtolower($text), self::FALSE, true) => false,
                $value === 1 => true,
                $value === 0 => false,
                default => self::json($value, false),
            },
            'object' => self::json($value, true),
            default => self::json($value, false),
        };
    }

    /**
     * Arrays in JSON-Form: Liste bleibt Liste, alles andere wird ein Objekt.
     */
    private static function json(mixed $value, bool $asObject): mixed
    {
        if (!is_array($value)) {
            return $value;
        }
        if (!$asObject && array_is_list($value)) {
            return array_map(static fn (mixed $v): mixed => self::json($v, false), $value);
        }
        $object = new \stdClass();
        foreach ($value as $key => $v) {
            $object->{(string) $key} = self::json($v, false);
        }

        return $object;
    }
}
