<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Eine Aktion, die ihre Einstellungen beschreibt. Der Editor zeichnet daraus passende
 * Eingabefelder, ohne die Aktion zu kennen (F-40, 9.7).
 *
 * Typen: text, number, textarea, boolean, html, template-ref, workflow-ref, entity-ref,
 * field-ref, field-ref-list, write-entity-ref, field-value-map, select. Unbekannte Typen zeigt
 * der Editor als Textfeld.
 *
 * `select` (seit 4.1) braucht `options` mit Wert und Beschriftung, bei jedem Aufruf frisch, etwa aus der
 * Datenbank. Gespeichert wird der Wert als Text. Fehlt ein gespeicherter Wert in der Liste, meldet es der
 * Editor; was die Aktion dann tut, entscheidet sie selbst.
 */
interface ConfigurableActionInterface
{
    /** Lesbare Bezeichnung für die Auswahl im Editor (9.14 «Aktions-Auswahl»). */
    public function label(): string;

    /**
     * @return list<array{name: string, label: string, type: string, options?: list<array{value: string, label: string}>}>
     */
    public function configSchema(): array;
}
