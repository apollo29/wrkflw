<?php

declare(strict_types=1);

namespace WorkflowEngine\Rest;

/**
 * Ein Endpunkt einer REST-Verbindung für den Schritt «API-Aufruf» (ADR 14): Methode, Pfad
 * mit Parametern wie `/kunden/{kundeId}/kontakte`, das JSON Schema des Payloads und die
 * Felder der Antwort, die ein Ablauf übernehmen darf.
 *
 * Wie bei den REST-Datenmodellen steht ausdrücklich da, was aus der Antwort in den
 * Kontext kommt; «alles» gibt es nicht, weil der Kontext auf öffentlichen Seiten
 * sichtbar sein kann.
 */
final readonly class RestEndpoint
{
    public const array METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

    public const array BODY_METHODS = ['POST', 'PUT', 'PATCH'];

    private const string NAME_PATTERN = '/^[A-Za-z_][A-Za-z0-9_-]{0,63}$/';

    private const string FIELD_PATTERN = '/^[A-Za-z_][A-Za-z0-9_]{0,63}$/';

    private const string RESPONSE_PATH_PATTERN = '/^[A-Za-z0-9_-]+(\.[A-Za-z0-9_-]+)*$/';

    private const string PARAM_PATTERN = '/\{([A-Za-z_][A-Za-z0-9_]*)\}/';

    public string $method;

    public string $path;

    /**
     * @param list<array{name: string, path: string}> $responseFields
     */
    public function __construct(
        public string $name,
        public string $label,
        public string $connectionId,
        string $method,
        string $path,
        public ?PayloadSchema $schema = null,
        public array $responseFields = [],
    ) {
        if (preg_match(self::NAME_PATTERN, $name) !== 1) {
            throw new RestSpecException('Der Name besteht aus Buchstaben, Ziffern, _ und - und beginnt mit einem Buchstaben.');
        }
        $this->method = strtoupper(trim($method));
        if (!in_array($this->method, self::METHODS, true)) {
            throw new RestSpecException("Unbekannte Methode '{$method}'.");
        }
        $this->path = trim($path);
        if ($this->path === '' || str_contains($this->path, '://') || str_starts_with($this->path, '//')) {
            throw new RestSpecException('Der Pfad ist relativ zur Basis-Adresse der Verbindung, z. B. /kunden/{kundeId}.');
        }
        if ($schema !== null && !in_array($this->method, self::BODY_METHODS, true)) {
            throw new RestSpecException("Ein Payload-Schema gibt es nur bei POST, PUT und PATCH, nicht bei {$this->method}.");
        }
        $names = [];
        foreach ($responseFields as $field) {
            if (preg_match(self::FIELD_PATTERN, $field['name']) !== 1) {
                throw new RestSpecException("Antwort-Feld '{$field['name']}': der Name besteht aus Buchstaben, Ziffern und _.");
            }
            if (isset($names[$field['name']])) {
                throw new RestSpecException("Antwort-Feld '{$field['name']}' kommt doppelt vor.");
            }
            if (preg_match(self::RESPONSE_PATH_PATTERN, $field['path']) !== 1) {
                throw new RestSpecException("Antwort-Feld '{$field['name']}': der Pfad '{$field['path']}' ist ungültig (z. B. data.id).");
            }
            $names[$field['name']] = true;
        }
    }

    /**
     * Die Parameter im Pfad, etwa `kundeId` in `/kunden/{kundeId}`.
     *
     * @return list<string>
     */
    public function pathParams(): array
    {
        preg_match_all(self::PARAM_PATTERN, $this->path, $m);

        return array_values(array_unique($m[1]));
    }

    /**
     * @param array<string, string> $params Werte der Pfad-Parameter, werden kodiert
     * @param array<string, string> $query
     */
    public function url(string $baseUrl, array $params, array $query = []): string
    {
        $path = preg_replace_callback(self::PARAM_PATTERN, static fn (array $m): string => rawurlencode($params[$m[1]] ?? ''), $this->path) ?? $this->path;
        $url = rtrim($baseUrl, '/') . '/' . ltrim($path, '/');

        return $query === [] ? $url : $url . (str_contains($url, '?') ? '&' : '?') . http_build_query($query, '', '&', PHP_QUERY_RFC3986);
    }

    /**
     * @param array<mixed> $d
     */
    public static function fromArray(array $d): self
    {
        $text = static fn (string $key, string $default = ''): string => is_string($d[$key] ?? null) ? trim($d[$key]) : $default;
        $name = $text('name');
        $connection = $text('connection');
        if ($name === '' || $connection === '') {
            throw new RestSpecException('Name und Verbindung sind Pflicht.');
        }

        $raw = $d['requestSchema'] ?? null;
        $schema = match (true) {
            is_string($raw) && trim($raw) !== '' => PayloadSchema::fromJson($raw),
            is_array($raw) && $raw !== [] => PayloadSchema::fromJson(json_encode($raw, JSON_THROW_ON_ERROR)),
            default => null,
        };

        $fields = [];
        foreach (is_array($d['responseFields'] ?? null) ? $d['responseFields'] : [] as $f) {
            if (!is_array($f) || !is_string($f['name'] ?? null) || trim($f['name']) === '') {
                throw new RestSpecException('Ein Antwort-Feld hat keinen Namen.');
            }
            $path = is_string($f['path'] ?? null) && trim($f['path']) !== '' ? trim($f['path']) : trim($f['name']);
            $fields[] = ['name' => trim($f['name']), 'path' => $path];
        }

        return new self($name, $text('label', $name) !== '' ? $text('label', $name) : $name, $connection, $text('method', 'POST'), $text('path'), $schema, $fields);
    }

    /**
     * @return array{name: string, label: string, connection: string, method: string, path: string, pathParams: list<string>, requestSchema: ?string, responseFields: list<array{name: string, path: string}>}
     */
    public function toArray(): array
    {
        return [
            'name' => $this->name,
            'label' => $this->label,
            'connection' => $this->connectionId,
            'method' => $this->method,
            'path' => $this->path,
            'pathParams' => $this->pathParams(),
            'requestSchema' => $this->schema?->json,
            'responseFields' => $this->responseFields,
        ];
    }
}
