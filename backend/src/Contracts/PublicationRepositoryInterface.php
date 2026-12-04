<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Publication\Publication;

/** Ablage der öffentlichen Adressen (Veröffentlichungen). */
interface PublicationRepositoryInterface
{
    /** @return list<Publication> nach Name sortiert */
    public function allPublications(): array;

    public function findPublication(string $name): ?Publication;

    /** Legt an oder ändert. Der Zähler der Starts bleibt dabei unverändert. */
    public function savePublication(Publication $publication): void;

    /** @return bool ob es die Veröffentlichung gab */
    public function deletePublication(string $name): bool;

    /** Zählt einen Start über diese Adresse. */
    public function recordStart(string $name): void;
}
