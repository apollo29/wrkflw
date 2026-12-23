<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use Illuminate\Database\Schema\Blueprint;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\TestWith;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionUsage;
use WorkflowEngine\Definition\DraftDiscardBlock;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Schema\Tables;
use WorkflowEngine\Persistence\SchemaMigrator;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\SodiumContentCipher;

final class DatabaseWorkflowRepositoryTest extends IntegrationTestCase
{
    private FrozenClock $clock;

    private DatabaseWorkflowRepository $repo;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clock = new FrozenClock('2026-10-31 09:00:00');
        $this->repo = new DatabaseWorkflowRepository($this->connection(), $this->clock);
    }

    private static function def(string $finalStep = 'ende', string $name = 'Antrag prüfen'): WorkflowDefinition
    {
        return DefinitionParser::fromArray([
            'id' => 'antrag',
            'name' => $name,
            'inputs' => [['name' => 'antrag_id', 'label' => 'Antrag']],
            'startStep' => 'start',
            'steps' => [
                'start' => ['type' => 'interactive', 'transitions' => [['to' => $finalStep, 'event' => 'submit']]],
                $finalStep => ['action' => 'check_data', 'config' => ['entity' => 'antrag']],
            ],
        ]);
    }

    private function instance(int $version, InstanceStatus $status, string $id = ''): WorkflowInstance
    {
        $instance = new WorkflowInstance(
            $id !== '' ? $id : sprintf('00000000-0000-4000-8000-%012d', random_int(1, 999_999_999)),
            'antrag',
            $version,
            'start',
            $status,
            ['antrag_id' => 'A-1', 'name' => 'Müller'],
            subjectType: 'antrag',
            subjectId: 'A-1',
        );
        $this->repo->saveInstance($instance);

        return $instance;
    }

    public function testActiveSavesCreateVersionsAndOnlyTheNewestActiveStarts(): void
    {
        $v1 = $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->clock->advance('+1 hour');
        $v2 = $this->repo->save(self::def('fertig'), DefinitionStatus::Active);

        self::assertSame([1, true], [$v1->version, $v1->newVersion]);
        self::assertSame([2, true], [$v2->version, $v2->newVersion]);
        self::assertSame(2, $this->repo->findDefinition('antrag')->version);
        self::assertTrue($this->repo->findDefinition('antrag', 1)->hasStep('ende'));
        self::assertTrue($this->repo->findDefinition('antrag')->hasStep('fertig'));
    }

    private function revision(): string
    {
        $latest = $this->repo->versions('antrag')[0];

        return DefinitionRevision::of($latest->version, $latest->status, (string) $this->repo->findJson('antrag'));
    }

    public function testSaveIfComparesTheStoredState(): void
    {
        self::assertNull($this->repo->saveIf(self::def(), DefinitionStatus::Draft, 'x'), 'gibt es noch nicht');
        $first = $this->repo->saveIf(self::def(), DefinitionStatus::Draft, null);
        self::assertSame(1, $first?->version);
        self::assertNull($this->repo->saveIf(self::def('fertig'), DefinitionStatus::Draft, null), 'gibt es schon');

        // Was die API aus der Eingabe berechnet, stimmt mit dem Gespeicherten überein.
        $revision = $this->revision();
        self::assertSame($revision, DefinitionRevision::of(1, DefinitionStatus::Draft, DefinitionRevision::json(self::def())));

        self::assertSame(1, $this->repo->saveIf(self::def('fertig'), DefinitionStatus::Draft, $revision)?->version);
        self::assertNull($this->repo->saveIf(self::def('drei'), DefinitionStatus::Active, $revision));
        self::assertStringContainsString('fertig', (string) $this->repo->findJson('antrag'));
        self::assertSame(2, $this->repo->saveIf(self::def('drei'), DefinitionStatus::Active, $this->revision())?->version);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function races(): iterable
    {
        yield 'neu anlegen' => ['create'];
        yield 'denselben Stand ändern' => ['replace'];
        yield 'denselben Entwurf verwerfen oder veröffentlichen' => ['discard'];
    }

    /** Fünf Prozesse zugleich: je Ablauf gewinnt genau einer. */
    #[DataProvider('races')]
    public function testOnlyOneOfSeveralWritersWins(string $command): void
    {
        $ids = array_map(static fn (int $i): string => "w{$i}", range(1, 25));
        foreach ($command === 'create' ? [] : $ids as $id) {
            $old = DefinitionParser::fromArray(['id' => $id, 'name' => 'Alt', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'interactive']]]);
            $this->repo->save($old, DefinitionStatus::Active);
            if ($command === 'discard') {
                $this->repo->save($old, DefinitionStatus::Draft);
            }
        }
        $start = (string) (microtime(true) + 0.5);
        $workers = [];
        for ($n = 0; $n < 5; ++$n) {
            $process = proc_open(
                [PHP_BINARY, dirname(__DIR__, 2) . '/Support/definition-worker.php', $command, "P{$n}", $start, implode(',', $ids)],
                [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
                $pipes,
            );
            self::assertIsResource($process);
            $workers["P{$n}"] = [$process, $pipes[1], $pipes[2]];
        }
        $winners = [];
        foreach ($workers as $name => [$process, $stdout, $stderr]) {
            $output = (string) stream_get_contents($stdout);
            $errors = (string) stream_get_contents($stderr);
            self::assertSame(0, proc_close($process), $output . $errors);
            foreach (array_filter(explode(',', trim($output))) as $id) {
                $winners[$id][] = $name;
            }
        }
        foreach ($ids as $id) {
            self::assertCount(1, $winners[$id] ?? [], $id);
            $versions = $this->repo->versions($id);
            if ($command === 'discard') {
                $discarded = (int) substr($winners[$id][0], 1) % 2 === 0;
                self::assertSame($discarded ? ['Alt'] : [$winners[$id][0], 'Alt', 'Alt'], array_column($versions, 'name'));
                continue;
            }
            self::assertCount($command === 'create' ? 1 : 2, $versions);
            self::assertSame($winners[$id][0], $versions[0]->name);
        }
    }

    /** #108: Der Entwurf steht daneben, auch wenn die aktive Version noch keinen Durchlauf hat. */
    public function testADraftNeverReplacesTheActiveVersion(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->clock->advance('+1 hour');

        $draft = $this->repo->save(self::def('fertig', 'Neu'), DefinitionStatus::Draft);

        self::assertSame([2, true, DefinitionStatus::Draft], [$draft->version, $draft->newVersion, $draft->status]);
        self::assertStringContainsString('fertig', (string) $this->repo->findJson('antrag'), 'Der Editor öffnet den Entwurf.');
        self::assertSame(1, $this->repo->findDefinition('antrag')->version, 'Starts nehmen die aktive Version.');
        self::assertTrue($this->repo->findDefinition('antrag')->hasStep('ende'));

        $row = $this->repo->listDefinitions()[0];
        self::assertSame([2, DefinitionStatus::Draft, 1], [$row->version, $row->status, $row->activeVersion]);
        self::assertSame(['antrag_id'], array_column($row->activeInputs ?? [], 'name'), 'Startangaben der aktiven Version');
    }

    public function testADraftOverwritesOnlyADraft(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);
        $this->clock->advance('+1 hour');

        $draft = $this->repo->save(self::def('drei', 'Neu'), DefinitionStatus::Draft);

        self::assertSame([2, false], [$draft->version, $draft->newVersion]);
        $versions = $this->repo->versions('antrag');
        self::assertSame(['Neu', 'Antrag prüfen'], array_column($versions, 'name'));
        self::assertEquals($this->clock->now(), $versions[0]->updatedAt);
    }

    public function testPublishingADraftMakesItTheActiveVersion(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);

        self::assertSame(3, $this->repo->save(self::def('fertig'), DefinitionStatus::Active)->version);

        self::assertSame(3, $this->repo->findDefinition('antrag')->version);
        $row = $this->repo->listDefinitions()[0];
        self::assertSame([3, 3, $row->structure['inputs'] ?? null], [$row->version, $row->activeVersion, $row->activeInputs]);
        self::assertNull($this->repo->deleteVersion('antrag', 1), 'Die frühere aktive Version ist frei.');
    }

    /** Weder «Inaktiv» selbst noch ein späterer Entwurf darf eine ältere aktive Version wecken. */
    public function testInactiveSwitchesTheWorkflowOffForGood(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->instance(1, InstanceStatus::Completed);
        $off = $this->repo->save(self::def('fertig'), DefinitionStatus::Inactive);
        self::assertSame([2, true], [$off->version, $off->newVersion]);
        self::assertTrue($this->repo->findDefinition('antrag', 1)->hasStep('ende'), 'Version 1 bleibt unverändert.');
        $this->assertSwitchedOff();

        self::assertSame(3, $this->repo->save(self::def('drei'), DefinitionStatus::Draft)->version, '… überschreibt das Ausschalten nicht');
        $this->assertSwitchedOff();
        self::assertSame(VersionDeleteBlock::Current, $this->repo->deleteVersion('antrag', 2));
        $this->assertSwitchedOff();

        $this->repo->save(self::def('drei'), DefinitionStatus::Active);
        self::assertSame(4, $this->repo->findDefinition('antrag')->version);
    }

    public function testADraftCanBeSwitchedOffTogetherWithTheActiveVersion(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);

        self::assertSame(2, $this->repo->save(self::def('fertig'), DefinitionStatus::Inactive)->version);
        $this->assertSwitchedOff();
    }

    /** Code 4.1, Migration noch nicht gelaufen: Was ein Entwurf unter 4.0 ausgeschaltet hat, bleibt aus. */
    public function testADraftSavedBefore41KeepsTheWorkflowOff(): void
    {
        $this->saveLike40(1, DefinitionStatus::Active);
        $this->saveLike40(2, DefinitionStatus::Draft);
        $this->assertSwitchedOff();

        // Auch wenn jemand daran weiterarbeitet, ob der Entwurf überschrieben wird oder nicht.
        self::assertSame(2, $this->repo->save(self::def('drei'), DefinitionStatus::Draft)->version);
        $this->assertSwitchedOff();
        $this->instance(2, InstanceStatus::Completed);
        self::assertSame(3, $this->repo->save(self::def('vier'), DefinitionStatus::Draft)->version);
        $this->assertSwitchedOff();

        // Die Migration ändert daran nichts, sie macht es nur sichtbar.
        $this->connection()->table('wf_schema_version')->where('name', '4.1.0-001-draft-off')->delete();
        $logger = new ArrayLogger();
        (new SchemaMigrator($this->connection(), logger: $logger))->migrate();
        self::assertSame([['definitionId' => 'antrag', 'version' => 2]], array_column($logger->records, 'context'));
        $this->assertSwitchedOff();

        self::assertSame(4, $this->repo->save(self::def('vier'), DefinitionStatus::Active)->version);
        self::assertSame(4, $this->repo->findDefinition('antrag')->version);
        $this->repo->save(self::def('fünf'), DefinitionStatus::Draft);
        self::assertSame(4, $this->repo->findDefinition('antrag')->version);
        self::assertSame(4, $this->repo->listDefinitions()[0]->activeVersion);
    }

    /** Migration gelaufen, zurück auf 4.0.1, dort ein Entwurf gespeichert, wieder 4.1. */
    public function testADraftSavedDuringADowngradeKeepsTheWorkflowOff(): void
    {
        self::assertSame([], (new SchemaMigrator($this->connection()))->pending());
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->saveLike40(2, DefinitionStatus::Draft);

        self::assertSame([], (new SchemaMigrator($this->connection()))->migrate());
        $this->assertSwitchedOff();

        $this->repo->save(self::def(), DefinitionStatus::Active);
        self::assertSame(3, $this->repo->findDefinition('antrag')->version);
    }

    /** Von der Host-App selbst eingefügt, ohne `active`: Die neueste Version startet wie bis 4.0. */
    public function testTheNewestActiveVersionStartsWithoutTheFlag(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->connection()->table('wf_definition')->update(['active' => 0]);

        self::assertSame(1, $this->repo->findDefinition('antrag')->version);
        self::assertSame(1, $this->repo->listDefinitions()[0]->activeVersion);

        // Ein Entwurf daneben lässt sie in Betrieb und gilt nicht als einer von 4.0.
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);
        self::assertSame(1, $this->repo->findDefinition('antrag')->version);
        self::assertSame(1, $this->repo->listDefinitions()[0]->activeVersion);
        self::assertSame([1], $this->connection()->table('wf_definition')->where('active', 1)->pluck('version')->all());
    }

    /** Eine neue Version, wie 4.0 sie speicherte: `active` trägt immer die neueste. */
    private function saveLike40(int $version, DefinitionStatus $status): void
    {
        $this->connection()->table('wf_definition')->where('id', 'antrag')->update(['active' => 0]);
        $this->connection()->table('wf_definition')->insert([
            'id' => 'antrag', 'version' => $version, 'name' => 'Antrag prüfen', 'definition' => DefinitionRevision::json(self::def()),
            'active' => 1, 'status' => $status->value, 'created_at' => '2026-01-01 00:00:00', 'updated_at' => '2026-01-01 00:00:00',
        ]);
    }

    public function testADiscardedDraftLeavesTheVersionBelowInUse(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $before = $this->repo->versions('antrag');
        $this->repo->save(self::def('fertig', 'Neu'), DefinitionStatus::Draft);

        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));

        self::assertEquals($before, $this->repo->versions('antrag'), 'als hätte es den Entwurf nie gegeben');
        self::assertSame(1, $this->repo->findDefinition('antrag')->version);
        self::assertSame([1, 1], [$this->repo->listDefinitions()[0]->version, $this->repo->listDefinitions()[0]->activeVersion]);
    }

    /** Die Nummer wird neu vergeben: Nichts aus der Zeit davor darf darauf zeigen. */
    #[TestWith([null])]
    #[TestWith([new SodiumContentCipher()])]
    public function testNothingRefersToTheNumberOfADiscardedDraft(?ContentCipherInterface $cipher): void
    {
        $this->repo = new DatabaseWorkflowRepository($this->connection(), $this->clock, cipher: $cipher);
        $engine = new WorkflowEngine($this->repo, new ActionRegistry(), new SymfonyExpressionEvaluator($this->clock), $this->clock);
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $runs = [$engine->start('antrag', ['name' => 'Muster'])];
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);
        $runs[] = $engine->start('antrag', ['name' => 'Muster']);
        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $runs[] = $engine->start('antrag', ['name' => 'Muster']);
        self::assertSame(0, $this->connection()->table('wf_instance')->where('definition_ver', '<>', 1)->count());

        $raw = $this->connection()->table('wf_instance')->pluck('context')->implode(' ');
        self::assertSame($cipher === null, str_contains($raw, 'Muster'));

        self::assertSame(2, $this->repo->save(self::def('neu'), DefinitionStatus::Active)->version);
        foreach ($runs as $run) {
            // Verlauf und Herkunft geschriebener Daten nennen die Version des Durchlaufs.
            $saved = $this->repo->findInstance($run->id);
            self::assertSame([1, 'Muster'], [$saved?->definitionVersion, $saved?->context['name'] ?? null]);
            self::assertSame('ende', $engine->handleEvent($run->id, 'submit', [])->currentStep);
        }
        self::assertSame(2, $engine->start('antrag', ['name' => 'Muster'])->definitionVersion);
    }

    public function testOnlyAnUnusedDraftAboveAnotherVersionIsDiscarded(): void
    {
        self::assertSame(DraftDiscardBlock::NotFound, $this->repo->discardDraft('antrag', 'x'));
        $this->repo->save(self::def(), DefinitionStatus::Draft);
        self::assertSame(DraftDiscardBlock::OnlyVersion, $this->repo->discardDraft('antrag', $this->revision()));
        $this->repo->save(self::def(), DefinitionStatus::Active);
        self::assertSame(DraftDiscardBlock::NotDraft, $this->repo->discardDraft('antrag', $this->revision()));

        $this->repo->save(self::def(), DefinitionStatus::Draft);
        $read = $this->revision();
        $this->repo->save(self::def('fertig'), DefinitionStatus::Draft);
        self::assertSame(DraftDiscardBlock::Stale, $this->repo->discardDraft('antrag', $read));

        $this->instance(3, InstanceStatus::Completed);
        self::assertSame(DraftDiscardBlock::Referenced, $this->repo->discardDraft('antrag', $this->revision()));
        self::assertCount(3, $this->repo->versions('antrag'));
    }

    /** Vor der Migration oder nach einem Zwischenhalt auf 4.0.1: Was ausgeschaltet war, bleibt aus. */
    public function testDiscardingADraftSavedBefore41DoesNotStartTheWorkflowAgain(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->saveLike40(2, DefinitionStatus::Draft);
        $this->instance(2, InstanceStatus::Completed, '00000000-0000-4000-8000-000000000001');
        $this->repo->save(self::def('drei'), DefinitionStatus::Draft);
        $this->connection()->table('wf_instance')->delete();

        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $this->assertSwitchedOff();
        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $this->assertSwitchedOff();
        self::assertSame([DefinitionStatus::Inactive], array_column($this->repo->versions('antrag'), 'status'));

        $this->repo->save(self::def(), DefinitionStatus::Draft);
        $this->assertSwitchedOff();
        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $this->assertSwitchedOff();
        $this->repo->save(self::def(), DefinitionStatus::Active);
        self::assertSame(2, $this->repo->findDefinition('antrag')->version);
    }

    /** 4.0 kann zwei Entwürfe übereinander haben; `active` trägt nur der obere. */
    public function testDiscardingTheUpperOfTwoOldDraftsKeepsTheWorkflowOff(): void
    {
        $this->saveLike40(1, DefinitionStatus::Active);
        $this->saveLike40(2, DefinitionStatus::Draft);
        $this->saveLike40(3, DefinitionStatus::Draft);

        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $this->assertSwitchedOff();
        self::assertSame([2], $this->connection()->table('wf_definition')->where('active', 1)->pluck('version')->all());
        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        $this->assertSwitchedOff();
    }

    public function testOnlyDraftsCannotBeStarted(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Draft);
        $this->assertSwitchedOff();
    }

    private function assertSwitchedOff(): void
    {
        self::assertNull($this->repo->listDefinitions()[0]->activeVersion);
        self::assertNull($this->repo->listDefinitions()[0]->activeInputs);
        try {
            $this->repo->findDefinition('antrag');
            self::fail('nicht startbar');
        } catch (NotFoundException $e) {
            self::assertStringContainsString('nicht aktiv', $e->getMessage());
        }
    }

    public function testTheVersionInUseCannotBeDeleted(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def(), DefinitionStatus::Draft);

        self::assertSame(
            [VersionDeleteBlock::Latest, VersionDeleteBlock::Current, null],
            array_map(static fn ($v): ?VersionDeleteBlock => $v->deleteBlockedBy, $this->repo->versions('antrag')),
        );
        self::assertSame(VersionDeleteBlock::Current, $this->repo->deleteVersion('antrag', 2));
        self::assertNull($this->repo->deleteVersion('antrag', 1));
        self::assertSame(2, $this->repo->findDefinition('antrag')->version);
    }

    public function testListShowsOneRowPerWorkflowWithCountsAndStructure(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->instance(1, InstanceStatus::Completed);
        $this->repo->save(self::def('fertig'), DefinitionStatus::Active);
        $this->instance(2, InstanceStatus::WaitingEvent);
        $this->instance(2, InstanceStatus::Cancelled);
        $this->instance(2, InstanceStatus::WaitingTimer);

        $list = $this->repo->listDefinitions();

        self::assertCount(1, $list);
        $row = $list[0];
        self::assertSame(['antrag', 'Antrag prüfen', 2, DefinitionStatus::Active], [$row->id, $row->name, $row->version, $row->status]);
        self::assertSame([2, 4, 1], [$row->runningInstances, $row->totalInstances, $row->olderVersions]);
        self::assertSame([], $row->olderRunning, 'v1 hat nur einen abgeschlossenen Durchlauf');

        $this->instance(1, InstanceStatus::Running);
        self::assertSame([['version' => 1, 'running' => 1]], $this->repo->listDefinitions()[0]->olderRunning);
        self::assertNotNull($row->structure);
        self::assertSame('start', $row->structure['startStep']);
        self::assertSame(['interactive', 'check'], array_column($row->structure['steps'], 'kind'));
    }

    public function testVersionsCanOnlyBeDeletedWithoutRunsAndNeverTheNewest(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $this->instance(1, InstanceStatus::Completed);

        $versions = $this->repo->versions('antrag');
        self::assertSame(
            [VersionDeleteBlock::Latest, null, VersionDeleteBlock::Referenced],
            array_map(static fn ($v): ?VersionDeleteBlock => $v->deleteBlockedBy, $versions),
        );

        self::assertSame(VersionDeleteBlock::Latest, $this->repo->deleteVersion('antrag', 3));
        self::assertSame(VersionDeleteBlock::Referenced, $this->repo->deleteVersion('antrag', 1));
        self::assertSame(VersionDeleteBlock::NotFound, $this->repo->deleteVersion('antrag', 9));
        self::assertNull($this->repo->deleteVersion('antrag', 2));
        self::assertSame([3, 1], array_map(static fn ($v): int => $v->version, $this->repo->versions('antrag')));
    }

    public function testInstancesRoundTripIncludingCancelledAndTime(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $instance = $this->instance(1, InstanceStatus::WaitingTimer);
        $instance->wakeAt = $this->clock->now()->modify('+1 day');
        $instance->attempts = 2;
        $instance->lastError = 'Zeitüberschreitung';
        $this->repo->saveInstance($instance);

        self::assertEquals($instance, $this->repo->findInstance($instance->id));

        $instance->status = InstanceStatus::Cancelled;
        $instance->wakeAt = null;
        $this->repo->saveInstance($instance);
        self::assertSame(InstanceStatus::Cancelled, $this->repo->findInstance($instance->id)?->status);
        self::assertNull($this->repo->findInstance('nope'));
    }

    public function testHistoryIsOrderedAndTimedByTheClock(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $instance = $this->instance(1, InstanceStatus::Running);

        $this->repo->logHistory($instance->id, HistoryKind::Start, 'start', ['contextKeys' => ['antrag_id']]);
        $this->clock->advance('+5 minutes');
        $this->repo->logHistory($instance->id, HistoryKind::Event, 'start', ['event' => 'submit', 'payloadKeys' => []]);

        $history = $this->repo->findHistory($instance->id);
        self::assertSame([HistoryKind::Start, HistoryKind::Event], array_map(static fn ($e): HistoryKind => $e->kind, $history));
        self::assertSame(['contextKeys' => ['antrag_id']], $history[0]->detail);
        self::assertEquals($this->clock->now(), $history[1]->at);
    }

    public function testADeletedWorkflowIsGoneButItsRunsStayReadable(): void
    {
        foreach (['eins', 'zwei', 'drei'] as $step) {
            $this->repo->save(self::def($step), DefinitionStatus::Active);
            if ($step === 'eins') {
                $old = $this->instance(1, InstanceStatus::Completed);
            }
            if ($step === 'zwei') {
                $this->instance(2, InstanceStatus::Completed, '00000000-0000-4000-8000-000000000009');
                $this->connection()->table('wf_instance')->where('definition_ver', 2)->update(['definition_ver' => 1]);
            }
        }
        $this->repo->save(self::def('vier'), DefinitionStatus::Inactive);
        $last = $this->repo->versions('antrag')[0]->version;

        self::assertNull($this->repo->deleteDefinition('antrag', $this->revision()));

        self::assertSame([1, $last], $this->connection()->table('wf_definition')->orderBy('version')->pluck('version')->all(), 'die Version mit Durchläufen und der Merker');
        self::assertSame([[], []], [$this->repo->listDefinitions(), $this->repo->versions('antrag')]);
        self::assertNull($this->repo->findJson('antrag'));
        self::assertTrue($this->repo->findDefinition('antrag', 1)->hasStep('eins'));
        self::assertNotNull($this->repo->findInstance($old->id));
        self::assertSame('Antrag prüfen', $this->repo->listInstances(new InstanceFilter())[0]->definitionName);
        self::assertSame(VersionDeleteBlock::NotFound, $this->repo->deleteVersion('antrag', 1));
        self::assertSame(DefinitionDeleteBlock::NotFound, $this->repo->deleteDefinition('antrag', 'x'));
        self::assertSame(DraftDiscardBlock::NotFound, $this->repo->discardDraft('antrag', 'x'));
        // 4.0 kennt die Spalte nicht: Auch dort startet nichts.
        self::assertSame(0, $this->connection()->table('wf_definition')->where('active', 1)->orWhere('status', 'active')->count());
        try {
            $this->repo->findDefinition('antrag');
            self::fail('gelöscht');
        } catch (NotFoundException $e) {
            self::assertStringContainsString('nicht gefunden', $e->getMessage());
        }
    }

    #[TestWith([true])]
    #[TestWith([false])]
    public function testANewWorkflowWithTheSameIdStartsAfresh(bool $guarded): void
    {
        $this->repo->save(self::def('alt'), DefinitionStatus::Active);
        $this->instance(1, InstanceStatus::Completed);
        $this->repo->save(self::def('aus'), DefinitionStatus::Inactive);
        $read = $this->revision();
        self::assertNull($this->repo->deleteDefinition('antrag', $read));
        self::assertNull($this->repo->saveIf(self::def('neu'), DefinitionStatus::Active, $read), 'wer noch den alten Stand offen hat');

        $saved = $guarded ? $this->repo->saveIf(self::def('neu'), DefinitionStatus::Draft, null) : $this->repo->save(self::def('neu'), DefinitionStatus::Draft);
        self::assertSame([3, true], [$saved?->version, $saved?->newVersion]);
        self::assertNull($this->repo->saveIf(self::def('neu'), DefinitionStatus::Active, null), 'gibt es wieder');
        $this->assertSwitchedOff();
        self::assertSame(DraftDiscardBlock::OnlyVersion, $this->repo->discardDraft('antrag', $this->revision()));

        $this->repo->save(self::def('neu'), DefinitionStatus::Active);
        self::assertSame([4, 3], array_column($this->repo->versions('antrag'), 'version'));
        $row = $this->repo->listDefinitions()[0];
        self::assertSame([4, 0, 1, 0], [$row->version, $row->totalInstances, $row->olderVersions, $row->runningInstances]);
        self::assertSame(VersionDeleteBlock::NotFound, $this->repo->deleteVersion('antrag', 1));
        self::assertTrue($this->repo->findDefinition('antrag', 1)->hasStep('alt'), 'der alte Durchlauf zeigt auf den alten Inhalt');

        // Auch nach einem zweiten Löschen gehört alles davor nicht zum nächsten.
        $this->repo->save(self::def('neu'), DefinitionStatus::Inactive);
        self::assertNull($this->repo->deleteDefinition('antrag', $this->revision()));
        self::assertGreaterThan(4, $this->repo->save(self::def('dritter'), DefinitionStatus::Active)->version);
        self::assertCount(1, $this->repo->versions('antrag'));
    }

    public function testOnlyDraftsDisappearCompletely(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Draft);
        self::assertNull($this->repo->deleteDefinition('antrag', $this->revision()));
        self::assertSame(0, $this->connection()->table('wf_definition')->count());
        self::assertSame(1, $this->repo->save(self::def(), DefinitionStatus::Draft)->version);
    }

    public function testDeletingIsRefusedWhileTheWorkflowIsNeeded(): void
    {
        self::assertSame(DefinitionDeleteBlock::NotFound, $this->repo->deleteDefinition('antrag', 'x'));
        $this->repo->save(self::def(), DefinitionStatus::Active);
        self::assertSame(DefinitionDeleteBlock::Stale, $this->repo->deleteDefinition('antrag', 'x'));
        self::assertSame(DefinitionDeleteBlock::Active, $this->repo->deleteDefinition('antrag', $this->revision()));
        $this->repo->save(self::def('zwei'), DefinitionStatus::Draft);
        self::assertSame(DefinitionDeleteBlock::Active, $this->repo->deleteDefinition('antrag', $this->revision()), 'die Version unter dem Entwurf startet noch');

        $this->repo->save(self::def(), DefinitionStatus::Inactive);
        foreach ([InstanceStatus::Running, InstanceStatus::WaitingEvent, InstanceStatus::WaitingTimer, InstanceStatus::Failed] as $status) {
            $this->connection()->table('wf_instance')->delete();
            $this->instance(1, $status);
            self::assertSame(DefinitionDeleteBlock::OpenInstances, $this->repo->deleteDefinition('antrag', $this->revision()), $status->value);
        }
        $this->connection()->table('wf_instance')->delete();

        $parent = static fn (string $target): WorkflowDefinition => DefinitionParser::fromArray(['id' => 'eltern', 'startStep' => 'kind', 'steps' => ['kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => $target]]]]);
        $this->repo->save($parent('antrag'), DefinitionStatus::Active);
        self::assertSame(DefinitionDeleteBlock::Used, $this->repo->deleteDefinition('antrag', $this->revision()));
        $this->repo->save($parent('anderer'), DefinitionStatus::Draft);
        self::assertEquals([new DefinitionUsage('eltern', 1, 'kind')], $this->repo->definitionUsage('antrag'), 'die startende Version neben einem Entwurf');
        self::assertCount(1, $this->repo->definitionUsage('anderer'));
        $this->connection()->table('wf_instance')->insert(['id' => '00000000-0000-4000-8000-000000000007', 'definition_id' => 'eltern', 'definition_ver' => 1, 'current_step' => 'kind', 'status' => 'completed', 'context' => '{}']);
        $this->repo->save($parent('anderer'), DefinitionStatus::Active);
        self::assertSame([], $this->repo->definitionUsage('antrag'));
        $this->connection()->table('wf_instance')->update(['status' => 'failed']);
        self::assertSame(DefinitionDeleteBlock::Used, $this->repo->deleteDefinition('antrag', $this->revision()), 'ein offener Durchlauf auf der alten Version');
        $this->connection()->table('wf_instance')->update(['status' => 'completed']);

        self::assertNull($this->repo->deleteDefinition('antrag', $this->revision()));
        self::assertSame(['eltern'], array_column($this->repo->listDefinitions(), 'id'));
    }

    /** Neuer Code auf einer Datenbank ohne die Migration, etwa mitten im Deployment. */
    public function testEverythingElseWorksWithoutTheNewColumn(): void
    {
        $this->connection()->getSchemaBuilder()->table('wf_definition', static fn (Blueprint $t) => $t->dropColumn('deleted_at'));
        $this->repo->save(self::def(), DefinitionStatus::Active);
        self::assertTrue($this->repo->withStartable('antrag', static fn (WorkflowDefinition $d): bool => $d->version === 1));
        $this->instance(1, InstanceStatus::Completed);
        self::assertSame(2, $this->repo->save(self::def('neu'), DefinitionStatus::Draft)->version);
        self::assertNull($this->repo->discardDraft('antrag', $this->revision()));
        self::assertCount(1, $this->repo->versions('antrag'));
        self::assertSame(1, $this->repo->listDefinitions()[0]->totalInstances);
        self::assertSame([], $this->repo->templateUsage('x'));

        self::assertFalse($this->repo->canDeleteDefinitions());
        $this->repo->save(self::def(), DefinitionStatus::Inactive);
        self::assertSame(DefinitionDeleteBlock::NotReady, $this->repo->deleteDefinition('antrag', $this->revision()));
        $refusal = (new WorkflowRemover($this->repo))->delete('antrag', $this->revision());
        self::assertStringContainsString('erst nach der Datenbank-Migration 4.1.0-002', (string) $refusal?->message());
        self::assertNotSame([], $this->repo->versions('antrag'));
        (new Tables($this->connection()->getSchemaBuilder()))->addColumnIfMissing('wf_definition', 'deleted_at', static fn (Blueprint $t) => $t->dateTime('deleted_at')->nullable());
        self::assertTrue($this->repo->canDeleteDefinitions());
        self::assertNull($this->repo->deleteDefinition('antrag', $this->revision()));
    }

    public function testInstanceListAndCounts(): void
    {
        $this->repo->save(self::def(), DefinitionStatus::Active);
        $failed = $this->instance(1, InstanceStatus::Failed, '00000000-0000-4000-8000-000000000001');
        $this->clock->advance('+1 minute');
        $this->instance(1, InstanceStatus::WaitingEvent, '00000000-0000-4000-8000-000000000002');

        $all = $this->repo->listInstances(new InstanceFilter());
        $onlyFailed = $this->repo->listInstances(new InstanceFilter(status: InstanceStatus::Failed));
        $page = $this->repo->listInstances(new InstanceFilter(limit: 1, offset: 1));

        self::assertSame(['00000000-0000-4000-8000-000000000002', $failed->id], array_map(static fn ($s): string => $s->id, $all));
        self::assertSame('Antrag prüfen', $all[0]->definitionName);
        self::assertSame([$failed->id], array_map(static fn ($s): string => $s->id, $onlyFailed));
        self::assertSame([$failed->id], array_map(static fn ($s): string => $s->id, $page));

        $counts = $this->repo->countByStatus();
        self::assertSame(1, $counts['failed']);
        self::assertSame(1, $counts['waiting_event']);
        self::assertSame(0, $counts['cancelled']);
    }

    public function testTemplateUsageFindsMailAndPageTemplates(): void
    {
        $this->repo->save(DefinitionParser::fromArray([
            'id' => 'mit-vorlagen',
            'startStep' => 'seite',
            'steps' => [
                'seite' => ['type' => 'interactive', 'ui' => ['template' => 'info'], 'transitions' => [['to' => 'mail', 'event' => 'submit']]],
                'mail' => ['action' => 'send_email', 'config' => ['templateId' => 'antrag-ok', 'to' => 'x@example.org']],
            ],
        ]), DefinitionStatus::Active);

        $usage = $this->repo->templateUsage('antrag-ok');

        self::assertCount(1, $usage);
        self::assertSame(['mit-vorlagen', 1, 'mail'], [$usage[0]->definitionId, $usage[0]->version, $usage[0]->step]);
        self::assertSame('seite', $this->repo->templateUsage('info')[0]->step ?? null);
    }
}
