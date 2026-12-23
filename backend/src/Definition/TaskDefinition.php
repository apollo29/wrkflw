<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Exception\InvalidDefinitionException;

/** Eine Aufgabe an einem Schritt der Art `tasks` (ADR 26). */
final readonly class TaskDefinition
{
    /**
     * @param string   $key     eindeutig je Schritt
     * @param string   $title   fester Text, ohne Platzhalter
     * @param string   $role    wer diese Rolle hat, erledigt sie
     * @param int|null $dueDays Frist in Tagen ab dem Erreichen des Schritts
     */
    public function __construct(
        public string $key,
        public string $title,
        public string $role,
        public ?int $dueDays = null,
    ) {
    }

    /**
     * Fehlende Texte bleiben leer; die meldet {@see TaskSteps::check()} am Schritt.
     *
     * @return list<self>
     */
    public static function listFrom(mixed $raw, string $step): array
    {
        if (!is_array($raw) || !array_is_list($raw)) {
            throw InvalidDefinitionException::single("Schritt '{$step}' hat ungültige Aufgaben (erwartet: eine Liste).");
        }
        $out = [];
        foreach ($raw as $entry) {
            if (!is_array($entry)) {
                throw InvalidDefinitionException::single("Schritt '{$step}' enthält eine Aufgabe, die kein Objekt ist.");
            }
            $texts = [];
            foreach (['key', 'title', 'role'] as $name) {
                $value = $entry[$name] ?? '';
                if (!is_string($value)) {
                    throw InvalidDefinitionException::single("Schritt '{$step}': '{$name}' einer Aufgabe muss Text sein.");
                }
                $texts[] = trim($value);
            }
            $dueDays = $entry['dueDays'] ?? null;
            if ($dueDays !== null && !is_int($dueDays)) {
                throw InvalidDefinitionException::single("Schritt '{$step}' hat eine Aufgabe mit ungültiger Frist.");
            }
            $out[] = new self($texts[0], $texts[1], $texts[2], $dueDays);
        }

        return $out;
    }

    /**
     * @return array<string, string|int>
     */
    public function toArray(): array
    {
        return ['key' => $this->key, 'title' => $this->title, 'role' => $this->role]
            + ($this->dueDays === null ? [] : ['dueDays' => $this->dueDays]);
    }
}
