<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Approval\OpenApproval;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Contracts\SubjectApprovalsInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureReport;
use WorkflowEngine\Privacy\InstanceErasure;
use WorkflowEngine\Privacy\SubjectErasureReport;
use WorkflowEngine\Rest\Actor;

/**
 * Ablage der Freigaben (ADR 18) über den Query-Builder (ADR 17).
 *
 * Braucht **dieselbe** `Connection` wie {@see DatabaseWorkflowRepository} und dasselbe
 * Tabellen-Präfix (die Ablage des Protokolls ebenso): {@see exclusively()} hält deren Schreibzugriffe in einer Transaktion.
 */
final readonly class DatabaseApprovalRepository implements ApprovalRepositoryInterface, ActorEraserInterface, SubjectApprovalsInterface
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

    public function request(Approval $approval): Approval
    {
        return $approval->withId($this->approvals()->insertGetId([
            'instance_id' => $approval->instanceId,
            'step' => $approval->step,
            'title' => $approval->title,
            'role' => $approval->role,
            'level' => $approval->level,
            'state' => $approval->state->value,
            'requested_at' => $this->format($approval->requestedAt),
            'due_at' => $this->format($approval->dueAt),
        ]));
    }

    public function decide(Approval $decided): bool
    {
        return $this->approvals()
            ->where('id', $decided->id)
            ->where('state', ApprovalState::Open->value)
            ->update([
                'state' => $decided->state->value,
                'decided_at' => $this->format($decided->decidedAt),
                'actor_id' => $decided->actor?->id,
                'actor_name' => $decided->actor === null ? null : mb_substr($decided->actor->name, 0, 255),
                'comment' => $this->content->text($decided->comment, self::purpose($decided->id)),
            ]) === 1;
    }

    public function eraseActor(ActorErasure $erasure): ErasureReport
    {
        return $this->withoutValues(function () use ($erasure): ErasureReport {
            $report = new ErasureReport();
            $portions = $this->portions('wf_approval', ['id', 'actor_id', 'comment'], static fn (Builder $q): Builder => $q->where('actor_id', $erasure->actorId));
            foreach ($portions as $rows) {
                // Die Spalte vergleicht je nach Sortierung ohne Gross- und Kleinschreibung.
                $mine = array_values(array_filter($rows, static fn (array $row): bool => $row['actor_id'] === $erasure->actorId));
                $changed = $mine === [] ? 0 : $this->approvals()->whereIn('id', array_column($mine, 'id'))->update([
                    'actor_id' => $erasure->replacement->id,
                    'actor_name' => mb_substr($erasure->replacement->name, 0, 255),
                ] + ($erasure->clearComments ? ['comment' => null] : []));
                $comments = array_filter($mine, static fn (array $row): bool => Rows::text($row, 'comment') !== '');
                $report = $report->plus(new ErasureReport(approvals: $changed, comments: count($comments)));
            }

            return $report;
        });
    }

    public function approvalIdsOf(string $instanceId): array
    {
        return $this->withoutValues(function () use ($instanceId): array {
            $rows = $this->approvals()->where('instance_id', $instanceId)->orderBy('id')
                ->when($this->db->transactionLevel() > 0, static fn (Builder $q): Builder => $q->lockForUpdate())
                ->get(['id']);

            return array_map(static fn (array $row): int => Rows::int($row, 'id'), Rows::all($rows));
        });
    }

    public function eraseInstance(InstanceErasure $erasure): SubjectErasureReport
    {
        return $this->withoutValues(function () use ($erasure): SubjectErasureReport {
            $mine = fn (): Builder => $this->approvals()->where('instance_id', $erasure->instanceId);

            return new SubjectErasureReport(
                approvals: $mine()->where('state', ApprovalState::Open->value)->update(['state' => ApprovalState::Skipped->value]),
                comments: $mine()->whereNotNull('comment')->update(['comment' => null]),
            );
        });
    }

    public function skipOpen(string $instanceId): void
    {
        $this->approvals()
            ->where('instance_id', $instanceId)
            ->where('state', ApprovalState::Open->value)
            ->update(['state' => ApprovalState::Skipped->value]);
    }

    public function findApproval(int $id): ?Approval
    {
        $row = $this->approvals()->where('id', $id)->first();

        return $row === null ? null : $this->hydrate(Rows::of($row));
    }

    public function approvalsOf(string $instanceId): array
    {
        return array_map(fn (array $row): Approval => $this->hydrate($row, listed: true), Rows::all($this->approvals()->where('instance_id', $instanceId)->orderBy('id')->get()));
    }

    public function openFor(array $roles, int $limit = 50, int $offset = 0): array
    {
        if ($roles === [] || $limit < 1) {
            return [];
        }
        $offset = max(0, $offset);

        // Zuerst die mit Frist, dann die ohne: die Reihenfolge von NULL ist je Datenbank
        // verschieden, und der Builder kennt dafür nichts ohne SQL.
        $rows = Rows::all($this->openWithInstance($roles)->whereNotNull('a.due_at')->orderBy('a.due_at')->orderBy('a.id')->offset($offset)->limit($limit)->get());
        $missing = $limit - count($rows);
        if ($missing > 0) {
            $withDue = $offset === 0 ? 0 : $this->open($roles)->whereNotNull('a.due_at')->count();
            array_push($rows, ...Rows::all(
                $this->openWithInstance($roles)->whereNull('a.due_at')->orderBy('a.id')->offset(max(0, $offset - $withDue))->limit($missing)->get(),
            ));
        }

        return array_map(fn (array $row): OpenApproval => new OpenApproval(
            $this->hydrate($row, listed: true),
            Rows::str($row, 'definition_id'),
            Rows::int($row, 'definition_ver'),
            Rows::nullableText($row, 'definition_name') ?? Rows::str($row, 'definition_id'),
            Rows::nullableText($row, 'subject_type'),
            Rows::nullableText($row, 'subject_id'),
        ), $rows);
    }

    public function countOpenFor(array $roles): int
    {
        return $roles === [] ? 0 : $this->open($roles)->count();
    }

    private static function purpose(int $id): ContentPurpose
    {
        return new ContentPurpose('approval', 'comment', (string) $id);
    }

    private function approvals(): Builder
    {
        return $this->db->table($this->names->of('wf_approval'));
    }

    /**
     * @param list<string> $roles
     */
    private function open(array $roles): Builder
    {
        return $this->db->table($this->names->of('wf_approval as a'))->where('a.state', ApprovalState::Open->value)->whereIn('a.role', $roles);
    }

    /**
     * @param list<string> $roles
     */
    private function openWithInstance(array $roles): Builder
    {
        return $this->open($roles)
            ->join($this->names->of('wf_instance as i'), 'i.id', '=', 'a.instance_id')
            ->leftJoin($this->names->of('wf_definition as d'), static function (JoinClause $join): void {
                $join->on('d.id', '=', 'i.definition_id')->on('d.version', '=', 'i.definition_ver');
            })
            ->select(['a.*', 'i.definition_id', 'i.definition_ver', 'i.subject_type', 'i.subject_id', 'd.name as definition_name']);
    }

    /**
     * @param array<string, mixed> $row
     * @param bool                 $listed ein unlesbarer Kommentar sperrt die übrigen Freigaben nicht;
     *                                     an seiner Stelle steht ein Hinweis
     */
    private function hydrate(array $row, bool $listed = false): Approval
    {
        $state = Rows::str($row, 'state');
        $actorId = Rows::nullableText($row, 'actor_id');
        try {
            $comment = $this->content->openText($row, 'comment', self::purpose(Rows::int($row, 'id')));
        } catch (ContentCipherException $e) {
            $comment = $listed ? $e->getMessage() : throw $e;
        }

        return new Approval(
            id: Rows::int($row, 'id'),
            instanceId: Rows::str($row, 'instance_id'),
            step: Rows::str($row, 'step'),
            title: Rows::str($row, 'title'),
            role: Rows::str($row, 'role'),
            level: Rows::int($row, 'level'),
            state: ApprovalState::tryFrom($state)
                ?? throw new WorkflowException("Eine Freigabe hat den unbekannten Zustand '{$state}'."),
            requestedAt: $this->time(Rows::str($row, 'requested_at')),
            dueAt: $this->nullableTime($row, 'due_at'),
            actor: $actorId === null ? null : new Actor($actorId, Rows::text($row, 'actor_name')),
            comment: $comment,
            decidedAt: $this->nullableTime($row, 'decided_at'),
        );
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
