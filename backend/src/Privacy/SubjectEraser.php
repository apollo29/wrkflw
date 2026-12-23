<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\SubjectApprovalsInterface;
use WorkflowEngine\Contracts\SubjectEraserInterface;
use WorkflowEngine\Contracts\SubjectInstancesInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\ErasureException;

/**
 * Löscht alle Inhalte der Durchläufe eines Subjekts (ADR 23), wenn die Host-App dieses löscht. Laufende
 * enden als abgebrochen. Es bleiben Bezug, Definition, Status, Zeiten und der Verlauf ohne Inhalte.
 *
 * Führt keine Aktion aus und benachrichtigt niemanden; darf in einer Transaktion der Host-App laufen.
 */
final readonly class SubjectEraser
{
    /** So viele Durchgänge, bis nichts mehr da sein muss. Üblich sind zwei. */
    private const int MAX_PASSES = 10;

    /** @var list<SubjectEraserInterface> */
    private array $others;

    /**
     * Dieselben Ablagen wie für die Engine. Ohne Freigaben oder Protokoll null.
     *
     * @param SubjectEraserInterface ...$others weitere Ablagen mit Inhalten je Durchlauf, etwa jene der Aufgaben (ADR 26)
     */
    public function __construct(
        private WorkflowRepositoryInterface $workflows,
        private ?ApprovalRepositoryInterface $approvals,
        private ?AuditLogInterface $audit,
        SubjectEraserInterface ...$others,
    ) {
        $this->others = array_values($others);
    }

    /**
     * Wiederholbar: Ein zweiter Aufruf findet nur, was unterdessen neu gestartet wurde. Die Host-App
     * verhindert darum zuerst neue Starts. Nie gleichzeitig mit dem Umhängen desselben Subjekts (ADR 24):
     * Was schon beim neuen Subjekt ist, sieht dieser Aufruf nicht und meldet trotzdem Erfolg.
     *
     * @param string $reason steht bei laufenden Durchläufen im Verlauf und bleibt; ohne Angaben zur Person
     *
     * @throws ErasureException eine Ablage kann es nicht, Angaben fehlen (beides ohne Änderung) oder es
     *                          entstehen dauernd neue Durchläufe
     */
    public function erase(?string $subjectType, #[\SensitiveParameter] string $subjectId, string $reason): SubjectErasureReport
    {
        if ($subjectId === '') {
            throw ErasureException::emptySubject();
        }
        if (trim($reason) === '') {
            throw ErasureException::emptyReason();
        }
        $workflows = $this->workflows();
        $storages = $this->storages($workflows);

        $report = new SubjectErasureReport(related: count($this->related($subjectType, $subjectId)));
        for ($pass = 0; $pass < self::MAX_PASSES; ++$pass) {
            $ids = $workflows->instancesOfSubject($subjectType, $subjectId, erased: false);
            if ($ids === []) {
                return $report;
            }
            foreach ($this->parentsFirst($workflows, $ids) as $id) {
                $report = $report->plus($this->eraseLine($workflows, $storages, $id, trim($reason)));
            }
        }

        throw ErasureException::stillStarting();
    }

    /**
     * IDs verwandter Durchläufe eines anderen Subjekts, vor und nach dem Löschen: Eltern- und
     * Unter-Abläufe, auch über mehrere Ebenen. Sie können Kopien der Inhalte enthalten, und
     * {@see erase()} lässt diese stehen; die Host-App entscheidet, was damit geschieht.
     *
     * @return list<string>
     */
    public function related(?string $subjectType, #[\SensitiveParameter] string $subjectId): array
    {
        $workflows = $this->workflows();
        $next = $workflows->instancesOfSubject($subjectType, $subjectId, erased: true);
        $seen = array_fill_keys($next, true);
        $related = [];
        while ($next !== []) {
            $candidates = $workflows->childrenOf($next);
            foreach ($next as $id) {
                $links = $workflows->linksOf($id);
                if ($links !== null) {
                    array_push($candidates, ...$links->childIds, ...array_filter([$links->parentId, $links->awaitedChildId]));
                }
            }
            $next = [];
            foreach ($candidates as $id) {
                if (isset($seen[$id])) {
                    continue;
                }
                $seen[$id] = true;
                $links = $workflows->linksOf($id);
                if ($links === null) {
                    continue;
                }
                $next[] = $id;
                if (!$links->erased) {
                    $related[] = $id;
                }
            }
        }

        return $related;
    }

    /**
     * Ein Durchlauf in einer Transaktion. Gesperrt wird wie in der Engine von oben nach unten: die
     * Eltern-Abläufe, der Durchlauf, dann die Kinder, auf die er wartet (#62).
     *
     * @param list<SubjectEraserInterface> $storages
     */
    private function eraseLine(SubjectInstancesInterface $workflows, array $storages, string $id, string $reason): SubjectErasureReport
    {
        do {
            $line = self::line($workflows, $id);
            $report = $this->exclusivelyAll($workflows, $line, function () use ($workflows, $storages, $id, $reason, $line): ?SubjectErasureReport {
                if (self::line($workflows, $id) !== $line) {
                    return null; // unterdessen kam ein Kind dazu oder weg: neu sperren
                }

                return $this->eraseLocked($workflows, $storages, $id, $reason);
            });
        } while ($report === null);

        return $report;
    }

    /**
     * @param list<SubjectEraserInterface> $storages
     */
    private function eraseLocked(SubjectInstancesInterface $workflows, array $storages, string $id, string $reason): SubjectErasureReport
    {
        $links = $workflows->linksOf($id);
        if ($links === null || $links->erased) {
            return new SubjectErasureReport();
        }
        // Verwandte desselben Subjekts sind selbst an der Reihe; bei einem anderen bleibt der Inhalt.
        $child = self::linksOf($workflows, $links->awaitedChildId);
        if ($child !== null && !self::sameSubject($links, $child)) {
            $this->cancelAwaited($workflows, $child);
        }
        $parent = self::linksOf($workflows, $links->parentId);
        if ($parent !== null && !$parent->finished && $parent->awaitedChildId === $id && !self::sameSubject($links, $parent)) {
            $workflows->resumeParent($parent->id, $links);
        }

        $approvals = $this->approvals instanceof SubjectApprovalsInterface ? $this->approvals->approvalIdsOf($id) : [];
        $erasure = new InstanceErasure($id, $reason, $approvals);
        $report = new SubjectErasureReport();
        foreach ($storages as $storage) {
            $report = $report->plus($storage->eraseInstance($erasure));
        }

        return $report;
    }

    /** Wie bei einem Abbruch des wartenden Eltern-Ablaufs, über alle Ebenen. */
    private function cancelAwaited(SubjectInstancesInterface $workflows, InstanceLinks $child): void
    {
        for ($next = $child; $next !== null && !$next->finished; $next = self::linksOf($workflows, $next->awaitedChildId)) {
            $this->approvals?->skipOpen($next->id);
            foreach ($this->others as $other) {
                if ($other instanceof TaskRepositoryInterface) {
                    $other->skipOpen($next->id);
                }
            }
            $workflows->cancelInstance($next->id, 'parent_cancelled');
        }
    }

    /**
     * @return non-empty-list<string> von oben nach unten
     */
    private static function line(SubjectInstancesInterface $workflows, string $id): array
    {
        $line = [$id];
        while (($parentId = $workflows->linksOf($line[0])?->parentId) !== null && !in_array($parentId, $line, true)) {
            array_unshift($line, $parentId);
        }
        while (($childId = $workflows->linksOf($line[array_key_last($line)])?->awaitedChildId) !== null && !in_array($childId, $line, true)) {
            $line[] = $childId;
        }

        return $line;
    }

    /**
     * @template T
     *
     * @param non-empty-list<string> $ids
     * @param \Closure(): T          $work
     *
     * @return T
     */
    private function exclusivelyAll(SubjectInstancesInterface $workflows, array $ids, \Closure $work): mixed
    {
        $first = array_shift($ids);

        // Dieselbe Sperre wie die Engine: mit Freigaben jene ihrer Ablage.
        return ($this->approvals ?? $workflows)->exclusively(
            $first,
            $ids === [] ? $work : fn (): mixed => $this->exclusivelyAll($workflows, $ids, $work),
        );
    }

    /**
     * Zuerst der Eltern-Ablauf: Endete sein Kind vorher, wartete er bis zu seiner Reihe auf niemanden.
     *
     * @param list<string> $ids
     *
     * @return list<string>
     */
    private function parentsFirst(SubjectInstancesInterface $workflows, array $ids): array
    {
        $open = array_fill_keys($ids, true);
        $sorted = [];
        foreach ($ids as $id) {
            $chain = [];
            for ($next = $id; $next !== null && isset($open[$next]); $next = $workflows->linksOf($next)?->parentId) {
                unset($open[$next]);
                array_unshift($chain, $next);
            }
            array_push($sorted, ...$chain);
        }

        return $sorted;
    }

    private static function linksOf(SubjectInstancesInterface $workflows, ?string $id): ?InstanceLinks
    {
        return $id === null ? null : $workflows->linksOf($id);
    }

    private static function sameSubject(InstanceLinks $a, InstanceLinks $b): bool
    {
        return $a->subjectId !== null && $b->isOf($a->subjectType, $a->subjectId);
    }

    private function workflows(): SubjectInstancesInterface
    {
        return $this->workflows instanceof SubjectInstancesInterface
            ? $this->workflows
            : throw ErasureException::cannotEraseSubject($this->workflows, SubjectInstancesInterface::class);
    }

    /**
     * Prüft alle, bevor die erste etwas ändert.
     *
     * @return list<SubjectEraserInterface>
     */
    private function storages(SubjectInstancesInterface $workflows): array
    {
        $storages = [$workflows];
        if ($this->approvals !== null && !$this->approvals instanceof SubjectApprovalsInterface) {
            throw ErasureException::cannotEraseSubject($this->approvals, SubjectApprovalsInterface::class);
        }
        foreach ([$this->approvals, $this->audit, ...$this->others] as $storage) {
            if ($storage === null) {
                continue;
            }
            if (!$storage instanceof SubjectEraserInterface) {
                throw ErasureException::cannotEraseSubject($storage, SubjectEraserInterface::class);
            }
            if (!in_array($storage, $storages, true)) {
                $storages[] = $storage;
            }
        }

        return $storages;
    }
}
