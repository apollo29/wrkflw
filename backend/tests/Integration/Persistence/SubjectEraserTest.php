<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\TestWith;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionDeleteRefusal;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Privacy\SubjectErasureReport;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\ArrayAuditLog;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Tests\Support\InMemoryWorkflowRepository;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/** Alle Inhalte eines Subjekts löschen (#104, ADR 23). {@see SealedSubjectEraserTest} wiederholt alles verschlüsselt. */
class SubjectEraserTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const array TABLES = ['wf_approval', 'wf_audit', 'wf_history', 'wf_instance'];

    /** @var (\Closure(WorkflowInstance): void)|null */
    protected ?\Closure $duringAction = null;

    protected int $actions = 0;

    protected DatabaseApprovalEngine $h;

    protected function cipher(): ?ContentCipherInterface
    {
        return null;
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = $this->harness($this->cipher());
        $form = static fn (string $to): array => [
            'type' => 'interactive',
            'ui' => ['fields' => [['name' => 'name', 'type' => 'text'], ['name' => 'iban', 'type' => 'text', 'sensitive' => true]]],
            'transitions' => [['to' => $to, 'event' => 'weiter']],
        ];
        $child = static fn (string $id, bool $wait): array => ['action' => 'start_workflow', 'config' => ['workflowId' => $id, 'waitForCompletion' => $wait]];
        $this->define('antrag', 'eingabe', [
            'eingabe' => $form('mail'),
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'freigabe']]],
            'freigabe' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'zweite']]],
            'zweite' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
        $this->define('kind', 'eingabe', ['eingabe' => $form('ende'), 'ende' => []]);
        $this->define('eltern', 'kind', [
            'kind' => $child('kind', true) + ['transitions' => [
                ['to' => 'fertig', 'when' => "context['subWorkflow']['status'] == 'completed'"],
                ['to' => 'mitWert', 'when' => "context['subWorkflow']['context']['iban'] == 'x'"],
                ['to' => 'abgebrochen'],
            ]],
            'fertig' => [],
            'mitWert' => [],
            'abgebrochen' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
        $this->define('lose', 'kind', ['kind' => $child('kind', false) + ['transitions' => [['to' => 'eingabe']]], 'eingabe' => $form('ende'), 'ende' => []]);
        $this->define('mailUndKind', 'mail', [
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'kind']]],
            'kind' => $child('kind', false) + ['transitions' => [['to' => 'nochmals']]],
            'nochmals' => ['action' => 'send_email', 'transitions' => [['to' => 'eingabe']]],
            'eingabe' => $form('ende'),
            'ende' => [],
        ]);
    }

    public function testNothingOfTheContentIsLeft(): void
    {
        $open = $this->submitted('7');
        $finished = $this->submitted('7');
        $this->approveAll($finished);
        $failed = $this->submitted('7', fn () => throw new \RuntimeException('GEHEIM-Fehlertext'));
        $other = $this->submitted('8');
        $before = $this->rows('wf_instance');
        $actions = $this->actions;
        $kinds = $this->kinds($finished);
        $this->h->clock->advance('+1 day');

        $report = $this->erase('7', 'Löschbegehren');

        self::assertEquals(new SubjectErasureReport(instances: 3, cancelled: 2, approvals: 1, comments: 3, history: $report->history), $report);
        self::assertGreaterThan(5, $report->history);
        self::assertSame($actions, $this->actions, 'keine Aktion');
        $rows = $this->rows('wf_instance');
        foreach ([$open, $finished, $failed] as $id) {
            $instance = $this->reload($id);
            self::assertSame([], $instance->publicContext());
            self::assertTrue($instance->isErased());
            self::assertNull($instance->lastError);
            self::assertNull($instance->wakeAt);
            self::assertSame(['person', '7', 'antrag', 1], [$instance->subjectType, $instance->subjectId, $instance->definitionId, $instance->definitionVersion]);
            self::assertStringNotContainsString('GEHEIM', $this->dump("%{$id}%"));
        }
        self::assertSame(['kim'], $this->reload($open)->submitters());
        self::assertSame([InstanceStatus::Cancelled, InstanceStatus::Completed, InstanceStatus::Cancelled], array_map(fn (string $id) => $this->reload($id)->status, [$open, $finished, $failed]));
        foreach (['created_at', 'updated_at', 'status', 'current_step'] as $column) {
            self::assertSame($before[$finished][$column], $rows[$finished][$column], 'Beendete behalten Status und Zeiten.');
        }
        self::assertSame($kinds, $this->kinds($finished));
        self::assertSame(['reason' => 'Löschbegehren'], $this->last($open)->detail);
        self::assertSame(HistoryKind::Cancelled, $this->last($open)->kind);
        self::assertSame([ApprovalState::Approved, ApprovalState::Skipped], array_map(static fn ($a) => $a->state, $this->h->approvals->approvalsOf($open)));
        foreach ($this->h->audit->entries('approval') as $entry) {
            self::assertSame(($entry->detail['instanceId'] ?? null) === $other, isset($entry->detail['comment']));
        }

        $names = json_encode(array_map(fn (string $id): array => array_map(static fn (HistoryEntry $e): array => $e->detail, $this->h->workflows->findHistory($id)), [$open, $finished, $failed]), JSON_THROW_ON_ERROR);
        foreach (['iban', 'name', 'GEHEIM', 'Keys', 'message'] as $gone) {
            self::assertStringNotContainsString($gone, $names);
        }
        self::assertStringContainsString('"to":"mail"', $names);

        self::assertSame('GEHEIM-iban', $this->reload($other)->context['iban']);
        self::assertSame(InstanceStatus::WaitingEvent, $this->reload($other)->status);
        self::assertEquals(new SubjectErasureReport(), $this->erase('7'));
    }

    /** Auch die Kopie des Grunds geht (#116); beendet bleibt er abgelehnt, unterwegs wird er abgebrochen. */
    public function testTheReasonOfARejectionIsErased(): void
    {
        $steps = ApprovalDefinitions::mitAbsage()['steps'];
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'ablehnen', 'startStep' => 'formular', 'steps' => $steps]), DefinitionStatus::Active);
        $steps['absage'] = ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'ende']]];
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'spaeter', 'startStep' => 'formular', 'steps' => $steps]), DefinitionStatus::Active);
        $expected = [];
        foreach (['ablehnen' => InstanceStatus::Rejected, 'spaeter' => InstanceStatus::Cancelled] as $definition => $status) {
            $id = $this->h->engine->start($definition, [], 'person', '71')->id;
            $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 5]);
            $this->h->engine->reject($this->h->approvals->approvalsOf($id)[0]->id, new Actor('lea', 'Lea'), 'GEHEIM-grund');
            $expected[$id] = $status;
        }

        $this->erase('71');

        foreach ($expected as $id => $status) {
            self::assertSame([$status, []], [$this->reload($id)->status, $this->reload($id)->publicContext()]);
            self::assertStringNotContainsString('GEHEIM', $this->dump("%{$id}%"));
        }
    }

    public function testSubWorkflowsAreIncluded(): void
    {
        $waiting = $this->start('eltern');
        $child = $this->reload($waiting)->awaitedChildId() ?? '';
        $loose = $this->start('lose');

        $report = $this->erase('7');

        self::assertSame([4, 4, 0], [$report->instances, $report->cancelled, $report->related]);
        self::assertSame(InstanceStatus::Cancelled, $this->reload($child)->status);
        self::assertTrue($this->reload($loose)->isErased());
        self::assertSame(0, $this->actions);
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    public function testAForeignChildIsCancelledButKeepsItsContent(): void
    {
        $parent = $this->start('eltern');
        $child = $this->reload($parent)->awaitedChildId() ?? '';
        $this->rehang($child, '8');

        $report = $this->erase('7');

        self::assertSame([1, 1], [$report->instances, $report->related]);
        self::assertSame([$child], $this->eraser()->related('person', '7'));
        self::assertSame(InstanceStatus::Cancelled, $this->reload($child)->status);
        self::assertFalse($this->reload($child)->isErased());
        self::assertSame('GEHEIM-start', $this->reload($child)->context['iban']);
        self::assertSame(['reason' => 'parent_cancelled'], $this->last($child)->detail);
    }

    /** Auch ein beendeter Unter-Ablauf, der nicht mehr verknüpft ist, kann Kopien enthalten. */
    public function testEveryForeignRelativeIsNamed(): void
    {
        $loose = $this->start('lose');
        $child = $this->idOf('kind');
        $this->rehang($child, '8');
        $other = $this->start('lose', '9');

        self::assertSame([$child], $this->eraser()->related('person', '7'));
        self::assertSame([$loose], $this->eraser()->related('person', '8'));
        self::assertSame([], $this->eraser()->related('person', '9'));
        self::assertSame(1, $this->erase('7')->related);
        self::assertSame([$child], $this->eraser()->related('person', '7'), 'auch danach');
        self::assertSame([], $this->eraser()->related('person', '8'), 'geleert enthält keine Kopien mehr');
        self::assertFalse($this->reload($other)->isErased());
    }

    /** Wie bei einem abgebrochenen Unter-Ablauf, ohne Aktion im Aufruf. */
    public function testAForeignParentGoesOnAsAfterACancelledChild(): void
    {
        $parent = $this->start('eltern');
        $child = $this->reload($parent)->awaitedChildId() ?? '';
        $this->rehang($parent, '8');

        $report = $this->erase('7');

        self::assertSame([1, 1], [$report->instances, $report->related]);
        self::assertSame([$parent], $this->eraser()->related('person', '7'));
        self::assertSame(['kind', InstanceStatus::Running], [$this->reload($parent)->currentStep, $this->reload($parent)->status]);
        self::assertSame(0, $this->actions);

        $this->tick();

        $done = $this->reload($parent);
        self::assertSame([InstanceStatus::Completed, 1], [$done->status, $this->actions]);
        // MySQL ordnet die Schlüssel in JSON-Spalten um.
        self::assertEquals(['id' => $child, 'definitionId' => 'kind', 'status' => 'cancelled', 'context' => []], $done->publicContext()['subWorkflow']);
        self::assertCount(2, $this->rows('wf_instance'), 'kein zweiter Unter-Ablauf');
        self::assertContains(['to' => 'abgebrochen'], array_map(static fn (HistoryEntry $e): array => $e->detail, $this->h->workflows->findHistory($parent)));
    }

    public function testARollbackRestoresEverything(): void
    {
        $this->submitted('7');
        $this->start('eltern');
        $before = $this->dump();
        $db = $this->connection();

        $db->beginTransaction();
        self::assertSame(3, $this->erase('7')->instances);
        $db->rollBack();
        self::assertSame($before, $this->dump());

        $db->transaction(fn () => $this->erase('7'));
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    /** Auf MySQL und MariaDB legt das erste Lesen der Host-App den Stand ihrer Transaktion fest. */
    #[TestWith([false], 'Entscheid danach')]
    #[TestWith([true], 'Freigabe erst danach angelegt')]
    public function testCommentsWrittenAfterTheHostFirstReadAreErasedToo(bool $approvalIsNew): void
    {
        if ($this->connection()->getDriverName() === 'sqlite') {
            self::markTestSkipped('SQLite lässt nach dem Lesen keinen fremden Stand mehr zu.');
        }
        $id = $this->start('antrag');
        $submit = fn () => $this->h->engine->handleEvent($id, 'weiter', ['name' => 'GEHEIM-name'], actor: new Actor('kim', 'Kim'));
        if (!$approvalIsNew) {
            $submit();
        }
        $host = $this->newConnection();
        $other = new DatabaseApprovalEngine($host, cipher: $this->cipher());
        $host->beginTransaction();
        $host->table('wf_definition')->get();
        if ($approvalIsNew) {
            $submit();
        }
        $this->approveNext($id, 'lea');

        (new SubjectEraser($other->workflows, $other->approvals, $other->audit))->erase('person', '7', 'gelöscht');
        $host->commit();

        self::assertStringNotContainsString('GEHEIM', $this->dump());
        $entries = $this->h->audit->entries('approval');
        self::assertNotSame([], $entries);
        foreach ($entries as $entry) {
            self::assertArrayNotHasKey('comment', $entry->detail);
        }
    }

    public function testALateSaveBringsNothingBack(): void
    {
        $id = $this->submitted('7');
        $old = $this->reload($id);
        $this->erase('7');
        $before = $this->rows('wf_instance');

        $old->lastError = 'GEHEIM-spät';
        $this->h->workflows->saveInstance($old);
        $this->h->workflows->logHistory($id, HistoryKind::Error, 'mail', ['message' => 'GEHEIM-spät', 'to' => 'x']);

        self::assertSame($before, $this->rows('wf_instance'));
        self::assertSame(['to' => 'x'], $this->last($id)->detail);
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    /** Löscht die App die Zeilen selbst, legt ein laufender Schritt sie nicht wieder an und scheitert nicht. */
    public function testADeletedInstanceIsNotCreatedAgain(): void
    {
        $this->duringAction = function (WorkflowInstance $instance): void {
            $this->connection()->table('wf_history')->where('instance_id', $instance->id)->delete();
            $this->connection()->table('wf_instance')->where('id', $instance->id)->delete();
        };
        $this->start('mailUndKind');

        self::assertSame([], $this->rows('wf_instance'));
        self::assertSame(0, $this->connection()->table('wf_history')->count());
        self::assertSame(1, $this->actions);
    }

    public function testARunningActionNeitherWritesBackNorGoesOn(): void
    {
        $this->duringAction = function (): void {
            $this->erase('7');
        };
        $id = $this->start('mailUndKind');

        self::assertSame(1, $this->actions);
        self::assertSame(InstanceStatus::Cancelled, $this->reload($id)->status);
        self::assertCount(1, $this->rows('wf_instance'), 'kein Unter-Ablauf');
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    /** Die Ablage merkt sich je Sperre, dass ein Durchlauf nicht geleert ist. Das Löschen darunter gilt trotzdem. */
    public function testAnEntryAfterErasingUnderTheSameLockHasNoContent(): void
    {
        $id = $this->start('kind');
        $log = fn () => $this->h->workflows->logHistory($id, HistoryKind::Error, 'eingabe', ['message' => 'GEHEIM', 'to' => 'x']);

        $this->h->workflows->exclusively($id, function () use ($id, $log): void {
            $this->reload($id);
            $log();
            self::assertSame('GEHEIM', $this->last($id)->detail['message'] ?? null);
            $this->erase('7');
            $log();
        });

        self::assertSame(['to' => 'x'], $this->last($id)->detail);
        self::assertStringNotContainsString('GEHEIM', $this->dump());
    }

    /** Ein Start aus einem Stand von vorher legt nichts mehr an, und ein lebender Eltern-Ablauf gibt sein Subjekt weiter. */
    public function testAnErasedParentStartsNoChild(): void
    {
        $id = $this->start('lose');
        $before = $this->reload($id);
        $this->erase('7');
        $count = count($this->rows('wf_instance'));

        try {
            $this->h->engine->start('kind', ['__startedFrom' => $id] + $before->publicContext(), 'person', '7');
            self::fail('Es darf kein Unter-Ablauf entstehen.');
        } catch (\WorkflowEngine\Exception\InvalidStateException) {
        }
        self::assertCount($count, $this->rows('wf_instance'));

        $alive = $this->start('lose', '8');
        self::assertSame('8', $this->h->engine->start('kind', ['__startedFrom' => $alive], 'person', '7')->subjectId);
    }

    public function testAnOwnStorageWithoutThePortStopsBeforeAnyChange(): void
    {
        $this->submitted('7');
        $before = $this->dump();
        $erasers = [
            new SubjectEraser(new InMemoryWorkflowRepository(), $this->h->approvals, $this->h->audit),
            new SubjectEraser($this->h->workflows, $this->h->approvals, new ArrayAuditLog()),
        ];
        foreach ($erasers as $eraser) {
            try {
                $eraser->erase('person', '7', 'x');
                self::fail('Muss scheitern.');
            } catch (ErasureException $e) {
                self::assertStringContainsString('nichts geändert', $e->getMessage());
            }
        }
        self::assertSame($before, $this->dump());
    }

    public function testInvalidCallsAreRefused(): void
    {
        foreach ([['', 'x'], ['7', ' ']] as [$id, $reason]) {
            try {
                $this->eraser()->erase('person', $id, $reason);
                self::fail('Muss scheitern.');
            } catch (ErasureException) {
            }
        }
        $this->start('kind');
        self::assertSame(0, $this->eraser()->erase('Person', '7', 'x')->instances, 'genauer Vergleich');
        self::assertSame(0, $this->eraser()->erase(null, '7', 'x')->instances);
        $this->h->engine->start('kind', ['iban' => 'GEHEIM'], null, '7');
        self::assertSame(1, $this->eraser()->erase(null, '7', 'x')->instances);
    }

    public function testAPersonCanStillBeRemovedAfterwards(): void
    {
        $id = $this->submitted('7');
        $this->erase('7');
        (new ActorEraser($this->h->workflows, $this->h->approvals, $this->h->audit))->forget('kim');

        self::assertStringNotContainsString('"kim"', $this->dump());
        self::assertTrue($this->reload($id)->isErased());
    }

    /** Hintergrundlauf und Löschen in zwei Prozessen zugleich. */
    public function testAgainstTheBackgroundRunInAnotherProcess(): void
    {
        $ids = [];
        for ($i = 0; $i < 20; ++$i) {
            $id = $this->h->engine->prepareStart('mailUndKind', ['iban' => 'GEHEIM-start'], 'person', "p{$i}")->id;
            $ids[] = $id;
        }
        putenv('WF_TEST_SLOW=15');
        putenv('WF_TEST_SEALED=' . ($this->cipher() === null ? '' : '1'));
        try {
            $results = $this->workers([['advance', '-', $ids], ['erase', '-', $ids], ['advance', '-', $ids]]);
        } finally {
            putenv('WF_TEST_SLOW');
            putenv('WF_TEST_SEALED');
        }

        foreach ($results as $result) {
            self::assertSame(array_fill(0, 20, 'ok'), $result);
        }
        foreach ($this->rows('wf_instance') as $id => $row) {
            self::assertSame('cancelled', $row['status']);
            self::assertTrue($this->reload((string) $id)->isErased());
        }
        self::assertStringNotContainsString('GEHEIM', $this->dump());
        self::assertStringNotContainsString('resultKeys', $this->dump());
    }

    /** Das Kind wird fertig, während ein anderer Prozess es löscht: Der fremde Eltern-Ablauf geht genau einmal weiter. */
    public function testAgainstAChildThatFinishesInAnotherProcess(): void
    {
        $parents = [];
        for ($i = 0; $i < 20; ++$i) {
            $parent = $this->start('eltern', "p{$i}");
            $this->rehang($parent, 'andere');
            $parents[$parent] = $this->reload($parent)->awaitedChildId() ?? '';
        }
        $children = array_values($parents);
        putenv('WF_TEST_SEALED=' . ($this->cipher() === null ? '' : '1'));
        try {
            $results = $this->workers([['event', 'weiter', $children], ['erase', '-', $children], ['erase', '-', $children]]);
        } finally {
            putenv('WF_TEST_SEALED');
        }
        $this->tick();

        self::assertSame([], array_diff($results[0], ['ok', 'InvalidStateException']));
        self::assertSame([array_fill(0, 20, 'ok'), array_fill(0, 20, 'ok')], array_slice($results, 1));
        self::assertCount(40, $this->rows('wf_instance'), 'kein zweiter Unter-Ablauf');
        foreach ($parents as $parent => $child) {
            self::assertTrue($this->reload($child)->isErased());
            self::assertStringNotContainsString('GEHEIM', json_encode($this->rows('wf_instance')[$child], JSON_THROW_ON_ERROR));
            $done = $this->reload($parent);
            self::assertSame(InstanceStatus::Completed, $done->status);
            $result = $done->publicContext()['subWorkflow'] ?? null;
            self::assertIsArray($result);
            self::assertSame($result['status'] === 'completed' ? 'fertig' : 'ende', $done->currentStep);
            self::assertCount(1, array_keys($this->kinds($parent), HistoryKind::SubWorkflowDone, true));
        }
    }

    // ---------------------------------------------------------------- Hilfen

    protected function harness(?ContentCipherInterface $cipher): DatabaseApprovalEngine
    {
        return new DatabaseApprovalEngine($this->connection(), duringAction: function (WorkflowInstance $instance): void {
            ++$this->actions;
            if ($this->duringAction !== null) {
                ($this->duringAction)($instance);
            }
        }, cipher: $cipher);
    }

    /** Geleerte zählen als beendet (#115), auch fehlgeschlagene: Fortsetzen lässt sich keiner mehr. */
    public function testErasedRunsDoNotPreventDeletingTheWorkflow(): void
    {
        $repo = $this->h->workflows;
        $this->define('einzeln', 'warten', ['warten' => ['type' => 'interactive']]);
        $waiting = $this->start('einzeln');
        $failed = $this->start('einzeln');
        $other = $this->start('einzeln', '8');
        $this->connection()->table('wf_instance')->whereIn('id', [$failed, $other])->update(['status' => 'failed']);
        $repo->save($repo->findDefinition('einzeln'), DefinitionStatus::Inactive);
        $remove = fn (): ?DefinitionDeleteRefusal => (new WorkflowRemover($repo))->delete('einzeln', self::revisionOf($repo, 'einzeln'));

        self::assertSame(['running' => 1, 'failed' => 2], $repo->openInstances('einzeln'));
        $this->erase('7');
        self::assertSame(['running' => 0, 'failed' => 1], $repo->openInstances('einzeln'));
        $refusal = $remove();
        self::assertSame([DefinitionDeleteBlock::OpenInstances, 0, 1], [$refusal?->reason, $refusal?->running, $refusal?->failed], 'der eines anderen Subjekts');

        $this->erase('8');
        self::assertNull($remove());
        self::assertSame([InstanceStatus::Cancelled, InstanceStatus::Failed], [$this->reload($waiting)->status, $this->reload($failed)->status], 'bleiben lesbar');
    }

    private static function revisionOf(DatabaseWorkflowRepository $repo, string $id): string
    {
        $newest = $repo->versions($id)[0];

        return DefinitionRevision::of($newest->version, $newest->status, $repo->findJson($id) ?? '');
    }

    protected function eraser(): SubjectEraser
    {
        return new SubjectEraser($this->h->workflows, $this->h->approvals, $this->h->audit, $this->h->tasks);
    }

    protected function erase(string $id, string $reason = 'gelöscht'): SubjectErasureReport
    {
        return $this->eraser()->erase('person', $id, $reason);
    }

    /**
     * @param array<string, mixed> $steps
     */
    private function define(string $id, string $start, array $steps): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => $id, 'startStep' => $start, 'steps' => $steps]), DefinitionStatus::Active);
    }

    protected function start(string $definition, string $subject = '7'): string
    {
        return $this->h->engine->start($definition, ['iban' => 'GEHEIM-start'], 'person', $subject)->id;
    }

    /**
     * Eingereicht, mit einer Freigabe samt Kommentar; wartet auf die zweite oder scheiterte an der Mail.
     *
     * @param (\Closure(): never)|null $mail
     */
    protected function submitted(string $subject, ?\Closure $mail = null): string
    {
        $id = $this->start('antrag', $subject);
        $this->duringAction = $mail;
        $this->h->engine->handleEvent($id, 'weiter', ['name' => 'GEHEIM-name', 'iban' => 'GEHEIM-iban', 'GEHEIM-feld' => 'x'], 'GEHEIM-schluessel', new Actor('kim', 'Kim'));
        $this->duringAction = null;
        if ($mail === null) {
            $this->approveNext($id, 'lea');
        }

        return $id;
    }

    private function approveAll(string $id): void
    {
        $this->approveNext($id, 'fin');
    }

    private function approveNext(string $id, string $person): void
    {
        foreach ($this->h->approvals->approvalsOf($id) as $approval) {
            if ($approval->isOpen()) {
                $this->h->engine->approve($approval->id, new Actor($person, $person), 'GEHEIM-kommentar');
            }
        }
    }

    protected function reload(string $id): WorkflowInstance
    {
        return $this->h->workflows->findInstance($id) ?? throw new \LogicException('Durchlauf fehlt.');
    }

    private function rehang(string $id, string $subject): void
    {
        $this->connection()->table('wf_instance')->where('id', $id)->update(['subject_id' => $subject]);
    }

    private function idOf(string $definition): string
    {
        return $this->h->workflows->listInstances(new InstanceFilter(definitionId: $definition))[0]->id;
    }

    /**
     * @return list<HistoryKind>
     */
    private function kinds(string $id): array
    {
        return array_map(static fn (HistoryEntry $e): HistoryKind => $e->kind, $this->h->workflows->findHistory($id));
    }

    private function last(string $id): HistoryEntry
    {
        $history = $this->h->workflows->findHistory($id);

        return end($history) ?: throw new \LogicException('Kein Verlauf.');
    }

    private function tick(): void
    {
        $this->h->clock->advance('+1 hour');
        $logger = new ArrayLogger();
        self::assertSame(0, (new WorkflowRunner($this->h->engine, $this->h->workflows, new InMemoryTriggerLock(), $this->h->clock, $logger))->tick()->errors);
    }

    /**
     * @return array<array-key, array<string, mixed>>
     */
    private function rows(string $table): array
    {
        return array_column(Rows::all($this->connection()->table($table)->orderBy('id')->get()), null, 'id');
    }

    protected function dump(string $like = ''): string
    {
        $out = [];
        foreach (self::TABLES as $table) {
            foreach ($this->rows($table) as $row) {
                $text = json_encode($row, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
                if ($like === '' || str_contains($text, trim($like, '%'))) {
                    $out[] = $text;
                }
            }
        }

        return implode("\n", $out);
    }
}
