<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionUsage;

/**
 * Freiwillige Ergänzung zu {@see DefinitionRepositoryInterface} (seit 4.1): einen Ablauf mit allen
 * Versionen löschen. Kann es die Ablage der Host-App nicht, bieten API und Oberfläche es nicht an.
 *
 * Aufrufen über {@see \WorkflowEngine\Definition\WorkflowRemover}: Trigger und Veröffentlichungen
 * kennt diese Ablage nicht.
 */
interface DefinitionDeleteInterface
{
    /**
     * Ob die Ablage zum Löschen bereit ist. `false` etwa, solange eine Migration fehlt; die Oberfläche bietet
     * es dann nicht an, und {@see deleteDefinition()} lehnt mit `DefinitionDeleteBlock::NotReady` ab.
     */
    public function canDeleteDefinitions(): bool;

    /**
     * Löscht einen ausgeschalteten Ablauf ohne offene Durchläufe, den kein anderer mehr startet.
     * Prüfen und Löschen geschehen in einem Zug.
     *
     * Beendete Durchläufe bleiben samt Verlauf lesbar: `findDefinition()` und `findJson()` liefern ihre
     * Version weiterhin, wenn sie genannt ist. Alles andere behandelt den Ablauf, als gäbe es ihn nicht.
     * Wer die ID neu anlegt, bekommt eine Versionsnummer, die noch kein Durchlauf hatte.
     *
     * @param string $revision {@see \WorkflowEngine\Definition\DefinitionRevision::of()} der neuesten Version
     *
     * @return DefinitionDeleteBlock|null null, wenn gelöscht; sonst der Grund
     */
    public function deleteDefinition(string $id, string $revision): ?DefinitionDeleteBlock;

    /**
     * Schritte anderer Abläufe, die diesen starten: in der neuesten und der startenden Version und in
     * jeder mit offenen Durchläufen.
     *
     * @return list<DefinitionUsage>
     */
    public function definitionUsage(string $id): array;

    /**
     * Durchläufe, die das Löschen verhindern: laufende samt wartenden, und fehlgeschlagene. Geleerte (ADR 23)
     * zählen nicht, sie gelten als beendet.
     *
     * @return array{running: int, failed: int}
     */
    public function openInstances(string $id): array;
}
