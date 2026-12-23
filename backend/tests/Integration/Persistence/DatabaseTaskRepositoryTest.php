<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\SubjectMover;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\OpenTask;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;
use WorkflowEngine\Task\TaskState;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\SodiumContentCipher;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/** Ablage der Aufgaben (#107, ADR 26). */
final class DatabaseTaskRepositoryTest extends IntegrationTestCase
{
    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());
        $this->h->workflows->save(DefinitionParser::fromArray(TaskDefinitions::eintritt()), DefinitionStatus::Active);
    }

    public function testRoundTrip(): void
    {
        $id = $this->start();
        $task = $this->tasks($id)[0];
        self::assertSame([1, 1, 'konto', 'Konto anlegen', 'it'], [$task->round, $task->position, $task->key, $task->title, $task->role]);
        self::assertEquals($this->h->clock->now()->modify('+3 days'), $task->dueAt);
        self::assertNull($this->h->tasks->findTask(999));

        $done = $task->done(new Actor('ida', 'Ida Ö.'), "Zeile 1\nZeile 2 ✓", $this->h->clock->now());
        self::assertTrue($this->h->tasks->complete($done));
        self::assertEquals($done, $this->h->tasks->findTask($task->id));
        self::assertFalse($this->h->tasks->complete($done), 'nur einmal');
    }

    /** Älteste Frist zuerst, ohne Frist am Schluss, über die Seitengrenze hinweg; der Stand stimmt je Zeile. */
    public function testOpenForSortsPagesAndCounts(): void
    {
        $a = $this->start();
        $this->h->clock->advance('+1 minute');
        $b = $this->start();
        $this->complete($a, 0, 'ida');
        $list = fn (int $limit = 50, int $offset = 0): array => array_map(
            static fn (OpenTask $o): string => "{$o->task->key} {$o->progress->done}/{$o->progress->total} " . ($o->task->instanceId === $a ? 'a' : 'b'),
            $this->h->tasks->openFor(['it', 'empfang'], $limit, $offset),
        );
        $all = ['laptop 1/3 a', 'laptop 0/3 b', 'konto 0/3 b', 'schluessel 1/3 a', 'schluessel 0/3 b'];
        self::assertSame($all, $list());
        self::assertSame($all, [...$list(2), ...$list(2, 2), ...$list(2, 4)]);
        self::assertSame([], $list(2, 5));
        self::assertSame(5, $this->h->tasks->countOpenFor(['it', 'empfang']));
        self::assertSame([], $this->h->tasks->openFor(['IT']), 'Rollen vergleicht die Engine genau');
        self::assertSame(0, $this->h->tasks->countOpenFor([]));
        self::assertEquals([$a => new TaskProgress('vorbereiten', 1, 1, 3), $b => new TaskProgress('vorbereiten', 1, 0, 3)], $this->h->tasks->progressOf([$a, $b, 'fehlt']));
    }

    /** Schrittnamen und Schlüssel, die sich nur in der Schreibweise unterscheiden, kommen sich nicht in die Quere. */
    public function testNamesThatDifferOnlyInCase(): void
    {
        $step = static fn (string $to): array => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it'], ['key' => 'K', 'title' => 'T', 'role' => 'it']], 'transitions' => [['to' => $to]]];
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'x', 'startStep' => 'schritt', 'steps' => ['schritt' => $step('Schritt'), 'Schritt' => $step('ende'), 'ende' => []]]), DefinitionStatus::Active);
        $id = $this->h->engine->start('x')->id;
        $this->complete($id, 0, 'ida');
        $this->complete($id, 1, 'ida');

        self::assertSame('Schritt', $this->h->workflows->findInstance($id)?->currentStep);
        self::assertSame(['k 1', 'K 1', 'k 2', 'K 2'], array_map(static fn (Task $t): string => "{$t->key} {$t->round}", $this->tasks($id)));
    }

    public function testATransactionOfTheHostKeepsAllOrNothing(): void
    {
        $id = $this->start();
        try {
            $this->connection()->transaction(function () use ($id): never {
                foreach (['ida', 'eva', 'ida'] as $i => $person) {
                    $this->complete($id, $i, $person);
                }
                self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($id)?->status);
                throw new \DomainException('zurück');
            });
        } catch (\DomainException) {
        }
        self::assertSame([InstanceStatus::WaitingEvent, 3], [$this->h->workflows->findInstance($id)?->status, $this->h->tasks->countOpenFor(['it', 'empfang'])]);
        self::assertSame(0, $this->connection()->table('wf_audit')->count());
    }

    /** Fortsetzen (ADR 25) an einem Aufgaben-Schritt: Er scheiterte, weil die Aufgaben nicht eingerichtet waren. */
    public function testResumeAtATaskStepOpensTheTasks(): void
    {
        $without = new DatabaseApprovalEngine($this->connection(), withTasks: false);
        $id = $without->engine->start('eintritt')->id;
        self::assertSame(InstanceStatus::Failed, $this->h->workflows->findInstance($id)?->status);

        $this->h->engine->resume($id, new Actor('admin', 'Admin'));
        self::assertSame(InstanceStatus::WaitingEvent, $this->h->workflows->findInstance($id)->status);
        self::assertCount(3, $this->tasks($id));
        foreach (['ida', 'eva', 'ida'] as $i => $person) {
            $this->complete($id, $i, $person);
        }
        self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($id)?->status);
    }

    /** Umhängen (ADR 24): Die Aufgaben hängen am Durchlauf und nennen sofort das neue Subjekt. */
    public function testMovingTheSubjectKeepsTheTasks(): void
    {
        $id = $this->start('7');
        $this->complete($id, 0, 'ida');
        (new SubjectMover($this->h->workflows))->move('person', '7', 'person', '8');

        self::assertSame(['8', '8'], array_map(static fn (OpenTask $o): ?string => $o->subjectId, $this->h->tasks->openFor(['it', 'empfang'])));
        $this->complete($id, 1, 'eva');
        $this->complete($id, 2, 'ivo');
        self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($id)?->status);
    }

    public function testErasingTheSubjectClosesTasksAndClearsComments(): void
    {
        $cipher = new SodiumContentCipher();
        $this->h = new DatabaseApprovalEngine($this->connection(), cipher: $cipher);
        $id = $this->start('7');
        $other = $this->start('8');
        $this->complete($id, 0, 'ida', 'GEHEIM');
        $this->complete($other, 0, 'ida', 'bleibt');

        $report = (new SubjectEraser($this->h->workflows, $this->h->approvals, $this->h->audit, $this->h->tasks))->erase('person', '7', 'gelöscht');

        self::assertSame([1, 1, 2, 1], [$report->instances, $report->cancelled, $report->tasks, $report->comments]);
        self::assertSame([TaskState::Done, TaskState::Skipped, TaskState::Skipped], array_map(static fn (Task $t): TaskState => $t->state, $this->tasks($id)));
        self::assertNull($this->tasks($id)[0]->comment);
        self::assertSame('bleibt', $this->tasks($other)[0]->comment);
        $detail = array_values(array_filter($this->h->workflows->findHistory($id), static fn ($e): bool => $e->kind === HistoryKind::TaskDone))[0]->detail;
        self::assertSame(['konto', 1, 3], [$detail['task'] ?? null, $detail['done'] ?? null, $detail['total'] ?? null], 'Nachweis ohne Inhalt bleibt');
    }

    /** Eine verwandte, wartende Zeile: Der Unter-Ablauf mit Aufgaben gehört zum Eltern-Ablauf des Subjekts. */
    public function testErasingClosesTheTasksOfAnAwaitedChildOfAnotherSubject(): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'eintritt', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $child = (string) $this->h->engine->start('eltern', [], 'person', '7')->awaitedChildId();
        $this->connection()->table('wf_instance')->where('id', $child)->update(['subject_id' => '8']);

        (new SubjectEraser($this->h->workflows, $this->h->approvals, $this->h->audit, $this->h->tasks))->erase('person', '7', 'gelöscht');

        self::assertSame(0, $this->h->tasks->countOpenFor(['it', 'empfang']));
        self::assertSame(InstanceStatus::Cancelled, $this->h->workflows->findInstance($child)?->status);
    }

    public function testForgettingThePersonAfterARealRun(): void
    {
        $id = $this->start();
        $this->complete($id, 0, 'ida', 'von mir');
        $eraser = new ActorEraser($this->h->workflows, $this->h->approvals, $this->h->audit, $this->h->tasks);

        $report = $eraser->forget('ida');
        self::assertSame([1, 1, 1, 1], [$report->tasks, $report->history, $report->audit, $report->comments]);
        self::assertSame(['Gelöschte Person', 'von mir'], [$this->tasks($id)[0]->actor?->name, $this->tasks($id)[0]->comment]);
        foreach (['wf_task', 'wf_history', 'wf_audit'] as $table) {
            self::assertStringNotContainsString('"ida"', json_encode(Rows::all($this->connection()->table($table)->get()), JSON_THROW_ON_ERROR | JSON_UNESCAPED_SLASHES));
        }
        self::assertTrue($eraser->forget('ida')->isEmpty());

        $this->complete($id, 1, 'eva', 'weg damit');
        self::assertSame(1, $eraser->forget('eva', clearComments: true)->tasks);
        self::assertNull($this->tasks($id)[1]->comment);
    }

    /** Ein Kommentar mit fremdem Schlüssel hält das Erledigen der übrigen nicht auf. */
    public function testAnUnreadableCommentDoesNotBlockTheOthers(): void
    {
        $this->h = new DatabaseApprovalEngine($this->connection(), cipher: new SodiumContentCipher());
        $id = $this->start();
        $this->complete($id, 0, 'ida', 'GEHEIM');
        $row = Rows::all($this->connection()->table('wf_task')->orderBy('id')->get())[0];
        self::assertStringStartsWith('wf-sealed:1:', Rows::text($row, 'comment'));
        // Ein Kommentar gilt nur an seiner eigenen Aufgabe.
        $this->connection()->table('wf_task')->where('id', $row['id'])->update(['comment' => 'wf-sealed:1:kaputt']);
        self::assertStringNotContainsString('GEHEIM', (string) $this->tasks($id)[0]->comment);
        $this->complete($id, 1, 'eva');
        $this->complete($id, 2, 'ida');
        self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($id)?->status);
    }

    public function testDeletingAnInstanceDeletesItsTasks(): void
    {
        $id = $this->start();
        $this->connection()->table('wf_instance')->where('id', $id)->delete();
        self::assertSame(0, $this->connection()->table('wf_task')->count());
    }

    /** Die Liste fragt den Stand für alle Zeilen zusammen ab. */
    public function testTheListNeedsFewQueries(): void
    {
        for ($i = 0; $i < 8; ++$i) {
            $this->start();
        }
        $db = $this->connection();
        $db->enableQueryLog();
        self::assertCount(24, $this->h->tasks->openFor(['it', 'empfang']));
        self::assertCount(3, $db->getQueryLog());
    }

    private function start(string $subject = '7'): string
    {
        return $this->h->engine->start('eintritt', [], 'person', $subject)->id;
    }

    /**
     * @return list<Task>
     */
    private function tasks(string $id): array
    {
        return $this->h->tasks->tasksOf($id);
    }

    private function complete(string $id, int $index, string $person, ?string $comment = null): void
    {
        $this->h->engine->completeTask($this->tasks($id)[$index]->id, new Actor($person, ucfirst($person)), $comment);
    }
}
