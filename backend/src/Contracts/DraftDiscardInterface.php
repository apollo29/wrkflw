<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Definition\DraftDiscardBlock;

/**
 * Freiwillige Ergänzung zu {@see DefinitionRepositoryInterface} (seit 4.1): einen Entwurf verwerfen.
 * Kann es die Ablage der Host-App nicht, bieten API und Editor es nicht an.
 */
interface DraftDiscardInterface
{
    /**
     * Entfernt die neueste Version, wenn sie ein Entwurf ohne Durchläufe ist und eine andere darunter
     * liegt. Prüfen und Entfernen geschehen in einem Zug.
     *
     * Am Startverhalten ändert sich nichts: Die aktive Version bleibt es, und ein ausgeschalteter
     * Ablauf bleibt aus. Die Nummer wird wieder frei; das nächste Speichern vergibt sie neu.
     *
     * @param string $revision {@see \WorkflowEngine\Definition\DefinitionRevision::of()} der gelesenen Fassung
     *
     * @return DraftDiscardBlock|null null, wenn verworfen; sonst der Grund
     */
    public function discardDraft(string $id, string $revision): ?DraftDiscardBlock;
}
