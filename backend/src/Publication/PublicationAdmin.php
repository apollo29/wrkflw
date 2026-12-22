<?php

declare(strict_types=1);

namespace WorkflowEngine\Publication;

use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Exception\NotFoundException;

/**
 * Prüft und speichert Veröffentlichungen. Gelesen wird die aktive Version des Workflows, ohne
 * eine solche die neueste: Auch ein Entwurf darf schon eine Adresse bekommen. Ob er startbar
 * ist, entscheidet erst der Start. Die aktive Version kennt nur eine Ablage, die auch
 * {@see WorkflowRepositoryInterface} erfüllt; bei anderen zählt wie bis 4.0 die neueste.
 */
final readonly class PublicationAdmin
{
    /** Teil einer Adresse: Kleinbuchstaben und Ziffern, einzelne Bindestriche dazwischen. */
    private const string NAME_PATTERN = '/^[a-z0-9]+(?:-[a-z0-9]+)*$/';

    private const int NAME_MAX = 64;

    private const int TITLE_MAX = 255;

    private const int DESCRIPTION_MAX = 2000;

    private const int VALUE_MAX = 500;

    /**
     * @param list<string> $protectedInputs Startangaben, die die Host-App als Kennung liest
     *                                      (etwa eine Personen-ID). Sie dürfen einen festen
     *                                      Wert haben, aber nie aus der Adresse kommen: Wer
     *                                      die Adresse aufruft, ist unbekannt.
     */
    public function __construct(
        private PublicationRepositoryInterface $publications,
        private DefinitionRepositoryInterface $definitions,
        private array $protectedInputs = [],
    ) {
    }

    /**
     * @param array<string, mixed> $data
     *
     * @throws PublicationValidationException
     */
    public function save(array $data): Publication
    {
        $errors = [];
        $name = self::text($data['name'] ?? null);
        if ($name === '' || strlen($name) > self::NAME_MAX || preg_match(self::NAME_PATTERN, $name) !== 1) {
            self::error($errors, 'name', 'Nur Kleinbuchstaben, Ziffern und einzelne Bindestriche, höchstens 64 Zeichen.');
        }

        $definitionId = self::text($data['definitionId'] ?? null);
        $definition = $this->definition($definitionId);
        if ($definition === null) {
            self::error($errors, 'definitionId', 'Diesen Workflow gibt es nicht.');
        }

        $title = self::text($data['title'] ?? null);
        if (mb_strlen($title) > self::TITLE_MAX) {
            self::error($errors, 'title', 'Höchstens 255 Zeichen.');
        }
        $description = self::text($data['description'] ?? null);
        if (mb_strlen($description) > self::DESCRIPTION_MAX) {
            self::error($errors, 'description', 'Höchstens 2000 Zeichen.');
        }

        $validUntil = self::text($data['validUntil'] ?? null);
        if ($validUntil !== '' && !self::isDate($validUntil)) {
            self::error($errors, 'validUntil', 'Ein Datum im Format JJJJ-MM-TT.');
        }

        $fixed = self::fixedInputs($data['fixedInputs'] ?? null);
        $url = self::urlInputs($data['urlInputs'] ?? null);

        if ($definition !== null) {
            $declared = array_map(static fn ($input): string => $input->name, $definition->inputs);
            foreach ($fixed as $input => $value) {
                if (!in_array($input, $declared, true)) {
                    self::error($errors, 'fixedInputs', "'{$input}' ist keine Startangabe dieses Workflows.");
                }
                if (mb_strlen($value) > self::VALUE_MAX) {
                    self::error($errors, 'fixedInputs', "'{$input}': höchstens 500 Zeichen.");
                }
            }
            foreach ($url as $input) {
                if (!in_array($input, $declared, true)) {
                    self::error($errors, 'urlInputs', "'{$input}' ist keine Startangabe dieses Workflows.");
                } elseif (in_array($input, $this->protectedInputs, true)) {
                    self::error($errors, 'urlInputs', "'{$input}' darf nicht aus der Adresse kommen.");
                } elseif (array_key_exists($input, $fixed)) {
                    self::error($errors, 'urlInputs', "'{$input}' hat einen festen Wert und kann nicht zusätzlich aus der Adresse kommen.");
                }
            }
            $uncovered = [];
            foreach ($definition->inputs as $input) {
                if ($input->required && !array_key_exists($input->name, $fixed) && !in_array($input->name, $url, true)) {
                    $uncovered[] = $input->name;
                }
            }
            if ($uncovered !== []) {
                self::error($errors, 'inputs', 'Ohne festen Wert und nicht aus der Adresse erlaubt: ' . implode(', ', $uncovered) . '.');
            }
        }

        if ($errors !== []) {
            throw new PublicationValidationException($errors);
        }

        $publication = new Publication(
            name: $name,
            definitionId: $definitionId,
            title: $title,
            description: $description,
            active: ($data['active'] ?? false) === true,
            validUntil: $validUntil === '' ? null : $validUntil,
            fixedInputs: $fixed,
            urlInputs: $url,
        );
        $this->publications->savePublication($publication);

        return $this->publications->findPublication($name) ?? $publication;
    }

    public function delete(string $name): void
    {
        if (!$this->publications->deletePublication($name)) {
            throw new NotFoundException("Veröffentlichung '{$name}' nicht gefunden.");
        }
    }

    /**
     * @param array<string, list<string>> $errors
     */
    private static function error(array &$errors, string $field, string $message): void
    {
        $errors[$field] ??= [];
        $errors[$field][] = $message;
    }

    private function definition(string $id): ?WorkflowDefinition
    {
        if ($id !== '' && $this->definitions instanceof WorkflowRepositoryInterface) {
            try {
                return $this->definitions->findDefinition($id);
            } catch (NotFoundException) {
                // Keine aktive Version: Dann zählt die neueste, etwa ein erster Entwurf.
            }
        }
        $json = $id === '' ? null : $this->definitions->findJson($id);

        return $json === null ? null : DefinitionParser::fromJson($json);
    }

    /**
     * Leere Werte gelten als nicht gesetzt: Das Formular schickt jede Angabe mit.
     *
     * @return array<string, string>
     */
    private static function fixedInputs(mixed $value): array
    {
        $out = [];
        foreach (is_array($value) ? $value : [] as $input => $fixed) {
            $text = self::text($fixed);
            if (is_string($input) && $input !== '' && $text !== '') {
                $out[$input] = $text;
            }
        }

        return $out;
    }

    /**
     * @return list<string>
     */
    private static function urlInputs(mixed $value): array
    {
        $out = [];
        foreach (is_array($value) ? $value : [] as $input) {
            $text = self::text($input);
            if ($text !== '' && !in_array($text, $out, true)) {
                $out[] = $text;
            }
        }

        return $out;
    }

    private static function isDate(string $value): bool
    {
        $date = \DateTimeImmutable::createFromFormat('!Y-m-d', $value);

        return $date !== false && $date->format('Y-m-d') === $value;
    }

    private static function text(mixed $value): string
    {
        return is_string($value) || is_int($value) || is_float($value) ? trim((string) $value) : '';
    }
}
