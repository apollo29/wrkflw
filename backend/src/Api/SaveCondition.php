<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Freiwillige Bedingung beim Speichern: `create: true` legt nur neu an, `revision` ersetzt nur den
 * gelesenen Stand. Ohne beides ersetzt die Anfrage ohne Rückfrage.
 */
final readonly class SaveCondition
{
    private function __construct(public bool $create, public ?string $revision)
    {
    }

    /**
     * Falsche Typen lehnt die API ab: Still übergangen, überschriebe die Anfrage doch.
     *
     * @param array<string, mixed> $body
     */
    public static function fromBody(array $body): self
    {
        $create = $body['create'] ?? false;
        if (!is_bool($create)) {
            throw RequestValidationException::field('create', "'create' muss true oder false sein.");
        }
        $revision = $body['revision'] ?? null;
        if ($revision !== null && (!is_string($revision) || $revision === '')) {
            throw RequestValidationException::field('revision', "'revision' muss der Stand aus der gelesenen Fassung sein.");
        }
        if ($create && $revision !== null) {
            throw RequestValidationException::field('revision', 'Was neu ist, hat noch keinen Stand.');
        }

        return new self($create, $revision);
    }

    public function isSet(): bool
    {
        return $this->create || $this->revision !== null;
    }
}
