<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\Query\JoinClause;
use Illuminate\Database\SQLiteConnection;
use Illuminate\Database\UniqueConstraintViolationException;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\BlockedInstancesInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Contracts\DefinitionDeleteInterface;
use WorkflowEngine\Contracts\DefinitionLockInterface;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\DraftDiscardInterface;
use WorkflowEngine\Contracts\InstanceLockInterface;
use WorkflowEngine\Contracts\InstanceQueryInterface;
use WorkflowEngine\Contracts\InstanceQueueInterface;
use WorkflowEngine\Contracts\ModelUsageQueryInterface;
use WorkflowEngine\Contracts\SubjectInstancesInterface;
use WorkflowEngine\Contracts\SubjectMoverInterface;
use WorkflowEngine\Contracts\TemplateUsage;
use WorkflowEngine\Contracts\WaitingParentsInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionStructure;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Definition\DefinitionUsage;
use WorkflowEngine\Definition\DraftDiscardBlock;
use WorkflowEngine\Definition\SavedVersion;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\VersionSummary;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\SubjectMoveException;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\ModelUsage;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Privacy\ActorErasure;
use WorkflowEngine\Privacy\ErasureCheckInterface;
use WorkflowEngine\Privacy\ErasureReport;

/**
 * Ablage von Definitionen, Durchläufen und Verlauf über den Query-Builder (ADR 17).
 *
 * Zeitpunkte stehen als DATETIME in der Zeitzone der Uhr, wie in 2.x. Alle Zeitpunkte
 * (auch `updated_at` und der Verlauf) kommen aus der Uhr, damit Tests und Lease
 * deterministisch sind.
 *
 * @phpstan-import-type Structure from DefinitionStructure
 */
readonly class DatabaseWorkflowRepository implements
    WorkflowRepositoryInterface,
    DefinitionRepositoryInterface,
    InstanceQueryInterface,
    InstanceQueueInterface,
    InstanceLockInterface,
    ErasureCheckInterface,
    ModelUsageQueryInterface,
    ActorEraserInterface,
    SubjectInstancesInterface,
    SubjectMoverInterface,
    WaitingParentsInterface,
    BlockedInstancesInterface,
    DraftDiscardInterface,
    DefinitionLockInterface,
    DefinitionDeleteInterface
{
    use ErasesActors;
    use ErasesSubjects;
    use LocksInstances;
    use RecoversInstances;

    private const string FORMAT = 'Y-m-d H:i:s';

    /**
     * Sperrklausel für den Claim auf MariaDB/MySQL (ADR 4). Der Builder kennt
     * `lockForUpdate()`, aber kein `skipLocked()`; `lock()` nimmt die Klausel als Text.
     * Einzige Ausnahme der Prüfung auf Roh-SQL (`NoRawSqlTest`, ADR 17).
     */
    private const string SKIP_LOCKED = 'for update skip locked';

    /**
     * Versuche für die Claim-Transaktion. Parallele Läufe mit `SKIP LOCKED` können sich auf
     * InnoDB gegenseitig als Deadlock abbrechen (Lückensperren auf den Indizes, die das
     * Belegen ändert; so schon in 3.x). Der Builder wiederholt dann die ganze Transaktion.
     */
    private const int CLAIM_ATTEMPTS = 5;

    /** Status, die als «laufend» zählen; abgebrochene zählen als beendet (9.14). */
    private const array RUNNING = ['running', 'waiting_event', 'waiting_timer'];

    /** Verhindern das Löschen des Ablaufs: Auch einen fehlgeschlagenen Durchlauf schaut sich noch jemand an. */
    private const array OPEN = [...self::RUNNING, 'failed'];

    /** Bleiben im Kontext lesbar, auch wenn die Ablage verschlüsselt (ADR 22): Danach sucht die Engine. */
    private const array SEARCHABLE_CONTEXT = [
        ContextKeys::STARTED_BY,
        ContextKeys::SUBMITTED_BY,
        ContextKeys::REJECTED_BY,
        ContextKeys::PARENT_LINK,
        ContextKeys::AWAIT_WORKFLOW,
        ContextKeys::STARTED_FROM,
        ContextKeys::SUB_WORKFLOW_DONE,
        ContextKeys::ERASED,
        ContextKeys::BLOCKED,
    ];

    /** Dasselbe im Verlauf. */
    private const array SEARCHABLE_DETAIL = ['actorId'];

    /**
     * So lang darf ein Fehlertext am Durchlauf sein, wenn er verschlüsselt wird: Die Spalte fasst
     * 64 KB. Der ganze Text steht im Verlauf.
     */
    private const int SEALED_ERROR_BYTES = 16_000;

    /** Zeichen in `subject_type` und `subject_id`, siehe {@see Schema\Tables}. */
    private const int SUBJECT_LENGTH = 64;

    private ClaimStrategy $claim;

    private SealedContent $content;

    /**
     * @param ContentCipherInterface|null $cipher verschlüsselt Kontext, Fehlertexte und Verlauf (ADR 22);
     *                                            die anderen Ablagen brauchen denselben
     */
    public function __construct(
        private Connection $db,
        private ClockInterface $clock = new SystemClock(),
        ?ClaimStrategy $claim = null,
        private TableNames $names = new TableNames(),
        ?ContentCipherInterface $cipher = null,
    ) {
        $this->claim = $claim ?? ClaimStrategy::for($db);
        $this->content = new SealedContent($cipher);
    }

    // ---------------------------------------------------------------- Definitionen (Engine)

    public function findDefinition(string $id, ?int $version = null): WorkflowDefinition
    {
        if ($version === null) {
            return $this->startDefinition($id);
        }

        return $this->parse($id, $this->one($this->definitions()->where('id', $id)->where('version', $version), ['version', 'definition'])
            ?? throw NotFoundException::definition($id, $version));
    }

    public function withStartable(string $id, \Closure $work): mixed
    {
        return $this->transaction(function () use ($id, $work): mixed {
            if (DatabaseConnection::isMySqlFamily($this->db)) {
                // Geteilt, damit sich Starts nicht gegenseitig aufhalten. Zuerst die älteste Version, wie
                // {@see self::lockedNewest()}: Wer sie hat, hält alle Änderungen an diesem Ablauf auf.
                $this->one($this->definitions()->where('id', $id)->orderBy('version')->limit(1)->sharedLock(), ['version']);
            } else {
                $this->definitions()->where('id', $id)->update(['id' => $id]);
            }

            return $work($this->startDefinition($id, locked: true));
        }, 3);
    }

    private function startDefinition(string $id, bool $locked = false): WorkflowDefinition
    {
        return $this->parse($id, $this->startable($id, $locked) ?? throw new NotFoundException($this->current($id) !== null
            ? "Workflow '{$id}' ist nicht aktiv und lässt sich nicht starten."
            : "Workflow '{$id}' nicht gefunden."));
    }

    // ---------------------------------------------------------------- Definitionen (Verwaltung)

    public function save(WorkflowDefinition $definition, DefinitionStatus $status): SavedVersion
    {
        return $this->transaction(fn (): SavedVersion => $this->store($definition, $status, $this->lockedNewest($definition->id)), 3);
    }

    public function saveIf(WorkflowDefinition $definition, DefinitionStatus $status, ?string $revision): ?SavedVersion
    {
        if ($revision === null) {
            return $this->createFirst($definition, $status);
        }

        return $this->transaction(function () use ($definition, $status, $revision): ?SavedVersion {
            $current = $this->lockedNewest($definition->id);
            if ($current === null || self::isDeleted($current) || self::revision($current) !== $revision) {
                return null;
            }

            return $this->store($definition, $status, $current);
        }, 3);
    }

    /**
     * Ohne Sperre: Wer eine fehlende ID sperrt, sperrt die Lücke im Index, und gleichzeitige
     * Einfügungen blockieren sich gegenseitig (1213). Es entscheidet der Primärschlüssel.
     */
    private function createFirst(WorkflowDefinition $definition, DefinitionStatus $status): ?SavedVersion
    {
        $newest = $this->one($this->newestFirst($definition->id));
        if ($newest !== null && !self::isDeleted($newest)) {
            return null;
        }
        try {
            return $this->transaction(function () use ($definition, $status, $newest): ?SavedVersion {
                if ($newest === null) {
                    return $this->insertVersion($definition, $status, 1);
                }
                $newest = $this->lockedNewest($definition->id);

                return $newest === null || self::isDeleted($newest) ? $this->store($definition, $status, $newest) : null;
            }, 5);
        } catch (UniqueConstraintViolationException) {
            return null;
        }
    }

    /** Die neueste Version, die kein Entwurf ist: Sie bestimmt, ob und womit Durchläufe starten (ADR 3). */
    private function governing(string $id): Builder
    {
        return $this->definitions()->where('id', $id)->where('status', '<>', DefinitionStatus::Draft->value)->orderByDesc('version')->limit(1);
    }

    /**
     * Die massgebende Version, wenn sich der Ablauf damit starten lässt.
     *
     * Nach den Regeln von 4.0 gespeichert, schaltet ein neuerer Entwurf den Ablauf aus: Er trägt `active`, die
     * aktive Version darunter nicht mehr. So bleibt er aus, ob die Migration 4.1.0-001 gelaufen ist oder nicht.
     *
     * @param bool $locked liest sperrend, also auch in einer Transaktion der Host-App den neuesten Stand
     *
     * @return array<string, mixed>|null
     */
    private function startable(string $id, bool $locked = false): ?array
    {
        $lock = static fn (Builder $q): Builder => $locked ? $q->sharedLock() : $q;
        $row = $this->one($lock($this->governing($id)), ['version', 'status', 'active', 'definition']);
        if ($row === null || self::status($row) !== DefinitionStatus::Active) {
            return null;
        }
        $off = Rows::int($row, 'active') !== 1
            && $this->one($lock($this->definitions()->where('id', $id)->where('version', '>', Rows::int($row, 'version'))->limit(1)), ['version']) !== null;

        return $off ? null : $row;
    }

    /**
     * Neueste Version, gesperrt bis zum Ende der Transaktion.
     *
     * @return array<string, mixed>|null
     */
    private function newest(string $id): ?array
    {
        return $this->one($this->newestFirst($id)->lockForUpdate());
    }

    private function newestFirst(string $id): Builder
    {
        return $this->definitions()->where('id', $id)->orderByDesc('version')->limit(1);
    }

    /**
     * Die neueste Version ohne Sperre; null auch, wenn der Ablauf gelöscht ist.
     *
     * @return array<string, mixed>|null
     */
    private function current(string $id): ?array
    {
        $row = $this->one($this->newestFirst($id));

        return $row === null || self::isDeleted($row) ? null : $row;
    }

    /**
     * Die Spalte `deleted_at` gibt es seit der Migration 4.1.0-002. Gelesen wird sie mit `*`, nie in einer
     * Bedingung: Vor der Migration läuft so alles ausser dem Löschen.
     *
     * @param array<string, mixed> $row
     */
    private static function isDeleted(array $row): bool
    {
        return ($row['deleted_at'] ?? null) !== null;
    }

    /**
     * Bis zu dieser Version gehört alles zu einem gelöschten Ablauf; 0, wenn die ID nie gelöscht wurde.
     *
     * @param array<string, mixed>|null $newest
     */
    private function deletedUpTo(string $id, ?array $newest): int
    {
        if ($newest === null || !array_key_exists('deleted_at', $newest)) {
            return 0;
        }
        $row = $this->one($this->newestFirst($id)->whereNotNull('deleted_at'), ['version']);

        return $row === null ? 0 : Rows::int($row, 'version');
    }

    /**
     * Wie {@see self::newest()}. Schreibt, statt nur sperrend zu lesen, wie {@see LocksInstances}. Jede
     * Änderung an einem Ablauf beginnt so: Alle sperren die Versionen in derselben Reihenfolge.
     *
     * @return array<string, mixed>|null
     */
    private function lockedNewest(string $id): ?array
    {
        $this->definitions()->where('id', $id)->update(['id' => $id]);

        return $this->newest($id);
    }

    /** @param array<string, mixed> $row */
    private static function revision(array $row): string
    {
        return DefinitionRevision::of(Rows::int($row, 'version'), DefinitionStatus::from(Rows::str($row, 'status')), Rows::str($row, 'definition'));
    }

    /**
     * @param array<string, mixed>|null $current aus {@see self::newest()}
     */
    private function store(WorkflowDefinition $definition, DefinitionStatus $status, ?array $current): SavedVersion
    {
        $currentVersion = $current === null ? null : Rows::int($current, 'version');
        if ($current !== null && self::isDeleted($current)) {
            // Neu angelegt nach dem Löschen: weiter mit der nächsten Nummer. Alte Durchläufe behalten ihre.
            return $this->insertVersion($definition, $status, (int) $currentVersion + 1);
        }

        // Ein Entwurf über «Aktiv» nähme die Version aus dem Betrieb, einer über «Inaktiv» schaltete
        // eine ältere aktive wieder ein.
        $replaceable = match ($status) {
            DefinitionStatus::Active => false,
            DefinitionStatus::Inactive => true,
            DefinitionStatus::Draft => $current !== null && self::status($current) === DefinitionStatus::Draft,
        };
        $overwrite = $currentVersion !== null
            && $replaceable
            && $this->countInstances($definition->id, $currentVersion) === 0;

        // Ein Entwurf neben einer anderen Version lässt `active` dort stehen (siehe Tables).
        $draft = $status === DefinitionStatus::Draft;
        if (!$draft) {
            $this->definitions()->where('id', $definition->id)->update(['active' => 0]);
        }
        if ($draft && !$overwrite && $current !== null && self::status($current) === DefinitionStatus::Active) {
            // Eine Zeile der Host-App trägt `active` vielleicht nicht; darunter gälte sie als ausgeschaltet.
            $this->definitions()->where('id', $definition->id)->where('version', $currentVersion)->update(['active' => 1]);
        }
        if ($overwrite) {
            $this->definitions()->where('id', $definition->id)->where('version', $currentVersion)->update([
                'name' => $definition->name,
                'definition' => DefinitionRevision::json($definition),
                'status' => $status->value,
                'updated_at' => $this->now(),
            ] + ($draft ? [] : ['active' => 1]));

            return new SavedVersion($definition->id, (int) $currentVersion, $status, false);
        }

        return $this->insertVersion($definition, $status, ($currentVersion ?? 0) + 1, !$draft || $currentVersion === null);
    }

    private function insertVersion(WorkflowDefinition $definition, DefinitionStatus $status, int $version, bool $active = true): SavedVersion
    {
        $now = $this->now();
        $this->definitions()->insert([
            'id' => $definition->id,
            'version' => $version,
            'name' => $definition->name,
            'definition' => DefinitionRevision::json($definition),
            'active' => $active ? 1 : 0,
            'status' => $status->value,
            'created_at' => $now,
            'updated_at' => $now,
        ]);

        return new SavedVersion($definition->id, $version, $status, true);
    }

    public function listDefinitions(): array
    {
        // Neueste Version je Ablauf: keine höhere Version derselben id.
        $rows = Rows::all($this->table('wf_definition as d')
            ->select(['d.*'])
            ->selectSub(Rows::count($this->table('wf_definition as o')->whereColumn('o.id', 'd.id')->whereColumn('o.version', '<', 'd.version')), 'older')
            ->selectSub(Rows::count($this->table('wf_instance as i')->whereColumn('i.definition_id', 'd.id')), 'total')
            ->selectSub(Rows::count($this->table('wf_instance as i')->whereColumn('i.definition_id', 'd.id')->whereIn('i.status', self::RUNNING)), 'running')
            ->whereNotExists($this->newerVersion())
            ->orderBy('d.name')
            ->orderBy('d.id')
            ->get());

        $deleted = $this->allDeletedUpTo($rows);
        $rows = array_values(array_filter($rows, static fn (array $row): bool => !self::isDeleted($row)));

        // Laufende Durchläufe auf älteren Versionen (E-66), eine Abfrage für alle Abläufe.
        $older = [];
        foreach (Rows::all($this->table('wf_definition as d')
            ->select(['d.id', 'd.version'])
            ->selectSub($this->runningOn(), 'running')
            ->whereExists($this->newerVersion())
            ->orderBy('d.id')
            ->orderByDesc('d.version')
            ->get()) as $row) {
            $running = Rows::int($row, 'running');
            if ($running > 0) {
                $older[Rows::str($row, 'id')][] = ['version' => Rows::int($row, 'version'), 'running' => $running];
            }
        }

        // Neben einem neueren Entwurf: die massgebende Version, wenn sie aktiv ist (siehe startable()).
        $beside = [];
        foreach (Rows::all($this->table('wf_definition as d')
            ->select(['d.id', 'd.version', 'd.definition'])
            ->where('d.status', DefinitionStatus::Active->value)
            ->where('d.active', 1)
            ->whereExists($this->newerVersion())
            ->whereNotExists($this->newerVersion(ignoreDrafts: true))
            ->get()) as $row) {
            $beside[Rows::str($row, 'id')] = $row;
        }

        $out = [];
        foreach ($rows as $row) {
            $id = Rows::str($row, 'id');
            $structure = $this->structure($id, $row);
            $isActive = self::status($row) === DefinitionStatus::Active;
            $active = $isActive ? $row : $beside[$id] ?? null;
            $before = $deleted[$id] ?? 0;
            $out[] = new DefinitionSummary(
                id: $id,
                name: Rows::str($row, 'name'),
                version: Rows::int($row, 'version'),
                status: self::status($row),
                updatedAt: $this->time(Rows::str($row, 'updated_at')),
                runningInstances: Rows::int($row, 'running'),
                // Unter derselben ID gab es schon einen Ablauf: Seine Versionen und Durchläufe zählen nicht mit.
                totalInstances: $before === 0 ? Rows::int($row, 'total') : $this->instances()->where('definition_id', $id)->where('definition_ver', '>', $before)->count(),
                olderVersions: $before === 0 ? Rows::int($row, 'older') : $this->definitions()->where('id', $id)->where('version', '>', $before)->count() - 1,
                structure: $structure,
                olderRunning: $older[$id] ?? [],
                activeVersion: $active === null ? null : Rows::int($active, 'version'),
                activeInputs: $active === null ? null : ($isActive ? $structure : $this->structure($id, $active))['inputs'] ?? null,
            );
        }

        return $out;
    }

    /**
     * {@see self::deletedUpTo()} für alle Abläufe.
     *
     * @param list<array<string, mixed>> $rows aus `wf_definition`
     *
     * @return array<string, int>
     */
    private function allDeletedUpTo(array $rows): array
    {
        $out = [];
        if ($rows !== [] && array_key_exists('deleted_at', $rows[0])) {
            foreach (Rows::all($this->definitions()->whereNotNull('deleted_at')->orderBy('version')->get(['id', 'version'])) as $row) {
                $out[Rows::str($row, 'id')] = Rows::int($row, 'version');
            }
        }

        return $out;
    }

    public function versions(string $id): array
    {
        $current = $this->current($id);
        if ($current === null) {
            return [];
        }
        $rows = Rows::all($this->table('wf_definition as d')
            ->select(['d.version', 'd.name', 'd.status', 'd.created_at', 'd.updated_at'])
            ->selectSub(Rows::count($this->onVersion()), 'total')
            ->selectSub($this->runningOn(), 'running')
            ->selectSub(Rows::count($this->onVersion()->where('i.status', InstanceStatus::Failed->value)->whereNull('i.context->' . ContextKeys::ERASED)), 'resumable')
            ->where('d.id', $id)
            ->where('d.version', '>', $this->deletedUpTo($id, $current))
            ->orderByDesc('d.version')
            ->get());

        $out = [];
        $governing = null;
        foreach ($rows as $index => $row) {
            $total = Rows::int($row, 'total');
            $isGoverning = $governing === null && self::status($row) !== DefinitionStatus::Draft;
            if ($isGoverning) {
                $governing = Rows::int($row, 'version');
            }
            $out[] = new VersionSummary(
                version: Rows::int($row, 'version'),
                name: Rows::str($row, 'name'),
                status: self::status($row),
                createdAt: $this->time(Rows::str($row, 'created_at')),
                updatedAt: $this->time(Rows::str($row, 'updated_at')),
                runningInstances: Rows::int($row, 'running'),
                totalInstances: $total,
                deleteBlockedBy: match (true) {
                    $index === 0 => VersionDeleteBlock::Latest,
                    $isGoverning => VersionDeleteBlock::Current,
                    $total > 0 => VersionDeleteBlock::Referenced,
                    default => null,
                },
                resumableInstances: Rows::int($row, 'resumable'),
            );
        }

        return $out;
    }

    public function deleteVersion(string $id, int $version): ?VersionDeleteBlock
    {
        // Prüfen und löschen in einer Transaktion mit Sperre: Sonst könnte dazwischen eine neue
        // Version oder ein Durchlauf entstehen.
        return $this->transaction(function () use ($id, $version): ?VersionDeleteBlock {
            $newest = $this->lockedNewest($id);
            $exists = $this->definitions()->where('id', $id)->where('version', $version)->exists();
            if ($newest === null || !$exists || $version <= $this->deletedUpTo($id, $newest)) {
                return VersionDeleteBlock::NotFound;
            }
            if ($version >= Rows::int($newest, 'version')) {
                return VersionDeleteBlock::Latest;
            }
            $governing = $this->one($this->governing($id)->lockForUpdate(), ['version']);
            if ($governing !== null && $version === Rows::int($governing, 'version')) {
                return VersionDeleteBlock::Current;
            }
            if ($this->countInstances($id, $version) > 0) {
                return VersionDeleteBlock::Referenced;
            }
            $this->definitions()->where('id', $id)->where('version', $version)->delete();

            return null;
        }, 3);
    }

    public function discardDraft(string $id, string $revision): ?DraftDiscardBlock
    {
        return $this->transaction(function () use ($id, $revision): ?DraftDiscardBlock {
            $draft = $this->lockedNewest($id);
            if ($draft === null || self::isDeleted($draft)) {
                return DraftDiscardBlock::NotFound;
            }
            if (self::revision($draft) !== $revision) {
                return DraftDiscardBlock::Stale;
            }
            if (self::status($draft) !== DefinitionStatus::Draft) {
                return DraftDiscardBlock::NotDraft;
            }
            $version = Rows::int($draft, 'version');
            if ($this->countInstances($id, $version) > 0) {
                return DraftDiscardBlock::Referenced;
            }
            $below = $this->one($this->newestFirst($id)->where('version', '<', $version)->where('version', '>', $this->deletedUpTo($id, $draft)), ['version', 'status']);
            if ($below === null) {
                return DraftDiscardBlock::OnlyVersion;
            }
            $startable = $this->startable($id) !== null;
            $this->definitions()->where('id', $id)->where('version', $version)->delete();

            // Der Entwurf gibt `active` nach unten weiter. Hat er die aktive Version ausgeschaltet
            // (gespeichert mit 4.0), wird sie «Inaktiv»: Sonst liefe der Ablauf wieder an.
            $changes = Rows::int($draft, 'active') === 1 ? ['active' => 1] : [];
            if (!$startable && self::status($below) === DefinitionStatus::Active) {
                $changes = ['active' => 1, 'status' => DefinitionStatus::Inactive->value, 'updated_at' => $this->now()];
            }
            if ($changes !== []) {
                $this->definitions()->where('id', $id)->where('version', Rows::int($below, 'version'))->update($changes);
            }

            return null;
        }, 3);
    }

    public function canDeleteDefinitions(): bool
    {
        return $this->db->getSchemaBuilder()->hasColumn($this->names->of('wf_definition'), 'deleted_at');
    }

    public function deleteDefinition(string $id, string $revision): ?DefinitionDeleteBlock
    {
        return $this->transaction(function () use ($id, $revision): ?DefinitionDeleteBlock {
            $newest = $this->lockedNewest($id);
            if ($newest === null || self::isDeleted($newest)) {
                return DefinitionDeleteBlock::NotFound;
            }
            if (!array_key_exists('deleted_at', $newest)) {
                return DefinitionDeleteBlock::NotReady;
            }
            if (self::revision($newest) !== $revision) {
                return DefinitionDeleteBlock::Stale;
            }
            if ($this->startable($id) !== null) {
                return DefinitionDeleteBlock::Active;
            }
            if (array_sum($this->openInstances($id)) > 0) {
                return DefinitionDeleteBlock::OpenInstances;
            }
            if ($this->definitionUsage($id) !== []) {
                return DefinitionDeleteBlock::Used;
            }

            // Stehen bleiben die Versionen mit Durchläufen und die neueste, damit ihre Nummer vergeben bleibt.
            // Ein Entwurf ohne Durchlauf verschwindet auch dann: Auf ihn zeigt nichts (wie bei discardDraft()).
            $versions = $this->versions($id);
            $onlyDrafts = array_filter($versions, static fn (VersionSummary $v): bool => $v->status !== DefinitionStatus::Draft || $v->totalInstances > 0) === [];
            foreach ($versions as $index => $version) {
                $row = $this->definitions()->where('id', $id)->where('version', $version->version);
                if ($version->totalInstances === 0 && ($index > 0 || $onlyDrafts)) {
                    $row->delete();
                } else {
                    // «Inaktiv» und ohne `active`: So startet er auch nach einem Rückschritt auf 4.0 nicht.
                    $row->update(['status' => DefinitionStatus::Inactive->value, 'active' => 0, 'deleted_at' => $this->now()]);
                }
            }

            return null;
        }, 3);
    }

    public function openInstances(string $id): array
    {
        $failed = $this->open()->where('definition_id', $id)->where('status', 'failed')->count();

        return ['running' => $this->open()->where('definition_id', $id)->count() - $failed, 'failed' => $failed];
    }

    /** Geleerte (ADR 23) zählen als beendet, auch fehlgeschlagene. */
    private function open(): Builder
    {
        return $this->instances()->whereIn('status', self::OPEN)->whereNull('context->' . ContextKeys::ERASED);
    }

    public function definitionUsage(string $id): array
    {
        $open = [];
        foreach (Rows::all($this->open()->distinct()->get(['definition_id', 'definition_ver'])) as $row) {
            $open[Rows::str($row, 'definition_id')][Rows::int($row, 'definition_ver')] = true;
        }
        $usage = $newest = $governing = [];
        foreach (array_reverse($this->allDefinitionSteps()) as [$other, $version, $steps, $status]) {
            $isNewest = !isset($newest[$other]);
            $newest[$other] = true;
            $isGoverning = !isset($governing[$other]) && $status !== DefinitionStatus::Draft;
            if ($isGoverning) {
                $governing[$other] = true;
            }
            if ($other !== $id && ($isNewest || $isGoverning || isset($open[$other][$version]))) {
                array_unshift($usage, ...DefinitionUsage::scan($id, $other, $version, $steps));
            }
        }

        return $usage;
    }

    public function findJson(string $id, ?int $version = null): ?string
    {
        $row = $version === null
            ? $this->current($id)
            : $this->one($this->definitions()->where('id', $id)->where('version', $version), ['definition']);

        return $row === null ? null : Rows::str($row, 'definition');
    }

    public function templateUsage(string $templateId): array
    {
        $usage = [];
        foreach ($this->allDefinitionSteps() as [$id, $version, $steps]) {
            foreach ($steps as $name => $step) {
                if (!is_array($step)) {
                    continue;
                }
                $config = is_array($step['config'] ?? null) ? $step['config'] : [];
                $ui = is_array($step['ui'] ?? null) ? $step['ui'] : [];
                if (($config['templateId'] ?? null) === $templateId || ($ui['template'] ?? null) === $templateId) {
                    $usage[] = new TemplateUsage($id, $version, (string) $name);
                }
            }
        }

        return $usage;
    }

    public function modelUsage(string $model): array
    {
        $usage = [];
        foreach ($this->allDefinitionSteps() as [$id, $version, $steps]) {
            array_push($usage, ...ModelUsage::scan($model, $id, $version, $steps));
        }

        return $usage;
    }

    // ---------------------------------------------------------------- Durchläufe

    public function saveInstance(WorkflowInstance $instance): void
    {
        if ($instance->unread) {
            throw ContentCipherException::wouldOverwrite("Durchlauf {$instance->id}");
        }
        $now = $this->now();
        $values = [
            'current_step' => $instance->currentStep,
            'status' => $instance->status->value,
            'context' => $this->sealedContext($instance),
            'wake_at' => $instance->wakeAt === null ? null : LocalTime::until($instance->wakeAt, $this->clock->now()),
            'attempts' => $instance->attempts,
            'last_error' => $this->sealedError($instance),
            'updated_at' => $now,
        ];
        if (!$instance->isStored()) {
            try {
                $this->instances()->insert($values + [
                    'id' => $instance->id,
                    'definition_id' => $instance->definitionId,
                    'definition_ver' => $instance->definitionVersion,
                    'subject_type' => $instance->subjectType,
                    'subject_id' => $instance->subjectId,
                    'created_at' => $now,
                ]);
                $instance->markStored();

                return;
            } catch (UniqueConstraintViolationException) {
                // Von der Host-App selbst gebaut, obwohl es ihn schon gibt.
            }
        }
        // Nur ändern, nie neu anlegen: Ist die Zeile gelöscht oder geleert (ADR 23), bringt ein alter Stand nichts zurück.
        $this->instances()->where('id', $instance->id)->whereNull('context->' . ContextKeys::ERASED)->update($values);
        $instance->markStored();
    }

    public function findInstance(string $id): ?WorkflowInstance
    {
        // In einer Transaktion sperrend lesen: Auf MySQL und MariaDB legt das erste Lesen den Stand
        // fest. Ruft der Host die Engine in seiner Transaktion auf, sähe ein gewöhnliches Lesen
        // selbst unter der Sperre einen veralteten Durchlauf (#62).
        $row = $this->one($this->instances()->where('id', $id)
            ->when($this->db->transactionLevel() > 0, static fn (Builder $q): Builder => $q->lockForUpdate()));

        if ($row === null) {
            return null;
        }
        $instance = $this->hydrate($row);
        if (!$instance->isErased()) {
            HeldInstances::on($this->db)->confirm($id);
        }

        return $instance;
    }

    public function moveSubject(?string $fromType, #[\SensitiveParameter] string $fromId, ?string $toType, #[\SensitiveParameter] string $toId): int
    {
        // Auch SQLite prüft hier: Dort fasste die Spalte mehr, nach einem Wechsel der Datenbank nicht mehr.
        foreach (['Typ' => $toType ?? '', 'ID' => $toId] as $what => $value) {
            if (mb_strlen($value) > self::SUBJECT_LENGTH) {
                throw SubjectMoveException::tooLong($what, self::SUBJECT_LENGTH);
            }
        }

        return $this->withoutValues(function () use ($fromType, $fromId, $toType, $toId): int {
            $moved = 0;
            foreach ($this->instancesOfSubject($fromType, $fromId, erased: true) as $id) {
                // Einzeln, damit nie zwei Durchläufe zugleich gesperrt sind. Läuft gerade ein Schritt unter der
                // Sperre, wartet das; startet er einen Unter-Ablauf mit dem alten Bezug, findet ihn der nächste Durchgang.
                $moved += $this->db->transaction(fn (): int => $this->instances()
                    ->where('id', $id)
                    ->where('subject_type', $fromType)
                    ->where('subject_id', $fromId)
                    ->update(['subject_type' => $toType, 'subject_id' => $toId]), 3);
            }

            return $moved;
        });
    }

    public function logHistory(string $instanceId, HistoryKind $kind, ?string $step, array $detail = []): void
    {
        $log = function () use ($instanceId, $kind, $step, $detail): void {
            // Unter der Sperre: Ein gelöschter Durchlauf bekommt keinen Eintrag mehr, ein geleerter keinen Inhalt.
            if (!HeldInstances::on($this->db)->isConfirmed($instanceId)) {
                $row = $this->one($this->instances()->where('id', $instanceId)->lockForUpdate(), ['id', 'context->' . ContextKeys::ERASED . ' as erased']);
                if ($row === null) {
                    return;
                }
                if (isset($row['erased'])) {
                    $detail = self::keptDetail($detail);
                }
            }
            $this->table('wf_history')->insert([
                'instance_id' => $instanceId,
                'kind' => $kind->value,
                'step' => $step,
                'detail' => $this->content->json($detail, self::SEARCHABLE_DETAIL, self::purpose('detail', $instanceId)),
                'created_at' => $this->now(),
            ]);
        };
        // Das Lesen sperrt schon; nur SQLite braucht dafür zuerst ein Schreiben ({@see LocksInstances}).
        match (true) {
            $this->db->transactionLevel() > 0 => $log(),
            $this->db instanceof SQLiteConnection => $this->exclusively($instanceId, $log),
            default => $this->db->transaction($log, 3),
        };
    }

    public function findHistory(string $instanceId): array
    {
        $entries = [];
        foreach (Rows::all($this->table('wf_history')->where('instance_id', $instanceId)->orderBy('id')->get(['instance_id', 'kind', 'step', 'detail', 'created_at'])) as $row) {
            $kind = HistoryKind::tryFrom(Rows::str($row, 'kind'));
            if ($kind === null) {
                continue; // Verlaufsarten aus 2.x, die v3 nicht mehr schreibt (z. B. enter_step)
            }
            $entries[] = new HistoryEntry(
                $kind,
                Rows::nullableText($row, 'step'),
                $this->listedDetail($row),
                $this->time(Rows::str($row, 'created_at')),
            );
        }

        return $entries;
    }

    public function listInstances(InstanceFilter $filter): array
    {
        $query = $this->table('wf_instance as i')
            ->leftJoin($this->names->of('wf_definition as d'), static function (JoinClause $join): void {
                $join->on('d.id', '=', 'i.definition_id')->on('d.version', '=', 'i.definition_ver');
            })
            ->select(['i.*', 'd.name as definition_name'])
            ->when($filter->status !== null, static fn (Builder $q) => $q->where('i.status', $filter->status?->value))
            ->when($filter->definitionId !== null, static fn (Builder $q) => $q->where('i.definition_id', $filter->definitionId))
            ->when($filter->subjectType !== null, static fn (Builder $q) => $q->where('i.subject_type', $filter->subjectType))
            ->when($filter->subjectId !== null, static fn (Builder $q) => $q->where('i.subject_id', $filter->subjectId))
            ->orderByDesc('i.updated_at')
            ->orderByDesc('i.id')
            ->limit(max(1, min($filter->limit, 500)))
            ->offset(max(0, $filter->offset));

        return array_map($this->listed(...), Rows::all($query->get()));
    }

    public function countByStatus(?string $definitionId = null): array
    {
        // Eine Abfrage mit einer Zählung je Status (ohne FROM; MariaDB, MySQL und SQLite).
        $query = $this->db->query();
        foreach (InstanceStatus::cases() as $status) {
            $query->selectSub(Rows::count($this->instances()
                ->where('status', $status->value)
                ->when($definitionId !== null, static fn (Builder $q) => $q->where('definition_id', $definitionId))), $status->value);
        }
        $row = Rows::of($query->first());

        $counts = [];
        foreach (InstanceStatus::cases() as $status) {
            $counts[$status->value] = Rows::int($row, $status->value);
        }

        return $counts;
    }

    public function claimDue(\DateTimeImmutable $now, int $limit, int $leaseSeconds): array
    {
        $nowSql = $this->format($now);
        $stale = LocalTime::before($now->setTimezone($this->clock->now()->getTimezone()), $leaseSeconds);
        $limit = max(1, $limit);

        if ($this->claim === ClaimStrategy::CompareAndSet) {
            return $this->claimByCompareAndSet($nowSql, $stale, $limit);
        }

        return $this->transaction(function () use ($nowSql, $stale, $limit): array {
            // Gesperrte Zeilen anderer Läufe überspringen (ADR 4); bei Deadlock neu (s. o.).
            $instances = [];
            foreach ($this->dueCandidates($nowSql, $stale, $limit, skipLocked: true) as $row) {
                $instance = $this->claimed($row);
                $this->instances()->where('id', $instance->id)->update(['status' => InstanceStatus::Running->value, 'updated_at' => $nowSql]);
                $instances[] = $instance;
            }

            return $instances;
        }, self::CLAIM_ATTEMPTS);
    }

    // ---------------------------------------------------------------- Person entfernen (ADR 21)

    public function eraseActor(ActorErasure $erasure): ErasureReport
    {
        return $this->withoutValues(fn (): ErasureReport => $this->eraseFromInstances($erasure)->plus(
            new ErasureReport(history: $this->eraseFromHistory($erasure)),
        ));
    }

    /** Steht der Kommentar dieser Person als Grund im Durchlauf (ADR 29), muss er lesbar sein, um ihn zu leeren. */
    public function assertErasable(ActorErasure $erasure): void
    {
        if (!$erasure->clearComments) {
            return;
        }
        $this->withoutValues(function () use ($erasure): void {
            $portions = $this->portions('wf_instance', ['id', 'context'], static fn (Builder $q): Builder => $q->where('context->' . ContextKeys::REJECTED_BY, $erasure->actorId));
            foreach ($portions as $rows) {
                foreach ($rows as $row) {
                    $this->content->openJson($row, 'context', self::purpose('context', Rows::str($row, 'id')));
                }
            }
        });
    }

    /** Je Durchlauf eine eigene, kurze Transaktion unter der Sperre der Engine. */
    private function eraseFromInstances(ActorErasure $erasure): ErasureReport
    {
        $report = new ErasureReport();
        $portions = $this->portions('wf_instance', ['id'], static fn (Builder $q): Builder => $q->where(
            static fn (Builder $w): Builder => $w
                ->where('context->' . ContextKeys::STARTED_BY, $erasure->actorId)
                ->orWhereJsonContains('context->' . ContextKeys::SUBMITTED_BY, $erasure->actorId)
                ->orWhere('context->' . ContextKeys::REJECTED_BY, $erasure->actorId),
        ));
        foreach ($portions as $rows) {
            foreach ($rows as $row) {
                $id = Rows::str($row, 'id');
                $report = $report->plus($this->exclusively($id, fn (): ErasureReport => $this->eraseFromInstance($id, $erasure)));
            }
        }

        return $report;
    }

    private function eraseFromInstance(string $id, ActorErasure $erasure): ErasureReport
    {
        $row = $this->one($this->instances()->where('id', $id)->lockForUpdate());
        if ($row === null) {
            return new ErasureReport();
        }
        $instance = $this->claimed($row);
        $started = $instance->startedBy() === $erasure->actorId;
        $submitted = in_array($erasure->actorId, $instance->submitters(), true);
        $rejected = $instance->rejectedBy() === $erasure->actorId;
        if (!$started && !$submitted && !$rejected) {
            return new ErasureReport();
        }
        $instance->replaceActor($erasure->actorId, $erasure->replacement->id);
        if ($rejected && $erasure->clearComments) {
            $instance->clearRejectionComment(); // gezählt ist er an der Freigabe
        }
        // Ohne `updated_at`: Es gehört der Lease des Hintergrundlaufs und der Liste. Der Fehlertext geht
        // mit, damit auch er verschlüsselt ist, wenn der Durchlauf noch aus der Zeit davor stammt.
        // Lässt er sich nicht entschlüsseln, ändern sich nur die lesbaren Angaben.
        $this->instances()->where('id', $id)->update($instance->unread
            ? ['context' => Rows::encode($instance->context)]
            : ['context' => $this->sealedContext($instance), 'last_error' => $this->sealedError($instance)]);

        return new ErasureReport(started: (int) $started, submitted: (int) $submitted);
    }

    /** Der Verlauf nennt bei Entscheiden die ID (`actorId`). Einträge ändert sonst niemand. */
    private function eraseFromHistory(ActorErasure $erasure): int
    {
        $count = 0;
        $portions = $this->portions('wf_history', ['id', 'instance_id', 'detail'], static fn (Builder $q): Builder => $q->where('detail->actorId', $erasure->actorId));
        foreach ($portions as $rows) {
            $count += $this->db->transaction(function () use ($rows, $erasure): int {
                $changed = 0;
                foreach ($rows as $row) {
                    if ((Rows::json($row, 'detail')['actorId'] ?? null) !== $erasure->actorId) {
                        continue; // lesbar, auch wenn der Rest verschlüsselt ist
                    }
                    $changed += $this->table('wf_history')->where('id', $row['id'])->update([
                        'detail' => SealedContent::replaceReadable($row, 'detail', 'actorId', $erasure->replacement->id),
                    ]);
                }

                return $changed;
            }, 3);
        }

        return $count;
    }

    // ---------------------------------------------------------------- Hilfen

    /**
     * Ausweichweg ohne `SKIP LOCKED` (ADR 4, Nachtrag 4.0): Jede Zeile wird nur belegt,
     * wenn sie seit dem Lesen niemand geändert hat; sonst hat sie ein anderer Lauf.
     *
     * @return list<WorkflowInstance>
     */
    private function claimByCompareAndSet(string $nowSql, string $stale, int $limit): array
    {
        $instances = [];
        foreach ($this->dueCandidates($nowSql, $stale, $limit, skipLocked: false) as $row) {
            $claimed = $this->instances()
                ->where('id', Rows::str($row, 'id'))
                ->where('status', Rows::str($row, 'status'))
                ->where('updated_at', Rows::str($row, 'updated_at'))
                ->update(['status' => InstanceStatus::Running->value, 'updated_at' => $nowSql]);
            if ($claimed === 1) {
                $instances[] = $this->claimed($row);
            }
        }

        return $instances;
    }

    /**
     * Fällige Timer und Durchläufe mit abgelaufener Lease, in der Reihenfolge von 3.x
     * (`wake_at`, leere zuletzt, dann `updated_at`): zuerst die mit Weckzeit, dann die ohne.
     *
     * @return list<array<string, mixed>>
     */
    private function dueCandidates(string $nowSql, string $stale, int $limit, bool $skipLocked): array
    {
        $withWake = Rows::all($this->instances()
            ->where(static function (Builder $q) use ($nowSql, $stale): void {
                $q->where(static fn (Builder $w) => $w->where('status', InstanceStatus::WaitingTimer->value)->where('wake_at', '<=', $nowSql))
                    ->orWhere(static fn (Builder $w) => $w->where('status', InstanceStatus::Running->value)->where('updated_at', '<=', $stale)->whereNotNull('wake_at'));
            })
            ->orderBy('wake_at')
            ->orderBy('updated_at')
            ->limit($limit)
            ->when($skipLocked, static fn (Builder $q) => $q->lock(self::SKIP_LOCKED))
            ->get());
        if (count($withWake) >= $limit) {
            return $withWake;
        }

        $withoutWake = Rows::all($this->instances()
            ->where('status', InstanceStatus::Running->value)
            ->where('updated_at', '<=', $stale)
            ->whereNull('wake_at')
            ->orderBy('updated_at')
            ->limit($limit - count($withWake))
            ->when($skipLocked, static fn (Builder $q) => $q->lock(self::SKIP_LOCKED))
            ->get());

        return [...$withWake, ...$withoutWake];
    }

    private function definitions(): Builder
    {
        return $this->table('wf_definition');
    }

    private function instances(): Builder
    {
        return $this->table('wf_instance');
    }

    /** Für `whereExists`/`whereNotExists` auf `wf_definition as d`: eine höhere Version. */
    private function newerVersion(bool $ignoreDrafts = false): \Closure
    {
        $table = $this->names->of('wf_definition as n');

        return static function (Builder $q) use ($table, $ignoreDrafts): void {
            $q->from($table)->whereColumn('n.id', 'd.id')->whereColumn('n.version', '>', 'd.version')
                ->when($ignoreDrafts, static fn (Builder $n) => $n->where('n.status', '<>', DefinitionStatus::Draft->value));
        };
    }

    /** Durchläufe der Version `d.id`/`d.version`. */
    private function onVersion(): Builder
    {
        return $this->table('wf_instance as i')->whereColumn('i.definition_id', 'd.id')->whereColumn('i.definition_ver', 'd.version');
    }

    /** Anzahl laufender Durchläufe der Version `d.id`/`d.version` (Unterabfrage). */
    private function runningOn(): Builder
    {
        return Rows::count($this->onVersion()->whereIn('i.status', self::RUNNING));
    }

    /**
     * @return list<array{string, int, array<mixed>, DefinitionStatus}> id, Version, Schritte und Status je Version, ohne gelöschte
     */
    private function allDefinitionSteps(): array
    {
        $out = [];
        foreach (Rows::all($this->definitions()->orderBy('id')->orderBy('version')->get()) as $row) {
            if (self::isDeleted($row)) {
                continue;
            }
            $steps = Rows::json($row, 'definition')['steps'] ?? null;
            $out[] = [Rows::str($row, 'id'), Rows::int($row, 'version'), is_array($steps) ? $steps : [], self::status($row)];
        }

        return $out;
    }

    private function countInstances(string $id, int $version): int
    {
        return $this->instances()->where('definition_id', $id)->where('definition_ver', $version)->count();
    }

    /**
     * @param list<string> $columns
     *
     * @return array<string, mixed>|null
     */
    private function one(Builder $query, array $columns = ['*']): ?array
    {
        $row = $query->first($columns);

        return $row === null ? null : Rows::of($row);
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return Structure|null null, wenn die gespeicherte Definition nicht lesbar ist
     */
    private function structure(string $id, array $row): ?array
    {
        try {
            return DefinitionStructure::of($this->parse($id, $row));
        } catch (InvalidDefinitionException) {
            return null;
        }
    }

    /**
     * @param array<string, mixed> $row
     */
    private function parse(string $id, array $row): WorkflowDefinition
    {
        $data = json_decode(Rows::str($row, 'definition'), true);
        if (!is_array($data)) {
            throw InvalidDefinitionException::single("Die gespeicherte Definition von '{$id}' ist kein JSON-Objekt.");
        }
        $data['id'] ??= $id;

        return DefinitionParser::fromArray($data, Rows::int($row, 'version'));
    }

    /**
     * Ein belegter Durchlauf. Lässt er sich nicht ent- oder wieder verschlüsseln, geht er so an den Lauf, wie er
     * gespeichert ist, und trägt das Zeichen `unread`: Die Engine arbeitet nie damit, sondern lädt ihn vor
     * dem ersten Schritt neu. Scheitert das wieder, laufen die übrigen weiter. Speichern lässt er sich nicht.
     *
     * @param array<string, mixed> $row
     */
    private function claimed(array $row): WorkflowInstance
    {
        try {
            $instance = $this->hydrate($row);
            // Probe: Ohne Verschlüsseln liesse sich kein Ergebnis speichern, und die Aktion liefe jedes Mal neu.
            $this->sealedContext($instance);

            return $instance;
        } catch (ContentCipherException) {
            return $this->hydrate($row, sealed: true);
        }
    }

    private function sealedContext(WorkflowInstance $instance): string
    {
        // Lässt er sich speichern, ist er nicht mehr blockiert (ADR 25).
        $context = array_diff_key($instance->context, [ContextKeys::BLOCKED => true]);

        return $this->content->json($context, self::SEARCHABLE_CONTEXT, self::purpose('context', $instance->id));
    }

    private function sealedError(WorkflowInstance $instance): ?string
    {
        return $this->content->text($instance->lastError, self::purpose('last_error', $instance->id), self::SEALED_ERROR_BYTES);
    }

    /**
     * @param array<string, mixed> $row Zeile aus `wf_instance` samt `definition_name`
     */
    private function listed(array $row): InstanceSummary
    {
        $status = $this->instanceStatus($row);
        $readable = Rows::json($row, 'context');
        $blocked = $status->isFinished() ? null : $readable[ContextKeys::BLOCKED] ?? null;

        return new InstanceSummary(
            id: Rows::str($row, 'id'),
            definitionId: Rows::str($row, 'definition_id'),
            definitionVersion: Rows::int($row, 'definition_ver'),
            // Ohne Definitionszeile (gelöscht oder 2.x) steht die id da.
            definitionName: Rows::nullableText($row, 'definition_name') ?? Rows::str($row, 'definition_id'),
            currentStep: Rows::str($row, 'current_step'),
            status: $status,
            subjectType: Rows::nullableText($row, 'subject_type'),
            subjectId: Rows::nullableText($row, 'subject_id'),
            wakeAt: is_string($row['wake_at'] ?? null) ? LocalTime::upcoming($row['wake_at'], $this->clock->now()) : null,
            lastError: $this->listedError($row),
            createdAt: $this->time(Rows::str($row, 'created_at')),
            updatedAt: $this->time(Rows::str($row, 'updated_at')),
            resumable: $status === InstanceStatus::Failed && !isset($readable[ContextKeys::ERASED]),
            blockedSince: is_string($blocked) ? $this->time($blocked) : null,
        );
    }

    /**
     * Die Übersicht zeigt auch einen Durchlauf, der sich nicht entschlüsseln lässt.
     *
     * @param array<string, mixed> $row
     */
    private function listedError(array $row): ?string
    {
        try {
            return $this->content->openText($row, 'last_error', self::purpose('last_error', Rows::str($row, 'id')));
        } catch (ContentCipherException $e) {
            return $e->getMessage();
        }
    }

    /**
     * Ein unlesbarer Eintrag sperrt den übrigen Verlauf nicht; Art, Schritt und Zeit sind lesbar.
     *
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     */
    private function listedDetail(array $row): array
    {
        try {
            return $this->content->openJson($row, 'detail', self::purpose('detail', Rows::str($row, 'instance_id')));
        } catch (ContentCipherException $e) {
            return ['unreadable' => $e->getMessage()];
        }
    }

    private static function purpose(string $field, string $instanceId): ContentPurpose
    {
        return new ContentPurpose($field === 'detail' ? 'history' : 'instance', $field, $instanceId);
    }

    /**
     * @param array<string, mixed> $row
     * @param bool                 $sealed Inhalte nicht entschlüsseln
     */
    private function hydrate(array $row, bool $sealed = false): WorkflowInstance
    {
        $instance = new WorkflowInstance(
            id: Rows::str($row, 'id'),
            definitionId: Rows::str($row, 'definition_id'),
            definitionVersion: Rows::int($row, 'definition_ver'),
            currentStep: Rows::str($row, 'current_step'),
            status: $this->instanceStatus($row),
            context: $sealed ? Rows::stringKeys(Rows::json($row, 'context')) : $this->content->openJson($row, 'context', self::purpose('context', Rows::str($row, 'id'))),
            wakeAt: is_string($row['wake_at'] ?? null) ? LocalTime::upcoming($row['wake_at'], $this->clock->now()) : null,
            subjectType: Rows::nullableText($row, 'subject_type'),
            subjectId: Rows::nullableText($row, 'subject_id'),
            lastError: $sealed ? null : $this->content->openText($row, 'last_error', self::purpose('last_error', Rows::str($row, 'id'))),
            attempts: Rows::int($row, 'attempts'),
            unread: $sealed,
        );

        return $instance->markStored();
    }

    /**
     * @param array<string, mixed> $row
     */
    private function instanceStatus(array $row): InstanceStatus
    {
        $raw = Rows::str($row, 'status');

        return InstanceStatus::tryFrom($raw)
            ?? throw new WorkflowException("Durchlauf '" . Rows::str($row, 'id') . "' hat den unbekannten Status '{$raw}'.");
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function status(array $row): DefinitionStatus
    {
        return DefinitionStatus::tryFrom(Rows::str($row, 'status')) ?? DefinitionStatus::Inactive;
    }

    private function now(): string
    {
        return $this->clock->now()->format(self::FORMAT);
    }

    private function format(\DateTimeImmutable $at): string
    {
        return $at->setTimezone($this->clock->now()->getTimezone())->format(self::FORMAT);
    }

    private function time(string $value): \DateTimeImmutable
    {
        return new \DateTimeImmutable($value, $this->clock->now()->getTimezone());
    }

    /**
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    private function transaction(\Closure $work, int $attempts = 1): mixed
    {
        return $this->db->transaction($work, $attempts);
    }

    /** @param string $table Name mit Standardpräfix ({@see TableNames}) */
    private function table(string $table): Builder
    {
        return $this->db->table($this->names->of($table));
    }
}
