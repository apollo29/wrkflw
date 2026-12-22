<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Query\Builder;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\InstanceStatus;

/**
 * Was der Hintergrundlauf braucht, damit kein Durchlauf unbemerkt stehen bleibt (ADR 25). Liest nur die
 * lesbaren Angaben des Kontexts.
 *
 * @internal
 *
 * @phpstan-require-extends DatabaseWorkflowRepository
 */
trait RecoversInstances
{
    public function parentsOfFinishedChildren(): iterable
    {
        $child = 'context->' . ContextKeys::AWAIT_WORKFLOW;
        $portions = $this->portions('wf_instance', ['id', $child . ' as child_id'], static fn (Builder $q): Builder => $q
            ->where('status', InstanceStatus::WaitingEvent->value)
            ->whereNotNull($child));
        foreach ($portions as $rows) {
            $children = array_column($rows, 'child_id', 'id');
            $running = array_flip(array_map(static fn (array $row): string => Rows::str($row, 'id'), Rows::all($this->instances()
                ->whereIn('id', array_values($children))
                ->whereIn('status', self::RUNNING)
                ->get(['id']))));
            foreach ($rows as $row) {
                if (!isset($running[Rows::str($row, 'child_id')])) {
                    yield Rows::str($row, 'id');
                }
            }
        }
    }

    public function markBlocked(string $instanceId): void
    {
        $unmarked = fn (): Builder => $this->instances()
            ->where('id', $instanceId)
            ->whereIn('status', self::RUNNING)
            ->whereNull('context->' . ContextKeys::BLOCKED);
        // Bei jedem Lauf gefragt, aber nur beim ersten Mal gesperrt und geschrieben.
        if (!$unmarked()->exists()) {
            return;
        }
        $this->exclusively($instanceId, function () use ($unmarked): void {
            $row = $this->one($unmarked()->lockForUpdate());
            if ($row !== null) {
                $this->instances()->where('id', $row['id'])->update([
                    'context' => SealedContent::replaceReadable($row, 'context', ContextKeys::BLOCKED, $this->now()),
                ]);
            }
        });
    }
}
