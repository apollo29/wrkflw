<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\PermanentFailureInterface;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\EngineHarness;

/** Einen fehlgeschlagenen Durchlauf fortsetzen oder abbrechen (#17, ADR 25). */
final class ResumeTest extends TestCase
{
    private EngineHarness $h;

    /** @var list<string> Schritte, deren Aktion lief */
    private array $ran = [];

    private bool $broken = true;

    private bool $permanent = true;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->actions->register('arbeit', new readonly class (function (Step $step): void {
            $this->ran[] = $step->name;
            if ($this->broken && $step->name === 'zwei') {
                throw $this->permanent
                    ? new class ('kaputt') extends \RuntimeException implements PermanentFailureInterface {}
                : new \RuntimeException('kaputt');
            }
        }) implements ActionInterface {
            public function __construct(private \Closure $run)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                ($this->run)($step);

                return ActionResult::of([$step->name => 'fertig']);
            }
        });
        $steps = [
            'eins' => ['action' => 'arbeit', 'transitions' => [['to' => 'zwei']]],
            'zwei' => ['action' => 'arbeit', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ];
        $this->h->define(['id' => 'arbeit', 'startStep' => 'eins', 'steps' => $steps], validate: false);
        $this->h->define(['id' => 'kind', 'startStep' => 'warten', 'steps' => [
            'warten' => ['type' => 'interactive', 'transitions' => [['to' => 'zwei', 'event' => 'weiter']]],
        ] + $steps], validate: false);
        $this->h->define(['id' => 'eltern', 'startStep' => 'starten', 'steps' => [
            'starten' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'danach']]],
            'danach' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]], validate: false);
    }

    public function testItGoesOnAtTheSameStepWithTheSameContext(): void
    {
        $failed = $this->h->engine->start('arbeit', ['a' => 'b']);
        self::assertSame(InstanceStatus::Failed, $failed->status);
        $this->broken = false;

        $instance = $this->h->engine->resume($failed->id, new Actor('user:7', 'Alex'));

        self::assertSame(InstanceStatus::Completed, $instance->status);
        self::assertSame(['eins', 'zwei', 'zwei'], $this->ran);
        self::assertSame(['a' => 'b', 'eins' => 'fertig', 'zwei' => 'fertig'], $instance->publicContext());
        self::assertNull($this->h->reload($failed->id)->lastError);
        $resumed = array_values(array_filter($this->h->repo->findHistory($failed->id), static fn ($e): bool => $e->kind === HistoryKind::Resumed));
        self::assertCount(1, $resumed);
        self::assertSame(['zwei', ['actorId' => 'user:7']], [$resumed[0]->step, $resumed[0]->detail]);
    }

    public function testItGetsAFreshNumberOfAttempts(): void
    {
        $this->permanent = false;
        $id = $this->h->engine->start('arbeit')->id;
        for ($i = 0; $i < 10 && !$this->h->reload($id)->isFinished(); ++$i) {
            $this->h->clock->advance('+1 day');
            $this->h->engine->advance($this->h->reload($id));
        }
        self::assertSame(InstanceStatus::Failed, $this->h->reload($id)->status);

        $instance = $this->h->engine->resume($id);

        self::assertSame([InstanceStatus::WaitingTimer, 1], [$instance->status, $instance->attempts]);
        self::assertSame([], self::resumedDetail($this->h, $id));
    }

    public function testOnlyAFailedInstanceCanBeResumed(): void
    {
        $waiting = $this->h->engine->start('kind')->id;
        $cancelled = $this->h->engine->start('kind')->id;
        $this->h->engine->cancel($cancelled);
        $erased = $this->h->engine->start('arbeit')->id;
        $instance = $this->h->reload($erased);
        $instance->context = [ContextKeys::ERASED => ['children' => []]];
        $this->h->repo->saveInstance($instance);
        $this->broken = false;
        $completed = $this->h->engine->start('arbeit')->id;

        foreach ([$waiting, $cancelled, $erased, $completed] as $id) {
            $before = $this->h->reload($id);
            try {
                $this->h->engine->resume($id);
                self::fail('Fortgesetzt.');
            } catch (InvalidStateException) {
                self::assertEquals($before, $this->h->reload($id));
                self::assertNotContains('resumed', $this->h->repo->historyKinds($id));
            }
        }
        try {
            $this->h->engine->cancel($erased);
            self::fail('Ein geleerter Durchlauf bleibt, wie er ist.');
        } catch (InvalidStateException) {
            self::assertSame(InstanceStatus::Failed, $this->h->reload($erased)->status);
        }

        $this->expectException(NotFoundException::class);
        $this->h->engine->resume('fehlt');
    }

    public function testAMissingDefinitionIsReportedBeforeAnythingChanges(): void
    {
        $failed = new WorkflowInstance('f', 'weg', 1, 'a', InstanceStatus::Failed, lastError: 'kaputt', attempts: 3);
        $this->h->repo->saveInstance($failed);

        try {
            $this->h->engine->resume('f');
            self::fail('Ohne Definition fortgesetzt.');
        } catch (InvalidStateException) {
            self::assertEquals($failed, $this->h->reload('f'));
            self::assertSame([], $this->h->repo->findHistory('f'));
        }
    }

    /** Ausgeschaltet heisst: keine neuen Starts. Was läuft, läuft weiter, auch nach dem Fortsetzen. */
    public function testItWorksWhileTheWorkflowIsSwitchedOff(): void
    {
        $id = $this->h->engine->start('arbeit')->id;
        $this->h->repo->save($this->h->repo->findDefinition('arbeit', 1), DefinitionStatus::Inactive);
        $this->broken = false;

        self::assertSame(InstanceStatus::Completed, $this->h->engine->resume($id)->status);
    }

    public function testAParentThatTookTheFailureHearsNothingMore(): void
    {
        foreach (['fortsetzen', 'abbrechen'] as $what) {
            $this->broken = true;
            [$parent, $child] = $this->family();
            $this->h->engine->handleEvent($child, 'weiter');
            $before = $this->h->reload($parent);
            self::assertSame(['danach', 'failed'], [$before->currentStep, self::childStatus($before)]);
            $history = $this->h->repo->historyKinds($parent);
            $this->broken = false;

            $instance = $what === 'fortsetzen' ? $this->h->engine->resume($child) : $this->h->engine->cancel($child);

            self::assertSame($what === 'fortsetzen' ? InstanceStatus::Completed : InstanceStatus::Cancelled, $instance->status);
            self::assertEquals($before, $this->h->reload($parent), $what);
            self::assertSame($history, $this->h->repo->historyKinds($parent));
        }
    }

    /** Ging die Rückgabe verloren, wartet der Eltern-Ablauf noch und erhält den neuen Ausgang. */
    public function testAParentStillWaitingGetsTheOutcomeAfterResuming(): void
    {
        [$parent, $child] = $this->family();
        $this->failSilently($child);
        self::assertSame($child, $this->h->reload($parent)->awaitedChildId());
        $this->broken = false;

        $this->h->engine->resume($child);

        $after = $this->h->reload($parent);
        self::assertSame(['danach', 'completed'], [$after->currentStep, self::childStatus($after)]);
        self::assertCount(1, array_keys($this->h->repo->historyKinds($parent), 'subworkflow_done', true));
    }

    public function testCancellingAFailedChildWakesAWaitingParentOnce(): void
    {
        [$parent, $child] = $this->family();
        $this->failSilently($child);

        $this->h->engine->cancel($child);
        self::assertFalse($this->h->engine->wakeParent($parent));

        self::assertSame('cancelled', self::childStatus($this->h->reload($parent)));
        self::assertCount(1, array_keys($this->h->repo->historyKinds($parent), 'subworkflow_done', true));
    }

    /** Während der Eltern-Ablauf geweckt wird, kann das Kind schon fortgesetzt sein: dann wartet er weiter. */
    public function testAResumedChildIsNotHandedOverAsFinished(): void
    {
        [$parent, $child] = $this->family();
        $this->failSilently($child);
        $running = $this->h->reload($child);
        $running->status = InstanceStatus::Running;
        $this->h->repo->saveInstance($running);

        self::assertFalse($this->h->engine->wakeParent($parent));
        self::assertSame($child, $this->h->reload($parent)->awaitedChildId());
    }

    /** Scheitert ein Eltern-Ablauf nach dem Ende seines Unter-Ablaufs, startet das Fortsetzen keinen zweiten. */
    public function testResumingAParentStartsNoSecondChild(): void
    {
        $this->broken = false;
        $this->h->define(['id' => 'sackgasse', 'startStep' => 'starten', 'steps' => [
            'starten' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende', 'event' => 'nie']]],
            'ende' => [],
        ]], validate: false);
        $parent = $this->h->engine->start('sackgasse')->id;
        $this->h->engine->handleEvent((string) $this->h->reload($parent)->awaitedChildId(), 'weiter');
        self::assertSame(InstanceStatus::Failed, $this->h->reload($parent)->status);
        $count = count($this->h->repo->allInstances());

        $this->h->engine->resume($parent);

        self::assertCount($count, $this->h->repo->allInstances());
    }

    /**
     * @return array{string, string} Eltern-Ablauf und Kind, auf das er wartet
     */
    private function family(): array
    {
        $parent = $this->h->engine->start('eltern');

        return [$parent->id, (string) $parent->awaitedChildId()];
    }

    /** Wie ein Absturz zwischen dem Fehlschlag und der Rückgabe an den Eltern-Ablauf. */
    private function failSilently(string $id): void
    {
        $child = $this->h->reload($id);
        $child->currentStep = 'zwei';
        $child->status = InstanceStatus::Failed;
        $child->lastError = 'kaputt';
        $this->h->repo->saveInstance($child);
    }

    private static function childStatus(WorkflowInstance $parent): mixed
    {
        $sub = $parent->context['subWorkflow'] ?? null;

        return is_array($sub) ? $sub['status'] ?? null : null;
    }

    /**
     * @return array<string, mixed>|null
     */
    private static function resumedDetail(EngineHarness $h, string $id): ?array
    {
        foreach ($h->repo->findHistory($id) as $entry) {
            if ($entry->kind === HistoryKind::Resumed) {
                return $entry->detail;
            }
        }

        return null;
    }
}
