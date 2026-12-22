<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Privacy\InstanceLinks;

/**
 * Was die Ablage der Durchläufe zum Löschen über das Subjekt beiträgt (ADR 23). Nichts davon braucht
 * den Schlüssel zu den Inhalten.
 *
 * {@see SubjectEraserInterface::eraseInstance()} leert hier Kontext, Fehlertext und Verlauf, bricht einen
 * laufenden Durchlauf ab und kennzeichnet ihn als geleert. Danach dürfen `saveInstance()` und
 * `logHistory()` keine Inhalte mehr dazuschreiben, und eine gelöschte Zeile entsteht nicht neu.
 */
interface SubjectInstancesInterface extends SubjectEraserInterface, InstanceLockInterface
{
    /**
     * IDs der Durchläufe mit genau diesem Subjekt.
     *
     * @param bool $erased auch schon geleerte
     *
     * @return list<string>
     */
    public function instancesOfSubject(?string $subjectType, #[\SensitiveParameter] string $subjectId, bool $erased): array;

    /** Null, wenn es den Durchlauf nicht gibt. */
    public function linksOf(string $instanceId): ?InstanceLinks;

    /**
     * IDs der Unter-Abläufe, die diese Durchläufe gestartet haben.
     *
     * @param list<string> $instanceIds
     *
     * @return list<string>
     */
    public function childrenOf(array $instanceIds): array;

    /** Bricht einen laufenden Durchlauf ab; sein Inhalt bleibt. Unter der Sperre. */
    public function cancelInstance(string $instanceId, string $reason): void;

    /**
     * Lässt einen Eltern-Ablauf, der auf dieses Kind wartet, wie nach einem abgebrochenen Unter-Ablauf
     * weitergehen: Der Hintergrundlauf übernimmt ihn, hier läuft nichts. Unter der Sperre.
     */
    public function resumeParent(string $parentId, InstanceLinks $child): void;
}
