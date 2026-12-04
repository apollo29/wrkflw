<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Publication\Publication;

/** Veröffentlichungen im Speicher, für Unit-Tests. */
final class InMemoryPublicationRepository implements PublicationRepositoryInterface
{
    /** @var array<string, Publication> */
    private array $publications = [];

    public function allPublications(): array
    {
        $all = $this->publications;
        ksort($all);

        return array_values($all);
    }

    public function findPublication(string $name): ?Publication
    {
        return $this->publications[$name] ?? null;
    }

    public function savePublication(Publication $publication): void
    {
        $starts = $this->publications[$publication->name]->starts ?? 0;
        $this->publications[$publication->name] = $publication->withStarts($starts);
    }

    public function deletePublication(string $name): bool
    {
        $found = isset($this->publications[$name]);
        unset($this->publications[$name]);

        return $found;
    }

    public function recordStart(string $name): void
    {
        $current = $this->publications[$name] ?? null;
        if ($current !== null) {
            $this->publications[$name] = $current->withStarts($current->starts + 1);
        }
    }
}
