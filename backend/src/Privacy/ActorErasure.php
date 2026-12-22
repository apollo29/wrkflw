<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

use WorkflowEngine\Rest\Actor;

/** Auftrag, eine Person zu entfernen: wen, wodurch ersetzt, und ob ihre Kommentare gehen. */
final readonly class ActorErasure
{
    /**
     * @param Actor $replacement zufällige ID und neutraler Name, in allen Ablagen dieselben
     */
    public function __construct(
        #[\SensitiveParameter]
        public string $actorId,
        public Actor $replacement,
        public bool $clearComments = false,
    ) {
    }
}
