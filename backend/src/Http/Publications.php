<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Publication\PublicationAdmin;

/**
 * Was die Verwaltung der öffentlichen Adressen braucht. Den Präfix der Adressen kennt nur
 * die Host-App, etwa `https://coach.example.org/w/`; ohne diesen Teil fehlen die Routen.
 */
final readonly class Publications
{
    public function __construct(
        public PublicationAdmin $admin,
        public PublicationRepositoryInterface $repo,
        public string $urlPrefix,
    ) {
    }
}
