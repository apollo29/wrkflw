<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Query\Builder;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Privacy\InstanceErasure;
use WorkflowEngine\Privacy\InstanceLinks;
use WorkflowEngine\Privacy\SubjectErasureReport;

/**
 * Löschen über das Subjekt für die Ablage der Durchläufe (ADR 23). Arbeitet mit den lesbaren Angaben des
 * Kontexts; entschlüsselt wird nur, was sonst verloren ginge, und es geht auch ohne.
 *
 * @internal
 *
 * @phpstan-require-extends DatabaseWorkflowRepository
 */
trait ErasesSubjects
{
    /** Was von einem geleerten Durchlauf im Kontext bleibt. */
    private const array KEPT_CONTEXT = [
        ContextKeys::STARTED_BY,
        ContextKeys::SUBMITTED_BY,
        ContextKeys::REJECTED_BY,
        ContextKeys::PARENT_LINK,
        ContextKeys::STARTED_FROM,
    ];

    /**
     * Technische Angaben, die im Verlauf bleiben. Alles andere geht, auch Feldnamen, Meldungen und was der
     * Client frei wählt (`event`, `eventId`). Eine neue Angabe ist damit gelöscht, bis sie hier steht.
     */
    private const array KEPT_DETAIL = [
        'to', 'action', 'reason', 'status', 'childId', 'approvalId', 'actorId', 'role', 'level',
        'wakeAt', 'attempt', 'maxAttempts', 'nextAttemptAt', 'taskId', 'task', 'round', 'done', 'total',
    ];

    public function instancesOfSubject(?string $subjectType, #[\SensitiveParameter] string $subjectId, bool $erased): array
    {
        return $this->withoutValues(function () use ($subjectType, $subjectId, $erased): array {
            $ids = [];
            $portions = $this->portions('wf_instance', ['id', 'subject_type', 'subject_id'], static fn (Builder $q): Builder => $q
                ->where('subject_type', $subjectType)
                ->where('subject_id', $subjectId)
                ->when(!$erased, static fn (Builder $w): Builder => $w->whereNull('context->' . ContextKeys::ERASED)));
            foreach ($portions as $rows) {
                foreach ($rows as $row) {
                    // Die Spalten vergleichen je nach Sortierung ohne Gross- und Kleinschreibung.
                    if (Rows::nullableText($row, 'subject_type') === $subjectType && Rows::nullableText($row, 'subject_id') === $subjectId) {
                        $ids[] = Rows::str($row, 'id');
                    }
                }
            }

            return $ids;
        });
    }

    public function linksOf(string $instanceId): ?InstanceLinks
    {
        $row = $this->one($this->instances()->where('id', $instanceId)
            ->when($this->db->transactionLevel() > 0, static fn (Builder $q): Builder => $q->lockForUpdate()));
        if ($row === null) {
            return null;
        }
        $instance = $this->hydrate($row, sealed: true);
        try {
            $context = $this->content->openJson($row, 'context', self::purpose('context', $instanceId));
        } catch (ContentCipherException) {
            $context = $instance->context;
        }
        $erased = $instance->context[ContextKeys::ERASED] ?? null;
        $children = is_array($erased) && is_array($erased['children'] ?? null) ? $erased['children'] : [];
        foreach (['startedWorkflow', 'subWorkflow'] as $key) {
            $children[] = is_array($context[$key] ?? null) ? $context[$key]['id'] ?? null : null;
        }
        $children[] = $instance->awaitedChildId();
        $from = $instance->context[ContextKeys::STARTED_FROM] ?? null;

        return new InstanceLinks(
            id: $instanceId,
            definitionId: $instance->definitionId,
            subjectType: $instance->subjectType,
            subjectId: $instance->subjectId,
            finished: $instance->isFinished(),
            erased: $instance->isErased(),
            parentId: $instance->parentId() ?? (is_string($from) && $from !== '' ? $from : null),
            awaitedChildId: $instance->awaitedChildId(),
            childIds: array_values(array_unique(array_filter($children, static fn (mixed $id): bool => is_string($id) && $id !== ''))),
            submitters: $instance->submitters(),
        );
    }

    public function childrenOf(array $instanceIds): array
    {
        $ids = [];
        foreach (array_chunk($instanceIds, self::ERASE_PORTION) as $chunk) {
            $rows = $this->instances()
                ->whereIn('context->' . ContextKeys::STARTED_FROM, $chunk)
                ->orWhereIn('context->' . ContextKeys::PARENT_LINK . '->instanceId', $chunk)
                ->orderBy('id')
                ->get(['id']);
            array_push($ids, ...array_map(static fn (array $row): string => Rows::str($row, 'id'), Rows::all($rows)));
        }

        return $ids;
    }

    public function cancelInstance(string $instanceId, string $reason): void
    {
        $row = $this->one($this->instances()->where('id', $instanceId)->lockForUpdate());
        if ($row === null || $this->instanceStatus($row)->isFinished()) {
            return;
        }
        $this->instances()->where('id', $instanceId)->update([
            'status' => InstanceStatus::Cancelled->value,
            'context' => SealedContent::replaceReadable($row, 'context', ContextKeys::AWAIT_WORKFLOW, null),
            'wake_at' => null,
            'updated_at' => $this->now(),
        ]);
        $this->logHistory($instanceId, HistoryKind::Cancelled, Rows::str($row, 'current_step'), ['reason' => $reason]);
    }

    public function resumeParent(string $parentId, InstanceLinks $child): void
    {
        $row = $this->one($this->instances()->where('id', $parentId)->lockForUpdate());
        if ($row === null) {
            return;
        }
        $parent = $this->hydrate($row, sealed: true);
        $parent->addSubmitters(...$child->submitters);
        unset($parent->context[ContextKeys::AWAIT_WORKFLOW]);
        // «abgebrochen», auch wenn das Kind schon fertig war: Sein Ergebnis gibt es nicht mehr.
        $result = ['id' => $child->id, 'definitionId' => $child->definitionId, 'status' => InstanceStatus::Cancelled->value];
        $parent->context[ContextKeys::SUB_WORKFLOW_DONE] = $result;
        $this->instances()->where('id', $parentId)->update([
            'status' => InstanceStatus::Running->value,
            'context' => Rows::encode($parent->context),
            'wake_at' => null,
            'updated_at' => $this->now(),
        ]);
        $this->logHistory($parentId, HistoryKind::SubWorkflowDone, $parent->currentStep, [
            'childId' => $child->id,
            'status' => InstanceStatus::Cancelled->value,
        ]);
    }

    public function eraseInstance(InstanceErasure $erasure): SubjectErasureReport
    {
        return $this->withoutValues(function () use ($erasure): SubjectErasureReport {
            $id = $erasure->instanceId;
            $row = $this->one($this->instances()->where('id', $id)->lockForUpdate());
            $links = $row === null ? null : $this->linksOf($id);
            if ($row === null || $links === null || $links->erased) {
                return new SubjectErasureReport();
            }
            HeldInstances::on($this->db)->doubt($id);
            $context = array_intersect_key(Rows::json($row, 'context'), array_flip(self::KEPT_CONTEXT));
            $context[ContextKeys::ERASED] = ['children' => $links->childIds];
            $this->instances()->where('id', $id)->update([
                'context' => Rows::encode($context),
                'last_error' => null,
                'wake_at' => null,
            ] + ($links->finished ? [] : ['status' => InstanceStatus::Cancelled->value, 'updated_at' => $this->now()]));
            $history = $this->eraseHistoryOf($id);
            if (!$links->finished) {
                $this->logHistory($id, HistoryKind::Cancelled, Rows::str($row, 'current_step'), ['reason' => $erasure->reason]);
            }

            return new SubjectErasureReport(instances: 1, cancelled: $links->finished ? 0 : 1, history: $history);
        });
    }

    private function eraseHistoryOf(string $instanceId): int
    {
        $count = 0;
        $purpose = self::purpose('detail', $instanceId);
        foreach ($this->portions('wf_history', ['id', 'detail'], static fn (Builder $q): Builder => $q->where('instance_id', $instanceId)) as $rows) {
            foreach ($rows as $row) {
                try {
                    $detail = $this->content->openJson($row, 'detail', $purpose);
                    $kept = self::keptDetail($detail);
                    if ($kept === $detail) {
                        continue;
                    }
                } catch (ContentCipherException) {
                    // Nicht lesbar: Es bleibt nur, was neben dem verschlüsselten Teil steht.
                    $kept = self::keptDetail(Rows::stringKeys(Rows::json($row, 'detail')));
                }
                $count += $this->table('wf_history')->where('id', $row['id'])
                    ->update(['detail' => $this->content->json($kept, self::SEARCHABLE_DETAIL, $purpose)]);
            }
        }

        return $count;
    }

    /**
     * @param array<string, mixed> $detail
     *
     * @return array<string, mixed>
     */
    private static function keptDetail(array $detail): array
    {
        return array_filter(array_intersect_key($detail, array_flip(self::KEPT_DETAIL)), is_scalar(...));
    }
}
