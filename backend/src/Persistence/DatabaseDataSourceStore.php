<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\AdminTriggerRepositoryInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Contracts\RestConnectionRepositoryInterface;
use WorkflowEngine\Contracts\RestEndpointRepositoryInterface;
use WorkflowEngine\Contracts\RestModelRepositoryInterface;
use WorkflowEngine\Contracts\SubjectEraserInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureCheckInterface;
use WorkflowEngine\Privacy\ErasureReport;
use WorkflowEngine\Privacy\InstanceErasure;
use WorkflowEngine\Privacy\SubjectErasureReport;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Rest\AuthType;
use WorkflowEngine\Rest\RestConnection;
use WorkflowEngine\Rest\RestEndpoint;
use WorkflowEngine\Rest\RestModelSpec;

/**
 * Ablage der Datenquellen über den Query-Builder (ADR 17): Verbindungen (Zugangsdaten nur verschlüsselt),
 * REST-Datenmodelle, Endpunkte (ADR 14), Admin-Trigger und das Protokoll (F-133 bis F-145).
 */
readonly class DatabaseDataSourceStore implements
    RestConnectionRepositoryInterface,
    RestModelRepositoryInterface,
    RestEndpointRepositoryInterface,
    AdminTriggerRepositoryInterface,
    AuditLogInterface,
    ActorEraserInterface,
    ErasureCheckInterface,
    SubjectEraserInterface
{
    use ErasesActors;

    private const string FORMAT = 'Y-m-d H:i:s';

    private SealedContent $content;

    /** @param ContentCipherInterface|null $cipher verschlüsselt die Einzelheiten im Protokoll (ADR 22), derselbe wie für die Durchläufe */
    public function __construct(
        private Connection $db,
        private ClockInterface $clock = new SystemClock(),
        private TableNames $names = new TableNames(),
        ?ContentCipherInterface $cipher = null,
    ) {
        $this->content = new SealedContent($cipher);
    }

    // ------------------------------------------------------------ Verbindungen

    public function findConnection(string $id): ?RestConnection
    {
        $row = $this->table('wf_rest_connection')->where('id', $id)->first();

        return $row === null ? null : self::connection(Rows::of($row));
    }

    public function allConnections(): array
    {
        return array_map(self::connection(...), Rows::all($this->table('wf_rest_connection')->orderBy('name')->orderBy('id')->get()));
    }

    public function saveConnection(RestConnection $connection): void
    {
        $now = $this->now();
        $this->table('wf_rest_connection')->upsert(
            [[
                'id' => $connection->id,
                'name' => $connection->name,
                'base_url' => $connection->baseUrl,
                'auth_type' => $connection->authType->value,
                'auth_header' => $connection->authHeader,
                'secret' => $connection->encryptedSecret,
                'created_at' => $now,
                'updated_at' => $now,
            ]],
            ['id'],
            ['name', 'base_url', 'auth_type', 'auth_header', 'secret', 'updated_at'],
        );
    }

    public function deleteConnection(string $id): void
    {
        $this->table('wf_rest_connection')->where('id', $id)->delete();
    }

    // ------------------------------------------------------------ Datenmodelle

    public function findModel(string $name): ?RestModelSpec
    {
        $row = $this->table('wf_rest_model')->where('name', $name)->first(['spec']);

        return $row === null ? null : self::spec(Rows::of($row));
    }

    public function allModels(): array
    {
        return array_map(self::spec(...), Rows::all($this->table('wf_rest_model')->orderBy('name')->get(['spec'])));
    }

    public function saveModel(RestModelSpec $model): void
    {
        $this->saveSpec('wf_rest_model', $model->name, $model->label, $model->connectionId, $model->toArray());
    }

    public function deleteModel(string $name): void
    {
        $this->table('wf_rest_model')->where('name', $name)->delete();
    }

    // ------------------------------------------------------------ Endpunkte

    public function findEndpoint(string $name): ?RestEndpoint
    {
        $row = $this->table('wf_rest_endpoint')->where('name', $name)->first(['spec']);

        return $row === null ? null : self::endpoint(Rows::of($row));
    }

    public function allEndpoints(): array
    {
        return array_map(self::endpoint(...), Rows::all($this->table('wf_rest_endpoint')->orderBy('name')->get(['spec'])));
    }

    public function saveEndpoint(RestEndpoint $endpoint): void
    {
        $this->saveSpec('wf_rest_endpoint', $endpoint->name, $endpoint->label, $endpoint->connectionId, $endpoint->toArray());
    }

    public function deleteEndpoint(string $name): void
    {
        $this->table('wf_rest_endpoint')->where('name', $name)->delete();
    }

    // ------------------------------------------------------------ Trigger

    public function findTrigger(string $id): ?AdminTrigger
    {
        $row = $this->table('wf_trigger')->where('id', $id)->first();

        return $row === null ? null : $this->trigger(Rows::of($row));
    }

    public function allTriggers(): array
    {
        return array_map($this->trigger(...), Rows::all($this->table('wf_trigger')->orderBy('name')->orderBy('id')->get()));
    }

    public function saveTrigger(AdminTrigger $trigger): void
    {
        $this->table('wf_trigger')->upsert(
            [[
                'id' => $trigger->id,
                'name' => $trigger->name,
                'model' => $trigger->model,
                'definition_id' => $trigger->definitionId,
                'conditions' => json_encode($trigger->conditionsToArray(), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'inputs' => Rows::encode($trigger->inputs),
                'interval_minutes' => $trigger->intervalMinutes,
                'lock_days' => $trigger->lockDays,
                'active' => $trigger->active ? 1 : 0,
                'last_polled_at' => $trigger->lastPolledAt === null ? null : $this->format($trigger->lastPolledAt),
                'updated_at' => $this->now(),
            ]],
            ['id'],
            ['name', 'model', 'definition_id', 'conditions', 'inputs', 'interval_minutes', 'lock_days', 'active', 'last_polled_at', 'updated_at'],
        );
    }

    public function deleteTrigger(string $id): void
    {
        $this->table('wf_trigger')->where('id', $id)->delete();
    }

    public function markPolled(string $id, \DateTimeImmutable $at): void
    {
        $this->table('wf_trigger')->where('id', $id)->update(['last_polled_at' => $this->format($at)]);
    }

    // ------------------------------------------------------------ Protokoll

    public function record(AuditEntry $entry): void
    {
        $this->table('wf_audit')->insert([
            'at' => $this->format($entry->at),
            'actor_id' => $entry->actor->id,
            'actor_name' => $entry->actor->name,
            'action' => $entry->action,
            'object_type' => $entry->objectType,
            'object_id' => $entry->objectId,
            'detail' => $this->content->json($entry->detail, [], self::purpose($entry->objectType, $entry->objectId)),
        ]);
    }

    public function entries(?string $objectType = null, ?string $objectId = null, int $limit = 100): array
    {
        $rows = Rows::all($this->table('wf_audit')
            ->when($objectType !== null, static fn (Builder $q) => $q->where('object_type', $objectType))
            ->when($objectId !== null, static fn (Builder $q) => $q->where('object_id', $objectId))
            ->orderByDesc('id')
            ->limit(max(1, min($limit, 1000)))
            ->get());

        return array_map(fn (array $row): AuditEntry => new AuditEntry(
            new \DateTimeImmutable(Rows::text($row, 'at'), $this->clock->now()->getTimezone()),
            new Actor(Rows::text($row, 'actor_id'), Rows::text($row, 'actor_name')),
            Rows::text($row, 'action'),
            Rows::text($row, 'object_type'),
            Rows::text($row, 'object_id'),
            $this->listedDetail($row),
        ), $rows);
    }

    /** Der Kommentar steckt in den verschlüsselten Einzelheiten; ohne sie zu lesen, bleibt er stehen. */
    public function assertErasable(ActorErasure $erasure): void
    {
        if (!$erasure->clearComments) {
            return;
        }
        $this->withoutValues(function () use ($erasure): void {
            foreach ($this->auditOf($erasure) as $rows) {
                foreach ($rows as $row) {
                    if ($row['actor_id'] === $erasure->actorId) {
                        $this->content->openJson($row, 'detail', self::purposeOf($row));
                    }
                }
            }
        });
    }

    public function eraseActor(ActorErasure $erasure): ErasureReport
    {
        return $this->withoutValues(function () use ($erasure): ErasureReport {
            $report = new ErasureReport();
            foreach ($this->auditOf($erasure) as $rows) {
                $report = $report->plus($this->db->transaction(function () use ($rows, $erasure): ErasureReport {
                    $changed = 0;
                    $comments = 0;
                    foreach ($rows as $row) {
                        if ($row['actor_id'] !== $erasure->actorId) {
                            continue; // die Spalte vergleicht ohne Gross- und Kleinschreibung
                        }
                        $update = ['actor_id' => $erasure->replacement->id, 'actor_name' => mb_substr($erasure->replacement->name, 0, 255)];
                        try {
                            $detail = $this->content->openJson($row, 'detail', self::purposeOf($row));
                        } catch (ContentCipherException $e) {
                            $detail = $erasure->clearComments ? throw $e : [];
                        }
                        if (isset($detail['comment'])) {
                            ++$comments; // Kopie des Kommentars an der Freigabe
                            if ($erasure->clearComments) {
                                unset($detail['comment']);
                                $update['detail'] = $this->content->json($detail, [], self::purposeOf($row));
                            }
                        }
                        $changed += $this->table('wf_audit')->where('id', $row['id'])->update($update);
                    }

                    return new ErasureReport(audit: $changed, comments: $comments);
                }, 3));
            }

            return $report;
        });
    }

    /** Das Protokoll hält zu jedem Entscheid eine Kopie des Kommentars. */
    public function eraseInstance(InstanceErasure $erasure): SubjectErasureReport
    {
        return $this->withoutValues(function () use ($erasure): SubjectErasureReport {
            foreach (array_chunk(array_map(strval(...), $erasure->approvalIds), self::ERASE_PORTION) as $ids) {
                $rows = $this->table('wf_audit')->where('object_type', 'approval')->whereIn('object_id', $ids)
                    // In einer Transaktion des Hosts sähe ein gewöhnliches Lesen einen alten Stand (#62).
                    ->when($this->db->transactionLevel() > 0, static fn (Builder $q): Builder => $q->lockForUpdate())
                    ->get(['id', 'object_type', 'object_id', 'detail']);
                foreach (Rows::all($rows) as $row) {
                    try {
                        $detail = $this->content->openJson($row, 'detail', self::purposeOf($row));
                    } catch (ContentCipherException) {
                        $detail = ['instanceId' => $erasure->instanceId, 'comment' => null];
                    }
                    $kept = array_intersect_key($detail, array_flip(['instanceId', 'step', 'role', 'level']));
                    if ($kept !== $detail) {
                        $this->table('wf_audit')->where('id', $row['id'])->update(['detail' => $this->content->json($kept, [], self::purposeOf($row))]);
                    }
                }
            }

            return new SubjectErasureReport();
        });
    }

    // ------------------------------------------------------------ Hilfen

    /**
     * @return \Generator<int, non-empty-list<array<string, mixed>>>
     */
    private function auditOf(ActorErasure $erasure): \Generator
    {
        return $this->portions(
            'wf_audit',
            ['id', 'actor_id', 'object_type', 'object_id', 'detail'],
            static fn (Builder $q): Builder => $q->where('actor_id', $erasure->actorId),
        );
    }

    /**
     * Ein unlesbarer Eintrag sperrt die übrigen nicht.
     *
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     */
    private function listedDetail(array $row): array
    {
        try {
            return $this->content->openJson($row, 'detail', self::purposeOf($row));
        } catch (ContentCipherException $e) {
            return ['unreadable' => $e->getMessage()];
        }
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function purposeOf(array $row): ContentPurpose
    {
        return self::purpose(Rows::text($row, 'object_type'), Rows::text($row, 'object_id'));
    }

    /** Die ID des Eintrags steht beim Schreiben noch nicht fest, darum das Objekt. */
    private static function purpose(string $objectType, string $objectId): ContentPurpose
    {
        return new ContentPurpose('audit', 'detail', "{$objectType}:{$objectId}");
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function connection(array $row): RestConnection
    {
        $header = $row['auth_header'] ?? null;
        $secret = $row['secret'] ?? null;

        return new RestConnection(
            Rows::text($row, 'id'),
            Rows::text($row, 'name'),
            Rows::text($row, 'base_url'),
            AuthType::tryFrom(Rows::text($row, 'auth_type')) ?? AuthType::None,
            is_string($header) ? $header : null,
            is_string($secret) ? $secret : null,
        );
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function spec(array $row): RestModelSpec
    {
        $data = json_decode(Rows::text($row, 'spec'), true);

        return RestModelSpec::fromArray(is_array($data) ? $data : []);
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function endpoint(array $row): RestEndpoint
    {
        $data = json_decode(Rows::text($row, 'spec'), true);

        return RestEndpoint::fromArray(is_array($data) ? $data : []);
    }

    /**
     * @param array<string, mixed> $row
     */
    private function trigger(array $row): AdminTrigger
    {
        $conditions = json_decode(Rows::text($row, 'conditions'), true);
        $inputs = json_decode(Rows::text($row, 'inputs'), true);
        $mapping = [];
        foreach (is_array($inputs) ? $inputs : [] as $input => $field) {
            if (is_string($field)) {
                $mapping[(string) $input] = $field;
            }
        }
        $polled = $row['last_polled_at'] ?? null;

        return new AdminTrigger(
            Rows::text($row, 'id'),
            Rows::text($row, 'name'),
            Rows::text($row, 'model'),
            AdminTrigger::conditionsFromArray(is_array($conditions) ? $conditions : []),
            Rows::text($row, 'definition_id'),
            $mapping,
            (int) Rows::text($row, 'interval_minutes'),
            (int) Rows::text($row, 'lock_days'),
            Rows::text($row, 'active') === '1',
            is_string($polled) ? new \DateTimeImmutable($polled, $this->clock->now()->getTimezone()) : null,
        );
    }

    /**
     * Datenmodell oder Endpunkt: Name, Bezeichnung, Verbindung und die Beschreibung als JSON.
     *
     * @param array<mixed> $spec
     */
    private function saveSpec(string $table, string $name, string $label, string $connectionId, array $spec): void
    {
        $this->table($table)->upsert(
            [[
                'name' => $name,
                'label' => $label,
                'connection_id' => $connectionId,
                'spec' => json_encode($spec, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
                'updated_at' => $this->now(),
            ]],
            ['name'],
            ['label', 'connection_id', 'spec', 'updated_at'],
        );
    }

    private function now(): string
    {
        return $this->clock->now()->format(self::FORMAT);
    }

    private function format(\DateTimeImmutable $at): string
    {
        return $at->setTimezone($this->clock->now()->getTimezone())->format(self::FORMAT);
    }

    /** @param string $table Name mit Standardpräfix ({@see TableNames}) */
    private function table(string $table): Builder
    {
        return $this->db->table($this->names->of($table));
    }
}
