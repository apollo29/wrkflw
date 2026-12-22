<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\SubjectMoveException;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\SubjectMover;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/** Durchläufe auf ein anderes Subjekt umhängen (#105, ADR 24). */
final class SubjectMoverTest extends IntegrationTestCase
{
    use RunsWorkers;

    /** @var (\Closure(): mixed)|null */
    private ?\Closure $duringAction = null;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection(), duringAction: function (): void {
            if ($this->duringAction !== null) {
                ($this->duringAction)();
            }
        });
        $this->define('kind', ['form' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []]);
        $this->define('ablauf', [
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'kind']]],
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'freigabe']]],
            'freigabe' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
        $this->define('timer', ['warten' => ['type' => 'timer', 'delaySeconds' => 600, 'transitions' => [['to' => 'ende']]], 'ende' => []]);
        $this->define('sofort', ['ende' => []]);
    }

    public function testOnlyTheSubjectChanges(): void
    {
        $this->start('ablauf');
        $this->start('timer');
        $this->start('sofort');
        $others = [$this->start('sofort', '10'), $this->start('sofort', 'a', 'firma'), $this->h->engine->start('sofort', subjectId: 'a')->id, $this->start('sofort', 'A')];
        $before = $this->rows();
        $this->h->clock->advance('+5 minutes');

        self::assertSame(4, $this->move('a', 'b'));

        $moved = 0;
        foreach ($this->rows() as $id => $row) {
            $expected = $before[$id];
            if (!in_array($id, $others, true)) {
                $expected['subject_id'] = 'b';
                ++$moved;
            }
            self::assertSame($expected, $row);
        }
        self::assertSame(4, $moved);
        self::assertSame(0, $this->move('a', 'b'));
    }

    public function testRunningInstancesGoOnAndListsShowTheNewSubjectOnly(): void
    {
        $parent = $this->start('ablauf');
        $child = $this->reload($parent)->awaitedChildId() ?? '';
        $timer = $this->start('timer');
        self::assertSame(3, $this->move('a', 'b'));

        self::assertSame([], $this->idsOf('a'));
        self::assertEqualsCanonicalizing([$parent, $child, $timer], $this->idsOf('b'));

        $this->h->engine->handleEvent($child, 'weiter');
        $this->h->clock->advance('+1 hour');
        self::assertSame(0, (new WorkflowRunner($this->h->engine, $this->h->workflows, new InMemoryTriggerLock(), $this->h->clock, new ArrayLogger()))->tick()->errors);
        $open = $this->h->approvals->openFor(['leitung']);
        self::assertSame([['person', 'b']], array_map(static fn ($a): array => [$a->subjectType, $a->subjectId], $open));
        self::assertSame(3, $this->move('b', 'c'), 'auch beendete');
        self::assertSame('c', $this->h->approvals->openFor(['leitung'])[0]->subjectId);

        $this->h->engine->approve($open[0]->approval->id, new Actor('lea', 'Lea'));
        foreach ([$parent, $child, $timer] as $id) {
            self::assertSame([InstanceStatus::Completed, 'c'], [$this->reload($id)->status, $this->reload($id)->subjectId]);
        }
    }

    /** Definition und Version bleiben, auch wenn es einen neueren Entwurf gibt, der verworfen werden kann (#114). */
    public function testTheVersionStaysBesideADraft(): void
    {
        $id = $this->start('timer');
        $this->define('timer', ['warten' => ['type' => 'timer', 'delaySeconds' => 1, 'transitions' => [['to' => 'ende']]], 'ende' => []], DefinitionStatus::Draft);

        $this->move('a', 'b');

        self::assertSame(1, $this->reload($id)->definitionVersion);
        $repo = $this->h->workflows;
        self::assertNull($repo->discardDraft('timer', DefinitionRevision::of(2, DefinitionStatus::Draft, (string) $repo->findJson('timer'))));
        self::assertSame(1, $this->reload($id)->definitionVersion);
    }

    public function testTheTypeCanChangeOrBeMissing(): void
    {
        $id = $this->h->engine->start('sofort', subjectId: '1')->id;
        $mover = new SubjectMover($this->h->workflows);

        self::assertSame(0, $mover->move('', '1', 'firma', '2'));
        self::assertSame(1, $mover->move(null, '1', 'firma', '2'));
        self::assertSame(['firma', '2'], [$this->reload($id)->subjectType, $this->reload($id)->subjectId]);
        self::assertSame(1, $mover->move('firma', '2', null, '2'));
        self::assertNull($this->reload($id)->subjectType);
    }

    public function testAnOldStateNeitherBringsTheOldSubjectBackNorPassesItOn(): void
    {
        $this->duringAction = fn () => $this->move('a', 'b');

        $id = $this->start('ablauf');

        self::assertSame([], $this->idsOf('a'));
        self::assertCount(2, $this->idsOf('b'));
        self::assertSame('kind', $this->reload($id)->currentStep);
        self::assertSame('b', $this->reload($this->reload($id)->awaitedChildId() ?? '')->subjectId);
    }

    public function testItJoinsATransactionOfTheHost(): void
    {
        $this->start('ablauf');
        $before = $this->rows();
        $db = $this->connection();

        $db->beginTransaction();
        self::assertSame(2, $this->move('a', 'b'));
        $db->rollBack();
        self::assertSame($before, $this->rows());

        self::assertSame(2, $db->transaction(fn (): int => $this->move('a', 'b')));
        self::assertSame([], $this->idsOf('a'));
    }

    /** Auf MySQL und MariaDB legt das erste Lesen der Host-App den Stand ihrer Transaktion fest. */
    public function testInstancesStartedAfterTheHostFirstReadAreMovedToo(): void
    {
        if ($this->connection()->getDriverName() === 'sqlite') {
            self::markTestSkipped('SQLite lässt nach dem Lesen keinen fremden Stand mehr zu.');
        }
        $host = $this->newConnection();
        $host->beginTransaction();
        $host->table('wf_definition')->get();
        $this->start('ablauf');

        self::assertSame(2, (new SubjectMover((new DatabaseApprovalEngine($host))->workflows))->move('person', 'a', 'person', 'b'));
        $host->commit();

        self::assertSame([], $this->idsOf('a'));
    }

    /** Nach dem Umhängen gehört auch der Inhalt von A zu B, samt schon geleerten Durchläufen. */
    public function testErasingTheNewSubjectCoversWhatCameFromTheOldOne(): void
    {
        $eraser = new SubjectEraser($this->h->workflows, $this->h->approvals, $this->h->audit);
        $this->start('sofort');
        $eraser->erase('person', 'a', 'x');
        $this->start('ablauf');
        $this->start('sofort');
        $own = $this->start('sofort', 'b');
        self::assertSame(4, $this->move('a', 'b'));

        $report = $eraser->erase('person', 'b', 'gelöscht');

        self::assertSame([4, 2, 0], [$report->instances, $report->cancelled, $report->related]);
        self::assertStringNotContainsString('GEHEIM', json_encode([$this->rows(), $this->connection()->table('wf_history')->get()], JSON_THROW_ON_ERROR));
        self::assertTrue($this->reload($own)->isErased());
    }

    /** Die Spalten fassen 64 Zeichen; SQLite nähme mehr. Der Grund steht in der Meldung, der Wert nicht. */
    public function testATooLongTargetIsRefusedWithTheReason(): void
    {
        $this->start('timer');
        $before = $this->rows();
        foreach ([['person', str_repeat('ä', 65), 'ID'], [str_repeat('t', 65), 'b', 'Typ']] as [$type, $id, $what]) {
            try {
                (new SubjectMover($this->h->workflows))->move('person', 'a', $type, $id);
                self::fail('Zu lange Angabe angenommen.');
            } catch (SubjectMoveException $e) {
                self::assertStringContainsString($what, $e->getMessage());
                self::assertStringContainsString('64 Zeichen', $e->getMessage());
                self::assertStringNotContainsString($what === 'ID' ? $id : $type, (string) $e);
            }
            self::assertSame($before, $this->rows());
        }
        self::assertSame(1, (new SubjectMover($this->h->workflows))->move('person', 'a', 'person', str_repeat('ä', 64)));
    }

    /** Kommt laufend etwas nach, nennt die Meldung beide Ursachen: neue Starts und ein gegenläufiger Aufruf. */
    public function testAnOpposingCallIsNamedAsAPossibleReason(): void
    {
        $this->start('timer');
        $this->connection()->beforeExecuting(function (string $query, array $bindings): void {
            if (str_starts_with($query, 'select') && in_array('a', $bindings, true)) {
                $this->connection()->table('wf_instance')->where('subject_id', 'b')->update(['subject_id' => 'a']);
            }
        });

        $this->expectException(SubjectMoveException::class);
        $this->expectExceptionMessage('umgekehrter Richtung');
        (new SubjectMover($this->h->workflows))->move('person', 'a', 'person', 'b');
    }

    public function testInvalidCallsChangeNothing(): void
    {
        $this->start('sofort');
        $before = $this->rows();
        $calls = [
            'erfüllt' => fn () => (new SubjectMover(self::createStub(WorkflowRepositoryInterface::class)))->move('person', 'a', 'person', 'b'),
            'fehlt' => fn () => $this->move('', 'b'),
            'Ziel' => fn () => $this->move('a', ''),
            'dasselbe' => fn () => $this->move('a', 'a'),
        ];
        foreach ($calls as $message => $call) {
            try {
                $call();
                self::fail($message);
            } catch (SubjectMoveException $e) {
                self::assertStringContainsString($message, $e->getMessage());
            }
        }
        self::assertSame($before, $this->rows());
    }

    /** Hintergrundlauf und Umhängen in mehreren Prozessen zugleich: Mail, dann Start eines Unter-Ablaufs. */
    public function testAgainstTheBackgroundRunInAnotherProcess(): void
    {
        $ids = [];
        for ($i = 0; $i < 20; ++$i) {
            $ids[] = $this->h->engine->prepareStart('ablauf', [], 'person', "a{$i}")->id;
        }
        putenv('WF_TEST_SLOW=15');
        try {
            $results = $this->workers([['advance', '-', $ids], ['move', 'neu-', $ids], ['advance', '-', $ids]]);
        } finally {
            putenv('WF_TEST_SLOW');
        }

        self::assertSame(array_fill(0, 3, array_fill(0, 20, 'ok')), $results);
        self::assertCount(40, $this->rows(), 'je ein Unter-Ablauf');
        foreach ($ids as $i => $id) {
            $parent = $this->reload($id);
            self::assertSame([InstanceStatus::WaitingEvent, 'kind', "neu-a{$i}"], [$parent->status, $parent->currentStep, $parent->subjectId]);
            self::assertSame("neu-a{$i}", $this->reload($parent->awaitedChildId() ?? '')->subjectId);
        }
    }

    // ---------------------------------------------------------------- Hilfen

    private function move(string $from, string $to): int
    {
        return (new SubjectMover($this->h->workflows))->move('person', $from, 'person', $to);
    }

    /**
     * @param array<string, array<string, mixed>> $steps
     */
    private function define(string $id, array $steps, DefinitionStatus $status = DefinitionStatus::Active): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => $id, 'startStep' => array_key_first($steps), 'steps' => $steps]), $status);
    }

    private function start(string $definition, string $subject = 'a', string $type = 'person'): string
    {
        return $this->h->engine->start($definition, ['iban' => 'GEHEIM'], $type, $subject)->id;
    }

    private function reload(string $id): WorkflowInstance
    {
        return $this->h->workflows->findInstance($id) ?? throw new \LogicException('Durchlauf fehlt.');
    }

    /**
     * @return list<string>
     */
    private function idsOf(string $subject): array
    {
        return array_map(static fn (InstanceSummary $i): string => $i->id, $this->h->workflows->listInstances(new InstanceFilter(subjectType: 'person', subjectId: $subject)));
    }

    /**
     * @return array<array-key, array<string, mixed>>
     */
    private function rows(): array
    {
        return array_column(Rows::all($this->connection()->table('wf_instance')->orderBy('id')->get()), null, 'id');
    }
}
