<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\TaskDeniedException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskState;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/** Schritt mit mehreren gleichzeitig offenen Aufgaben (#107, ADR 26). */
final class TaskTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define(TaskDefinitions::eintritt());
    }

    public function testAllTasksOpenTogether(): void
    {
        $instance = $this->h->engine->start('eintritt');

        self::assertSame([InstanceStatus::WaitingEvent, 'vorbereiten'], [$instance->status, $instance->currentStep]);
        $tasks = $this->h->tasks->tasksOf($instance->id);
        self::assertSame(['konto', 'schluessel', 'laptop'], array_map(static fn (Task $t): string => $t->key, $tasks));
        self::assertSame([1, 2, 3], array_map(static fn (Task $t): int => $t->position, $tasks));
        self::assertEquals($this->h->clock->now()->modify('+3 days'), $tasks[0]->dueAt);
        self::assertNull($tasks[1]->dueAt);
        self::assertSame(['opened konto,schluessel,laptop'], $this->h->taskListener->calls);
        self::assertSame(['round' => 1, 'total' => 3], $this->detail($instance->id, HistoryKind::WaitTasks));
    }

    /** In beliebiger Reihenfolge; erst die letzte bringt den Durchlauf weiter. */
    public function testTheLastTaskMovesOn(): void
    {
        $id = $this->h->engine->start('eintritt')->id;

        $this->h->engine->completeTask(3, new Actor('ida', 'Ida'), ' bestellt ');
        $instance = $this->h->engine->completeTask(1, new Actor('ivo', 'Ivo'));
        self::assertSame('vorbereiten', $instance->currentStep);
        self::assertSame([], $this->h->mailer->sent);

        $instance = $this->h->engine->completeTask(2, new Actor('eva', 'Eva'));
        self::assertSame(InstanceStatus::Completed, $instance->status);
        self::assertSame('ende', $this->h->reload($id)->currentStep);
        self::assertCount(1, $this->h->mailer->sent);
        self::assertSame(['completed laptop 1/3 vorbereiten', 'completed konto 2/3 vorbereiten', 'completed schluessel 3/3 mail'], array_slice($this->h->taskListener->calls, 1));

        $laptop = $this->h->tasks->findTask(3);
        self::assertSame([TaskState::Done, 'ida', 'bestellt'], [$laptop?->state, $laptop?->actor?->id, $laptop?->comment]);
        self::assertSame(['taskId' => 3, 'task' => 'laptop', 'role' => 'it', 'round' => 1, 'done' => 1, 'total' => 3, 'actorId' => 'ida'], $this->detail($id, HistoryKind::TaskDone));
        $entry = $this->h->audit->entries[0];
        self::assertSame(['completed', 'task', '3', 'ida'], [$entry->action, $entry->objectType, $entry->objectId, $entry->actor?->id]);
        self::assertStringNotContainsString('bestellt', serialize($this->h->audit->entries) . serialize($this->h->repo->findHistory($id)));
    }

    public function testATaskStepAtTheEndCompletes(): void
    {
        $this->h->define(['id' => 'x', 'name' => 'X', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it']]]]]);
        $this->h->engine->start('x');
        self::assertSame(InstanceStatus::Completed, $this->h->engine->completeTask(1, new Actor('ida', 'Ida'))->status);
    }

    public function testADoubleClickHasNoEffect(): void
    {
        $id = $this->h->engine->start('eintritt')->id;
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'), 'erst');
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'), 'zweit');

        self::assertSame('erst', $this->h->tasks->findTask(1)?->comment);
        self::assertCount(1, $this->h->audit->entries);
        self::assertSame('vorbereiten', $this->h->reload($id)->currentStep);

        $this->expectException(InvalidStateException::class);
        $this->h->engine->completeTask(1, new Actor('ivo', 'Ivo'));
    }

    public function testOnlyTheRoleMayComplete(): void
    {
        $this->h->engine->start('eintritt');
        $this->expectException(TaskDeniedException::class);
        $this->h->engine->completeTask(1, new Actor('eva', 'Eva'));
    }

    /** Die Host-App kann Personen ohne Rolle zulassen, nur für Aufgaben. */
    public function testTheHostMayNameSupervisors(): void
    {
        $this->h->engine->start('eintritt');
        $this->h->supervisors->ids = ['chef'];
        $this->h->engine->completeTask(1, new Actor('chef', 'Chef'));
        self::assertSame('chef', $this->h->tasks->findTask(1)?->actor?->id);
    }

    /** Kein Vier-Augen-Prinzip: Wer einreicht, darf auch erledigen. */
    public function testTheSubmitterMayComplete(): void
    {
        $raw = TaskDefinitions::eintritt();
        $raw['id'] = 'mit-formular';
        $raw['startStep'] = 'formular';
        $raw['steps']['formular'] = ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => 'vorbereiten', 'event' => 'weiter']]];
        $this->h->define($raw);
        $id = $this->h->engine->start('mit-formular', initiator: new Actor('ida', 'Ida'))->id;
        $this->h->engine->handleEvent($id, 'weiter', actor: new Actor('ida', 'Ida'));
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'));
        self::assertFalse($this->h->engine->canGoBack($this->h->reload($id)));
        self::assertTrue($this->h->tasks->findTask(1)?->isOpen() === false);
    }

    public function testUnknownAndTooLong(): void
    {
        $this->h->engine->start('eintritt');
        try {
            $this->h->engine->completeTask(1, new Actor('ida', 'Ida'), str_repeat('x', 2001));
            self::fail('Nicht gemeldet.');
        } catch (InputRejectedException $e) {
            self::assertSame(['comment'], array_keys($e->fields));
        }
        $this->expectException(NotFoundException::class);
        $this->h->engine->completeTask(99, new Actor('ida', 'Ida'));
    }

    public function testCancelClosesOpenTasksOnly(): void
    {
        $id = $this->h->engine->start('eintritt')->id;
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'));
        $this->h->engine->cancel($id);
        self::assertSame(['done', 'skipped', 'skipped'], array_map(static fn (Task $t): string => $t->state->value, $this->h->tasks->tasksOf($id)));

        $this->expectException(InvalidStateException::class);
        $this->h->engine->completeTask(2, new Actor('eva', 'Eva'));
    }

    /** Erreicht der Durchlauf den Schritt nochmals, beginnt eine neue Runde; die alte bleibt stehen, zählt aber nicht. */
    public function testReachingTheStepAgainStartsANewRound(): void
    {
        $form = ['type' => 'interactive', 'transitions' => [['to' => 'vorbereiten', 'event' => 'nochmals'], ['to' => 'ende', 'event' => 'fertig']]];
        $this->h->define(TaskDefinitions::eintritt(['pruefen' => $form], ['tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it'], ['key' => 'l', 'title' => 'U', 'role' => 'it']]]), 2);
        $id = $this->h->engine->start('eintritt')->id;
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'));
        $this->h->engine->completeTask(2, new Actor('ida', 'Ida'));
        $this->h->engine->handleEvent($id, 'nochmals');

        self::assertSame([1, 1, 2, 2], array_map(static fn (Task $t): int => $t->round, $this->h->tasks->tasksOf($id)));
        $progress = $this->h->tasks->progressOf([$id])[$id];
        self::assertSame([0, 2, 2], [$progress->done, $progress->total, $progress->round]);
        $this->h->engine->completeTask(3, new Actor('ida', 'Ida'));
        self::assertSame('vorbereiten', $this->h->reload($id)->currentStep);
        self::assertSame('pruefen', $this->h->engine->completeTask(4, new Actor('ida', 'Ida'))->currentStep);
    }

    public function testTheParentWakesAfterTheLastTask(): void
    {
        $this->h->define(['id' => 'kind', 'name' => 'K', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it']]]]]);
        $this->h->define(['id' => 'eltern', 'name' => 'E', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('eltern')->id;
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'));
        self::assertSame(InstanceStatus::Completed, $this->h->reload($id)->status);
    }

    public function testABrokenListenerDoesNotStopTheRun(): void
    {
        $this->h->taskListener->broken = true;
        $id = $this->h->engine->start('eintritt')->id;
        $this->h->engine->completeTask(1, new Actor('ida', 'Ida'));
        self::assertSame(InstanceStatus::WaitingEvent, $this->h->reload($id)->status);
        self::assertStringNotContainsString('geheim', serialize($this->h->repo->findHistory($id)));
        self::assertSame(['message' => 'Benachrichtigung zu einer Aufgabe fehlgeschlagen.'], $this->detail($id, HistoryKind::Error));
    }

    public function testWithoutTheGateTheRunFailsClearly(): void
    {
        $h = new EngineHarness(withTasks: false);
        $h->define(TaskDefinitions::eintritt());
        $instance = $h->engine->start('eintritt');
        self::assertSame(InstanceStatus::Failed, $instance->status);
        self::assertStringContainsString('Aufgaben sind in dieser Anwendung nicht eingerichtet', (string) $instance->lastError);

        $this->expectException(InvalidStateException::class);
        $h->engine->completeTask(1, new Actor('ida', 'Ida'));
    }

    /** An einem Aufgaben-Schritt gibt es keine Ereignisse und kein Zurück. */
    public function testEventsAreRefused(): void
    {
        $id = $this->h->engine->start('eintritt')->id;
        $this->expectException(InvalidStateException::class);
        $this->h->engine->handleEvent($id, 'weiter');
    }

    /** Fortsetzen (ADR 25): Scheitert die Aktion nach den Aufgaben, bleiben die Aufgaben erledigt. */
    public function testResumeAfterTheTasksKeepsThem(): void
    {
        $raw = TaskDefinitions::eintritt(['mail' => ['action' => 'write_data', 'config' => ['model' => 'gibt-es-nicht', 'operation' => 'create', 'values' => []], 'transitions' => [['to' => 'ende']]]]);
        $this->h->define($raw, 2, validate: false);
        $id = $this->h->engine->start('eintritt')->id;
        foreach ([[1, 'ida'], [2, 'eva'], [3, 'ida']] as [$task, $person]) {
            $this->h->engine->completeTask($task, new Actor($person, $person));
        }
        self::assertSame(InstanceStatus::Failed, $this->h->reload($id)->status);
        $this->h->engine->resume($id, new Actor('admin', 'Admin'));
        self::assertCount(3, $this->h->tasks->tasksOf($id));
        self::assertSame('mail', $this->h->reload($id)->currentStep);
    }

    /**
     * @return array<string, mixed>
     */
    private function detail(string $id, HistoryKind $kind): array
    {
        foreach ($this->h->repo->findHistory($id) as $entry) {
            if ($entry->kind === $kind) {
                return $entry->detail;
            }
        }
        self::fail("Kein Verlaufseintrag {$kind->value}.");
    }
}
