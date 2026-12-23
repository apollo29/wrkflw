<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Approval\ApprovalDenial;
use WorkflowEngine\Contracts\ApprovalListenerInterface;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\ContentPurpose;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\ErasureReport;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/** Eine Person entfernen (ADR 21): ID und Name dürfen danach in keiner Tabelle mehr stehen. */
class ActorEraserTest extends IntegrationTestCase
{
    use RunsWorkers;

    /** Je Aktion `send_email` einmal, solange gesetzt. */
    private ?\Closure $duringAction = null;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection(), duringAction: function (): void {
            [$during, $this->duringAction] = [$this->duringAction, null];
            if ($during !== null) {
                $during();
            }
        }, cipher: $this->cipher());
        $this->define(ApprovalDefinitions::spesen());
        $this->define(TaskDefinitions::eintritt());
    }

    /** Mit Port dieselben Tests noch einmal, siehe {@see SealedActorEraserTest}. */
    protected function cipher(): ?ContentCipherInterface
    {
        return null;
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function persons(): iterable
    {
        yield 'üblich' => ['lea', 'Lea Muster'];
        yield 'Zeichen, die JSON und SQL besonders behandeln' => ["user:Ö\"7\\'%_/é", 'O\'Brien "Zoë" / 名'];
    }

    /**
     * Legt an jedem Ort der Engine etwas ab und sucht danach in ALLEN Tabellen, auch in solchen,
     * die später dazukommen. Schlägt der Test an, fehlt der neue Ort in {@see ActorEraser}.
     */
    #[DataProvider('persons')]
    public function testNoTableKnowsThePersonAfterwards(string $id, string $name): void
    {
        $person = new Actor($id, $name);
        $this->leaveTracesEverywhere($person);
        foreach (['wf_instance', 'wf_history', 'wf_approval', 'wf_audit', 'wf_task'] as $table) {
            self::assertContains($table, $this->tablesWith($id), "{$table}: Der Test legt dort nichts mehr ab.");
        }
        self::assertSame(['wf_approval', 'wf_audit', 'wf_task'], $this->tablesWith($name));

        $report = $this->eraser()->forget($id);

        self::assertSame([], $this->tablesWith($id));
        self::assertSame([], $this->tablesWith($name));
        self::assertEquals(new ErasureReport(started: 2, submitted: 1, approvals: 1, history: 1, audit: 2, comments: 3, tasks: 1), $report);
        self::assertTrue($this->eraser()->forget($id)->isEmpty());
    }

    /** Dieselbe Person bleibt über alle Orte ein und dasselbe Pseudonym. */
    public function testThePseudonymIsTheSameEverywhere(): void
    {
        $this->leaveTracesEverywhere(new Actor('lea', 'Lea Muster'));

        $this->eraser()->forget('lea');

        $ids = [];
        foreach (['wf_instance' => 'context', 'wf_history' => 'detail', 'wf_approval' => 'actor_id', 'wf_audit' => 'actor_id', 'wf_task' => 'actor_id'] as $table => $column) {
            foreach ($this->connection()->table($table)->pluck($column) as $value) {
                preg_match_all('/erased:[0-9a-f]{32}/', is_string($value) ? $value : '', $m);
                self::assertTrue($table !== 'wf_approval' || $value === null || $m[0] !== []);
                array_push($ids, ...$m[0]);
            }
        }
        self::assertCount(6, $ids);
        self::assertCount(1, array_unique($ids));
    }

    public function testCommentsStayUnlessCleared(): void
    {
        $instance = $this->leaveTracesEverywhere(new Actor('lea', 'Lea Muster'));
        $this->eraser()->forget('lea');
        self::assertSame(['wf_approval', 'wf_audit', 'wf_task'], $this->tablesWith('Sieht gut aus'));
        $approval = $this->h->approvals->approvalsOf($instance->id)[0];
        self::assertSame('Gelöschte Person', $approval->actor?->name);
        self::assertSame('Sieht gut aus', $approval->comment);

        $this->leaveTracesEverywhere(new Actor('leo', 'Leo'), 'Bitte rasch');
        $report = $this->eraser()->forget('leo', clearComments: true);
        self::assertSame(3, $report->comments);
        self::assertTrue($report->commentsCleared);
        self::assertSame([], $this->tablesWith('Bitte rasch'));
        self::assertSame(['wf_approval', 'wf_audit', 'wf_task'], $this->tablesWith('Sieht gut aus'), 'fremde Kommentare bleiben');
    }

    /** Nahm die Ablehnung einen eigenen Weg, steht der Grund auch im Durchlauf (#116). */
    public function testTheReasonOfARejectionIsClearedWithTheComments(): void
    {
        $this->define(ApprovalDefinitions::mitAbsage('absage'));
        $reject = function (string $by, string $comment): string {
            $instance = $this->h->engine->start('absage');
            $this->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => 5], actor: new Actor('andere', 'Andere'));

            return $this->h->engine->reject($this->open($instance), new Actor($by, $by), $comment)->id;
        };
        $kept = $reject('lea', 'bleibt stehen');
        $this->eraser()->forget('lea');
        self::assertSame([], $this->tablesWith('lea'));
        self::assertSame(['comment' => 'bleibt stehen'], array_intersect_key((array) $this->reload($kept)->context['rejection'], ['comment' => 1]));

        $cleared = $reject('leo', 'Bitte rasch');
        self::assertSame(['wf_approval', 'wf_audit', 'wf_instance'], $this->tablesWith('Bitte rasch'));
        $this->eraser()->forget('leo', clearComments: true);

        self::assertSame([], $this->tablesWith('Bitte rasch'));
        self::assertSame([], $this->tablesWith('leo'));
        $instance = $this->reload($cleared);
        self::assertSame(InstanceStatus::Rejected, $instance->status);
        self::assertSame(['freigabe1', null], [((array) $instance->context['rejection'])['step'], ((array) $instance->context['rejection'])['comment']]);
    }

    /** Die Absage läuft gerade: Ihr Ergebnis schreibt weder Person noch Kommentar zurück (#116). */
    public function testAnActionAfterARejectionDoesNotWriteThePersonBack(): void
    {
        $this->define(ApprovalDefinitions::mitAbsage('absage'));
        $instance = $this->h->engine->start('absage');
        $this->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => 5], actor: new Actor('andere', 'Andere'));
        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('leo', clearComments: true);

        $after = $this->h->engine->reject($this->open($instance), new Actor('leo', 'Leo'), 'Bitte rasch');

        self::assertSame(InstanceStatus::Rejected, $after->status);
        self::assertSame([], $this->tablesWith('leo'));
        self::assertSame([], $this->tablesWith('Bitte rasch'));
    }

    /** Die Spalten vergleichen auf MariaDB und MySQL ohne Grossschreibung und Leerzeichen am Ende. */
    public function testAnotherPersonWithASimilarIdIsUntouched(): void
    {
        $this->leaveTracesEverywhere(new Actor('LEA', 'Andere Person'));
        $this->leaveTracesEverywhere(new Actor('lea1', 'Dritte Person'));
        $this->leaveTracesEverywhere(new Actor('lea ', 'Vierte Person'));
        $before = $this->dump();

        self::assertTrue($this->eraser()->forget('lea')->isEmpty());

        self::assertSame($before, $this->dump());
    }

    public function testManyInstancesAreErasedInPortions(): void
    {
        for ($i = 0; $i < 405; ++$i) {
            $this->h->workflows->saveInstance(new WorkflowInstance(sprintf('00000000-0000-4000-8000-%012d', $i), 'spesen', 1, 'formular', InstanceStatus::WaitingEvent, ['__startedBy' => 'sam']));
        }

        self::assertSame(405, $this->eraser()->forget('sam')->started);
        self::assertSame([], $this->tablesWith('sam'));
    }

    /** Vier Augen gelten weiter, und die Freigabe läuft durch. */
    public function testARunningApprovalGoesOn(): void
    {
        $instance = $this->submitted(new Actor('sam', 'Sam'));
        $this->h->engine->approve($this->open($instance), new Actor('lea', 'Lea'));

        $this->eraser()->forget('sam');
        $this->eraser()->forget('lea');

        $reloaded = $this->reload($instance->id);
        self::assertNull($reloaded->startedBy());
        self::assertCount(1, $reloaded->submitters());
        self::assertSame(['betrag' => 5], $reloaded->publicContext());
        self::assertSame(InstanceStatus::Completed, $this->h->engine->approve($this->open($instance), new Actor('fin', 'Fin'))->status);
    }

    public function testOtherSubmittersStillCannotApprove(): void
    {
        $instance = $this->submitted(new Actor('sam', 'Sam'));
        $stored = $this->reload($instance->id);
        $stored->addSubmitters('lea');
        $this->h->workflows->saveInstance($stored);

        $this->eraser()->forget('sam');

        try {
            $this->h->engine->approve($this->open($instance), new Actor('lea', 'Lea'));
            self::fail('Ausnahme erwartet.');
        } catch (ApprovalDeniedException $e) {
            self::assertSame(ApprovalDenial::Submitter, $e->reason);
        }
    }

    /**
     * Die Engine hat den Durchlauf schon gelesen, während eine Aktion läuft; ihr Stand darf die ID
     * danach nicht zurückschreiben.
     *
     * @return iterable<string, array{string}>
     */
    public static function actors(): iterable
    {
        yield 'startende Person sendet ab' => ['sam'];
        yield 'andere Person sendet ab' => ['kim'];
    }

    #[DataProvider('actors')]
    public function testARunningActionDoesNotWriteThePersonBack(string $submitter): void
    {
        $this->define(['id' => 'aktion', 'startStep' => 'eins', 'steps' => [
            'eins' => ['type' => 'interactive', 'transitions' => [['to' => 'zwei', 'event' => 'weiter']]],
            'zwei' => ['type' => 'interactive', 'action' => 'send_email', 'transitions' => [['to' => 'drei', 'event' => 'weiter']]],
            'drei' => ['action' => 'send_email', 'transitions' => [['to' => 'vier']]],
            'vier' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('aktion', startedBy: new Actor('sam', 'Sam'))->id;
        $this->duringAction = null;
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('sam', 'Sam'));

        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('sam');
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor($submitter, $submitter));

        self::assertNull($this->duringAction, 'Die Aktion lief nicht.');
        self::assertSame([], $this->tablesWith('sam'));
        $saved = $this->reload($id);
        self::assertSame('vier', $saved->currentStep);
        self::assertCount($submitter === 'sam' ? 1 : 2, $saved->submitters());
    }

    /** Auch wenn das Absenden den Schritt nicht verlässt. */
    public function testAnActionWithoutATransitionDoesNotWriteThePersonBack(): void
    {
        $this->define(['id' => 'bleibt', 'startStep' => 'eins', 'steps' => [
            'eins' => ['type' => 'interactive', 'action' => 'send_email', 'transitions' => [
                ['to' => 'ende', 'event' => 'weiter', 'when' => 'context["fertig"] == true'],
            ]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('bleibt', ['fertig' => false], startedBy: new Actor('sam', 'Sam'))->id;

        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('sam');
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('kim', 'Kim'));

        self::assertNull($this->duringAction, 'Die Aktion lief nicht.');
        self::assertSame([], $this->tablesWith('sam'));
        self::assertSame('eins', $this->reload($id)->currentStep);
        self::assertSame(['kim'], $this->reload($id)->submitters());
    }

    /** Der Listener läuft, wenn das Kind schon beendet ist, aber noch vor dem Eltern-Ablauf. */
    public function testAFinishedSubWorkflowDoesNotHandThePersonOver(): void
    {
        $listener = $this->createMock(ApprovalListenerInterface::class);
        $listener->expects(self::once())->method('decided')->willReturnCallback(function (): void {
            $this->eraser()->forget('sam');
        });
        $engine = (new DatabaseApprovalEngine($this->connection(), listener: $listener, cipher: $this->cipher()))->engine;
        $this->define(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'spesen', 'waitForCompletion' => true], 'transitions' => [['to' => 'danach']]],
            'danach' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $parent = $engine->start('eltern');
        $child = $this->reload((string) $this->reload($parent->id)->awaitedChildId());
        $engine->handleEvent($child->id, 'einreichen', ['betrag' => 5], actor: new Actor('sam', 'Sam'));

        $engine->reject($this->open($child), new Actor('lea', 'Lea'));

        self::assertSame([], $this->tablesWith('sam'));
        self::assertCount(1, $this->reload($parent->id)->submitters());
    }

    /** Der Aufruf wartet auf die Sperre und überschreibt nicht, was der andere gerade speichert. */
    public function testErasingWaitsForTheEngine(): void
    {
        if ($this->connection()->getDriverName() === 'sqlite') {
            self::markTestSkipped('SQLite lässt nur eine schreibende Transaktion zu; dort gibt es diesen Ablauf nicht.');
        }
        $this->define(['id' => 'kurz', 'startStep' => 'a', 'steps' => [
            'a' => ['type' => 'interactive', 'transitions' => [['to' => 'b', 'event' => 'weiter']]],
            'b' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('kurz', startedBy: new Actor('sam', 'Sam'))->id;
        $db = $this->connection();
        $db->beginTransaction();
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('kim', 'Kim'));

        $results = $this->workers([['forget', 'sam', [$id]]], static fn () => $db->commit());

        self::assertSame([['ok']], $results);
        self::assertSame(['kim'], $this->reload($id)->submitters());
        self::assertSame([], $this->tablesWith('sam'));
    }

    /** In einer Transaktion des Hosts legt auf MariaDB und MySQL das erste Lesen den Stand fest. */
    public function testInATransactionOfTheHostItSeesTheNewestState(): void
    {
        if ($this->connection()->getDriverName() === 'sqlite') {
            self::markTestSkipped('SQLite lässt nur eine schreibende Transaktion zu; dort gibt es diesen Ablauf nicht.');
        }
        $other = new DatabaseApprovalEngine($this->newConnection(), cipher: $this->cipher());
        $db = $this->connection();
        $db->beginTransaction();
        $db->table('wf_instance')->count();
        $other->engine->start('spesen', startedBy: new Actor('sam', 'Sam'));

        self::assertSame(1, $this->eraser()->forget('sam')->started);
        $db->commit();

        self::assertSame([], $this->tablesWith('sam'));
    }

    /** Erst während der automatischen Aktion nach dem Absenden: Die Einreichung ist schon gespeichert. */
    public function testAnAutomaticActionDoesNotWriteThePersonBack(): void
    {
        $this->define(['id' => 'danach', 'startStep' => 'eins', 'steps' => [
            'eins' => ['type' => 'interactive', 'transitions' => [['to' => 'mail', 'event' => 'weiter']]],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'zwei']]],
            'zwei' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('danach')->id;

        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('sam');
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('sam', 'Sam'));

        self::assertSame([], $this->tablesWith('sam'));
        self::assertCount(1, $this->reload($id)->submitters());
    }

    /** Endet ein Unter-Ablauf, bekommt der Eltern-Ablauf dessen Einreichende. */
    public function testASubWorkflowDoesNotBringThePersonBack(): void
    {
        $this->define(['id' => 'kind', 'startStep' => 'eins', 'steps' => [
            'eins' => ['type' => 'interactive', 'transitions' => [['to' => 'mail', 'event' => 'weiter']]],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]);
        $this->define(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'danach']]],
            'danach' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $parent = $this->h->engine->start('eltern', startedBy: new Actor('sam', 'Sam'));

        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('sam');
        $this->h->engine->handleEvent((string) $this->reload($parent->id)->awaitedChildId(), 'weiter', actor: new Actor('sam', 'Sam'));

        self::assertSame([], $this->tablesWith('sam'));
        self::assertSame('danach', $this->reload($parent->id)->currentStep);
        self::assertCount(1, $this->reload($parent->id)->submitters());
    }

    /** Erst die nächste Aktion des Eltern-Ablaufs läuft: Die übernommenen Einreichenden sind schon gespeichert. */
    public function testAnActionAfterASubWorkflowDoesNotBringThePersonBack(): void
    {
        $this->define(['id' => 'kind', 'startStep' => 'eins', 'steps' => [
            'eins' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $this->define(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'mail']]],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'danach']]],
            'danach' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $parent = $this->h->engine->start('eltern');

        $this->duringAction = fn (): ErasureReport => $this->eraser()->forget('sam');
        $this->h->engine->handleEvent((string) $this->reload($parent->id)->awaitedChildId(), 'weiter', actor: new Actor('sam', 'Sam'));

        self::assertNull($this->duringAction, 'Die Aktion lief nicht.');
        self::assertSame([], $this->tablesWith('sam'));
        self::assertSame('danach', $this->reload($parent->id)->currentStep);
        self::assertCount(1, $this->reload($parent->id)->submitters());
    }

    /** Mit echten Prozessen: Andere senden ab, während die Person entfernt wird. */
    public function testErasingWhileOthersSubmit(): void
    {
        $form = static fn (string $to): array => ['type' => 'interactive', 'transitions' => [['to' => $to, 'event' => 'weiter']]];
        $this->define(['id' => 'viele', 'startStep' => 'a', 'steps' => ['a' => $form('b'), 'b' => $form('c'), 'c' => $form('ende'), 'ende' => []]]);
        $ids = [];
        for ($i = 0; $i < 40; ++$i) {
            $ids[] = $id = $this->h->engine->start('viele', startedBy: new Actor('sam', 'Sam'))->id;
            $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('sam', 'Sam'));
        }

        $report = null;
        $results = $this->workers([['submit', 'kim', $ids]], function () use (&$report): void {
            $report = $this->eraser()->forget('sam');
        });

        self::assertSame([array_fill(0, 40, 'ok')], $results);
        self::assertInstanceOf(ErasureReport::class, $report);
        self::assertSame([40, 40], [$report->started, $report->submitted]);
        self::assertSame([], $this->tablesWith('sam'));
        foreach ($ids as $id) {
            $saved = $this->reload($id);
            self::assertSame('c', $saved->currentStep, 'Der Schritt des anderen Aufrufs bleibt.');
            self::assertCount(2, $saved->submitters());
            self::assertContains('kim', $saved->submitters());
        }
    }

    /** Laravel nennt in der Meldung eines Datenbankfehlers alle Werte; hier wären es ID und Name. */
    public function testAnErrorOfTheDatabaseDoesNotNameThePerson(): void
    {
        $this->connection()->getSchemaBuilder()->drop('wf_audit');

        try {
            $this->eraser()->forget('user:geheim');
            self::fail('Ausnahme erwartet.');
        } catch (\PDOException $e) {
            self::assertStringNotContainsString('user:geheim', (string) $e);
        }
    }

    private function eraser(): ActorEraser
    {
        return new ActorEraser($this->h->workflows, $this->h->approvals, $this->h->audit, $this->h->tasks);
    }

    /** Startet, reicht ein, entscheidet (mit Kommentar) und ändert eine Datenquelle. */
    private function leaveTracesEverywhere(Actor $person, string $comment = 'Sieht gut aus'): WorkflowInstance
    {
        $this->submitted($person);

        // Entscheiden darf sie nur bei fremden Angaben.
        $foreign = $this->h->engine->start('spesen', startedBy: $person);
        $foreign = $this->h->engine->handleEvent($foreign->id, 'einreichen', ['betrag' => 5], actor: new Actor('andere', 'Andere'));
        $approval = $this->h->approvals->findApproval($this->open($foreign)) ?? self::fail('Freigabe fehlt.');
        $roles = ['lea', 'leo'];
        if (in_array($person->id, $roles, true)) {
            $this->h->engine->approve($approval->id, $person, $comment);
        } else {
            // Ohne Rolle im Test: dieselben Einträge, wie die Engine sie schreibt.
            $this->h->engine->approve($approval->id, new Actor('leo', 'Leo'), $comment);
            $this->connection()->table('wf_approval')->where('id', $approval->id)->update(['actor_id' => $person->id, 'actor_name' => $person->name]);
            $this->connection()->table('wf_audit')->where('object_id', (string) $approval->id)->update(['actor_id' => $person->id, 'actor_name' => $person->name]);
            $this->connection()->table('wf_history')->where('instance_id', $foreign->id)->where('kind', 'approved')
                ->update(['detail' => Rows::encode(['approvalId' => $approval->id, 'actorId' => $person->id])]);
        }
        $this->h->audit->record(new AuditEntry($this->h->clock->now(), $person, 'update', 'connection', 'crm', ['fields' => ['name']]));

        $task = $this->h->tasks->tasksOf($this->h->engine->start('eintritt')->id)[0];
        self::assertTrue($this->h->tasks->complete($task->done($person, $comment, $this->h->clock->now())));

        return $foreign;
    }

    private function submitted(Actor $person): WorkflowInstance
    {
        $instance = $this->h->engine->start('spesen', startedBy: $person);

        return $this->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => 5], actor: $person);
    }

    private function open(WorkflowInstance $instance): int
    {
        foreach ($this->h->approvals->approvalsOf($instance->id) as $approval) {
            if ($approval->isOpen()) {
                return $approval->id;
            }
        }
        self::fail('Keine offene Freigabe.');
    }

    /**
     * Tabellen, in denen der Text steht: als ganzer Wert oder irgendwo in einem Text oder JSON.
     *
     * @return list<string>
     */
    private function tablesWith(string $needle): array
    {
        $found = [];
        foreach ($this->dump() as $table => $rows) {
            array_walk_recursive($rows, static function (mixed $value, string|int $key) use ($needle, $table, &$found): void {
                if (str_contains((string) $key, $needle) || (is_scalar($value) && str_contains((string) $value, $needle))) {
                    $found[$table] = true;
                }
            });
        }

        return array_keys($found);
    }

    /**
     * Alle Zeilen aller Tabellen, JSON aufgelöst und Verschlüsseltes geöffnet: Auch darin darf die
     * Person nicht mehr stehen.
     *
     * @return array<string, list<array<string, mixed>>>
     */
    private function dump(): array
    {
        $dump = [];
        foreach ($this->connection()->getSchemaBuilder()->getTableListing($this->connection()->getSchemaBuilder()->getCurrentSchemaName(), schemaQualified: false) as $table) {
            $dump[$table] = array_map(fn (array $row): array => $this->readableRow($table, $row), Rows::all($this->connection()->table($table)->get()));
        }
        ksort($dump);

        return $dump;
    }

    /**
     * @param array<string, mixed> $row
     *
     * @return array<string, mixed>
     */
    private function readableRow(string $table, array $row): array
    {
        $id = match ($table) {
            'wf_history' => Rows::text($row, 'instance_id'),
            'wf_audit' => Rows::text($row, 'object_type') . ':' . Rows::text($row, 'object_id'),
            'wf_instance' => Rows::text($row, 'id'),
            'wf_approval', 'wf_task' => (string) Rows::int($row, 'id'),
            default => '',
        };
        foreach ($row as $column => $value) {
            $row[$column] = $this->readable($value, new ContentPurpose(substr($table, 3), $column, $id));
        }

        return $row;
    }

    private function readable(mixed $value, ContentPurpose $purpose): mixed
    {
        if (is_string($value) && str_starts_with($value, 'wf-sealed:1:')) {
            $value = $this->cipher()?->open(substr($value, strlen('wf-sealed:1:')), $purpose);
        }
        $decoded = is_string($value) ? json_decode($value, true) : $value;

        return is_array($decoded) ? array_map(fn (mixed $v): mixed => $this->readable($v, $purpose), $decoded) : $value;
    }

    /**
     * @param array<string, mixed> $definition
     */
    private function define(array $definition): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray($definition), DefinitionStatus::Active);
    }

    private function reload(string $id): WorkflowInstance
    {
        return $this->h->workflows->findInstance($id) ?? self::fail('Durchlauf fehlt.');
    }
}
