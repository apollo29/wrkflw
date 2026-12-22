<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Contracts\SubjectEraserInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureReport;
use WorkflowEngine\Privacy\InstanceErasure;
use WorkflowEngine\Privacy\SubjectErasureReport;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\OpenTask;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;
use WorkflowEngine\Task\TaskState;

/**
 * Ablage der Aufgaben (ADR 26) über den Query-Builder (ADR 17).
 *
 * Braucht **dieselbe** `Connection` und dasselbe Tabellen-Präfix wie {@see DatabaseWorkflowRepository} und
 * die Ablagen der Freigaben und des Protokolls: {@see exclusively()} hält deren Schreibzugriffe in einer Transaktion.
 */
final readonly class DatabaseTaskRepository implements TaskRepositoryInterface, ActorEraserInterface, SubjectEraserInterface
{
    use ErasesActors;
    use LocksInstances;

    private const string FORMAT = 'Y-m-d H:i:s';

    private SealedContent $content;

    /** @param ContentCipherInterface|null $cipher verschlüsselt die Kommentare (ADR 22), derselbe wie für die Durchläufe */
    public function __construct(
        private Connection $db,
        private ClockInterface $clock = new SystemClock(),
        private TableNames $names = new TableNames(),
        ?ContentCipherInterface $cipher = null,
    ) {
        $this->content = new SealedContent($cipher);
    }

    public function open(array $tasks): array
    {
        return array_map(fn (Task $task): Task => $task->withId($this->tasks()->insertGetId([
            'instance_id' => $task->instanceId,
            'step' => $task->step,
            'round' => $task->round,
            'position' => $task->position,
            'task_key' => $task->key,
            'title' => $task->title,
            'role' => $task->role,
            'state' => $task->state->value,
            'opened_at' => $this->format($task->openedAt),
            'due_at' => $this->format($task->dueAt),
        ])), $tasks);
    }

    public function complete(Task $done): bool
    {
        return $this->tasks()
            ->where('id', $done->id)
            ->where('state', TaskState::Open->value)
            ->update([
                'state' => TaskState::Done->value,
                'done_at' => $this->format($done->doneAt),
                'actor_id' => $done->actor?->id,
                'actor_name' => $done->actor === null ? null : mb_substr($done->actor->name, 0, 255),
                'comment' => $this->content->text($done->comment, self::purpose($done->id)),
            ]) === 1;
    }

    public function skipOpen(string $instanceId): void
    {
        $this->skip($instanceId);
    }

    public function findTask(int $id): ?Task
    {
        $row = $this->tasks()->where('id', $id)->first();

        return $row === null ? null : $this->hydrate(Rows::of($row));
    }

    public function tasksOf(string $instanceId): array
    {
        $tasks = $this->tasks()->where('instance_id', $instanceId)->orderBy('id');
        if ($this->db->transactionLevel() > 0) {
            // Über die IDs sperren, nicht über den Durchlauf: Das sperrte auf InnoDB auch die Lücke daneben, und zwei
            // Durchläufe, die zugleich Aufgaben öffnen, warteten aufeinander. Die Aufgaben einer Runde
            // entstehen zusammen; ein älterer Stand kennt darum alle oder keine.
            $ids = $tasks->pluck('id')->all();
            if ($ids === []) {
                return [];
            }
            $tasks = $this->tasks()->whereIn('id', $ids)->orderBy('id')->lockForUpdate();
        }

        return array_map($this->hydrate(...), Rows::all($tasks->get()));
    }

    public function openFor(array $roles, int $limit = 50, int $offset = 0): array
    {
        if ($roles === [] || $limit < 1) {
            return [];
        }
        $offset = max(0, $offset);

        // Zuerst die mit Frist, dann die ohne, wie bei den Freigaben.
        $rows = Rows::all($this->openWithInstance($roles)->whereNotNull('t.due_at')->orderBy('t.due_at')->orderBy('t.id')->offset($offset)->limit($limit)->get());
        $missing = $limit - count($rows);
        if ($missing > 0) {
            $withDue = $offset === 0 ? 0 : $this->openOf($roles)->whereNotNull('t.due_at')->count();
            array_push($rows, ...Rows::all(
                $this->openWithInstance($roles)->whereNull('t.due_at')->orderBy('t.id')->offset(max(0, $offset - $withDue))->limit($missing)->get(),
            ));
        }
        $progress = $this->progressOf(array_values(array_unique(array_map(static fn (array $row): string => Rows::str($row, 'instance_id'), $rows))));

        return array_map(function (array $row) use ($progress): OpenTask {
            $task = $this->hydrate($row);

            return new OpenTask(
                $task,
                $progress[$task->instanceId] ?? new TaskProgress($task->step, $task->round, 0, 1),
                Rows::str($row, 'definition_id'),
                Rows::int($row, 'definition_ver'),
                Rows::nullableText($row, 'definition_name') ?? Rows::str($row, 'definition_id'),
                Rows::nullableText($row, 'subject_type'),
                Rows::nullableText($row, 'subject_id'),
            );
        }, $rows);
    }

    public function countOpenFor(array $roles): int
    {
        return $roles === [] ? 0 : $this->openOf($roles)->count();
    }

    public function progressOf(array $instanceIds): array
    {
        $out = [];
        if ($instanceIds !== []) {
            foreach (Rows::all($this->tasks()->whereIn('instance_id', $instanceIds)->get(['instance_id', 'step', 'round', 'state'])) as $row) {
                $id = Rows::str($row, 'instance_id');
                $out[$id] = TaskProgress::plus($out[$id] ?? null, Rows::str($row, 'step'), Rows::int($row, 'round'), self::state($row));
            }
        }

        return $out;
    }

    public function eraseActor(ActorErasure $erasure): ErasureReport
    {
        return $this->withoutValues(function () use ($erasure): ErasureReport {
            $report = new ErasureReport();
            $portions = $this->portions('wf_task', ['id', 'actor_id', 'comment'], static fn (Builder $q): Builder => $q->where('actor_id', $erasure->actorId));
            foreach ($portions as $rows) {
                // Die Spalte vergleicht je nach Sortierung ohne Gross- und Kleinschreibung.
                $mine = array_values(array_filter($rows, static fn (array $row): bool => $row['actor_id'] === $erasure->actorId));
                $changed = $mine === [] ? 0 : $this->tasks()->whereIn('id', array_column($mine, 'id'))->update([
                    'actor_id' => $erasure->replacement->id,
                    'actor_name' => mb_substr($erasure->replacement->name, 0, 255),
                ] + ($erasure->clearComments ? ['comment' => null] : []));
                $comments = array_filter($mine, static fn (array $row): bool => Rows::text($row, 'comment') !== '');
                $report = $report->plus(new ErasureReport(comments: count($comments), tasks: $changed));
            }

            return $report;
        });
    }

    public function eraseInstance(InstanceErasure $erasure): SubjectErasureReport
    {
        return $this->withoutValues(fn (): SubjectErasureReport => new SubjectErasureReport(
            comments: $this->tasks()->where('instance_id', $erasure->instanceId)->whereNotNull('comment')->update(['comment' => null]),
            tasks: $this->skip($erasure->instanceId),
        ));
    }

    private static function purpose(int $id): ContentPurpose
    {
        return new ContentPurpose('task', 'comment', (string) $id);
    }

    private function skip(string $instanceId): int
    {
        return $this->tasks()
            ->where('instance_id', $instanceId)
            ->where('state', TaskState::Open->value)
            ->update(['state' => TaskState::Skipped->value]);
    }

    private function tasks(): Builder
    {
        return $this->db->table($this->names->of('wf_task'));
    }

    /**
     * @param list<string> $roles
     */
    private function openOf(array $roles): Builder
    {
        return $this->db->table($this->names->of('wf_task as t'))->where('t.state', TaskState::Open->value)->whereIn('t.role', $roles);
    }

    /**
     * @param list<string> $roles
     */
    private function openWithInstance(array $roles): Builder
    {
        return $this->openOf($roles)
            ->join($this->names->of('wf_instance as i'), 'i.id', '=', 't.instance_id')
            ->leftJoin($this->names->of('wf_definition as d'), static function (JoinClause $join): void {
                $join->on('d.id', '=', 'i.definition_id')->on('d.version', '=', 'i.definition_ver');
            })
            ->select(['t.*', 'i.definition_id', 'i.definition_ver', 'i.subject_type', 'i.subject_id', 'd.name as definition_name']);
    }

    /**
     * @param array<string, mixed> $row
     */
    private function hydrate(array $row): Task
    {
        $id = Rows::int($row, 'id');
        $actorId = Rows::nullableText($row, 'actor_id');
        try {
            $comment = $this->content->openText($row, 'comment', self::purpose($id));
        } catch (ContentCipherException $e) {
            // Ein unlesbarer Kommentar hält die übrigen Aufgaben nicht auf; an seiner Stelle steht ein Hinweis.
            $comment = $e->getMessage();
        }

        return new Task(
            id: $id,
            instanceId: Rows::str($row, 'instance_id'),
            step: Rows::str($row, 'step'),
            round: Rows::int($row, 'round'),
            position: Rows::int($row, 'position'),
            key: Rows::str($row, 'task_key'),
            title: Rows::str($row, 'title'),
            role: Rows::str($row, 'role'),
            state: self::state($row),
            openedAt: $this->time(Rows::str($row, 'opened_at')),
            dueAt: $this->nullableTime($row, 'due_at'),
            actor: $actorId === null ? null : new Actor($actorId, Rows::text($row, 'actor_name')),
            comment: $comment,
            doneAt: $this->nullableTime($row, 'done_at'),
        );
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function state(array $row): TaskState
    {
        $state = Rows::str($row, 'state');

        return TaskState::tryFrom($state) ?? throw new WorkflowException("Eine Aufgabe hat den unbekannten Zustand '{$state}'.");
    }

    /**
     * @return ($at is null ? null : string)
     */
    private function format(?\DateTimeImmutable $at): ?string
    {
        return $at?->setTimezone($this->clock->now()->getTimezone())->format(self::FORMAT);
    }

    private function time(string $value): \DateTimeImmutable
    {
        return new \DateTimeImmutable($value, $this->clock->now()->getTimezone());
    }

    /**
     * @param array<string, mixed> $row
     */
    private function nullableTime(array $row, string $key): ?\DateTimeImmutable
    {
        $value = Rows::nullableText($row, $key);

        return $value === null ? null : $this->time($value);
    }
}
