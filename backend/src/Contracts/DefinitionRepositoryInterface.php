<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Definition\SavedVersion;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\VersionSummary;
use WorkflowEngine\Definition\WorkflowDefinition;

/**
 * Verwaltung der Definitionen für Editor und API (F-10 bis F-13).
 *
 * Speicherregel:
 * - «Aktiv» erzeugt immer eine neue Version (F-11).
 * - «Entwurf» überschreibt nur einen Entwurf, sonst entsteht eine neue Version daneben (seit 4.1).
 * - «Inaktiv» überschreibt die aktuelle Fassung.
 * - Verweist ein Durchlauf auf die aktuelle Fassung, entsteht immer eine neue Version, damit er
 *   seine Definition behält (F-12, ADR 3).
 * - Massgebend ist die neueste Version, die kein Entwurf ist: Nur wenn sie «Aktiv» ist, lässt sich
 *   der Ablauf starten, und zwar in dieser Version. Sie lässt sich nicht entfernen.
 */
interface DefinitionRepositoryInterface
{
    public function save(WorkflowDefinition $definition, DefinitionStatus $status): SavedVersion;

    /**
     * Wie {@see self::save()}, aber nur, wenn die neueste Version noch den erwarteten Stand hat.
     * Prüfen und Schreiben geschehen in einem Zug; von mehreren gleichzeitigen Aufrufen mit
     * demselben Stand gelingt genau einer.
     *
     * @param string|null $revision {@see \WorkflowEngine\Definition\DefinitionRevision::of()} der
     *                              gelesenen Fassung; null: Den Ablauf darf es noch nicht geben
     *
     * @return SavedVersion|null null, wenn der Stand ein anderer ist
     */
    public function saveIf(WorkflowDefinition $definition, DefinitionStatus $status, ?string $revision): ?SavedVersion;

    /**
     * Eine Zeile je Ablauf (E-60).
     *
     * @return list<DefinitionSummary>
     */
    public function listDefinitions(): array;

    /**
     * Alle Versionen eines Ablaufs, neueste zuerst (E-65).
     *
     * @return list<VersionSummary>
     */
    public function versions(string $id): array;

    /**
     * Entfernt eine ältere Version ohne Durchläufe; die massgebende bleibt.
     *
     * @return VersionDeleteBlock|null null, wenn entfernt; sonst der Grund
     */
    public function deleteVersion(string $id, int $version): ?VersionDeleteBlock;

    /** Das gespeicherte JSON einer Version (ohne Angabe: der neuesten). */
    public function findJson(string $id, ?int $version = null): ?string;

    /**
     * @return list<TemplateUsage>
     */
    public function templateUsage(string $templateId): array;
}
