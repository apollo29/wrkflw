<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;

/** Lässt sich die Bedingung eines Übergangs nicht auswerten, endet der Durchlauf als fehlgeschlagen. */
final class TransitionFailureTest extends TestCase
{
    private const string REASON = "Schritt 'a': Die Bedingung für den Übergang nach 'b' lässt sich nicht auswerten (TypeError).";

    private EngineHarness $h;

    private int $runs = 0;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->actions->register('zaehlen', new readonly class (function (): void {
            ++$this->runs;
        }) implements ActionInterface {
            public function __construct(private \Closure $count)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                ($this->count)();

                return ActionResult::of([]);
            }
        });
        $this->h->define(['id' => 'w', 'startStep' => 'a', 'steps' => [
            'a' => ['action' => 'zaehlen', 'transitions' => [['to' => 'b', 'when' => "context['betrag'] + 1 > 5"], ['to' => 'ende']]],
            'b' => [],
            'ende' => [],
        ]]);
    }

    public function testTheInstanceFailsWithAReasonWithoutData(): void
    {
        $instance = $this->h->engine->start('w', ['betrag' => 'vertraulich']);

        $saved = $this->h->reload($instance->id);
        self::assertSame([InstanceStatus::Failed, 'a', null, self::REASON], [$saved->status, $saved->currentStep, $saved->wakeAt, $saved->lastError]);
        $errors = array_values(array_filter($this->h->repo->findHistory($instance->id), static fn ($e): bool => $e->kind === HistoryKind::Error));
        self::assertSame([['message' => self::REASON]], array_column($errors, 'detail'));
    }

    public function testTheRunnerDoesNotRepeatIt(): void
    {
        $id = $this->h->engine->start('w', ['betrag' => 'vertraulich'])->id;
        $runner = new WorkflowRunner($this->h->engine, $this->h->repo, new InMemoryTriggerLock(), $this->h->clock);

        $this->h->clock->advance('+1 day');
        $stats = $runner->tick();

        self::assertSame([0, 0, 1], [$stats->woken, $stats->errors, $this->runs]);
        self::assertSame(InstanceStatus::Failed, $this->h->reload($id)->status);
    }

    /** Dasselbe gilt für einen laufenden Durchlauf, den der Hintergrundlauf übernimmt. */
    public function testTheRunnerEndsARunningInstance(): void
    {
        $this->h->repo->saveInstance(new WorkflowInstance('00000000-0000-4000-8000-000000000001', 'w', 1, 'a', InstanceStatus::Running, ['betrag' => 'x']));
        $runner = new WorkflowRunner($this->h->engine, $this->h->repo, new InMemoryTriggerLock(), $this->h->clock);

        $this->h->clock->advance('+1 hour');
        $runner->tick();

        self::assertSame(self::REASON, $this->h->reload('00000000-0000-4000-8000-000000000001')->lastError);
    }

    public function testItCanBeResumedOnceTheDataFits(): void
    {
        $id = $this->h->engine->start('w', ['betrag' => 'vertraulich'])->id;
        $instance = $this->h->reload($id);
        $instance->context['betrag'] = 10;
        $this->h->repo->saveInstance($instance);

        $instance = $this->h->engine->resume($id);

        self::assertSame([InstanceStatus::Completed, 'b', null, 2], [$instance->status, $instance->currentStep, $instance->lastError, $this->runs]);
    }

    public function testItCanBeCancelled(): void
    {
        $id = $this->h->engine->start('w', ['betrag' => 'vertraulich'])->id;

        self::assertSame(InstanceStatus::Cancelled, $this->h->engine->cancel($id)->status);
    }

    public function testAWaitingParentGoesOn(): void
    {
        $this->h->define(['id' => 'eltern', 'startStep' => 'starten', 'steps' => [
            'starten' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'w', 'waitForCompletion' => true, 'inputs' => ['betrag' => 'vertraulich']], 'transitions' => [
                ['to' => 'danach', 'when' => "context['subWorkflow']['status'] == 'failed'"],
                ['to' => 'ende'],
            ]],
            'danach' => [],
            'ende' => [],
        ]], validate: false);

        $parent = $this->h->engine->start('eltern', ['betrag' => 'vertraulich']);

        self::assertSame([InstanceStatus::Completed, 'danach'], [$parent->status, $parent->currentStep]);
    }

    public function testATimerStepFailsTheSameWay(): void
    {
        $this->h->define(['id' => 't', 'startStep' => 'a', 'steps' => [
            'a' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'b', 'when' => "context['betrag'] + 1 > 5"]]],
            'b' => [],
        ]]);
        $id = $this->h->engine->start('t', ['betrag' => 'x'])->id;

        $this->h->clock->advance('+1 minute');
        $this->h->engine->advance($this->h->reload($id));

        self::assertSame([InstanceStatus::Failed, self::REASON], [$this->h->reload($id)->status, $this->h->reload($id)->lastError]);
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function expressions(): iterable
    {
        yield 'Muster aus den Daten' => ["'x' matches context['betrag']", 'SyntaxError'];
        yield 'falscher Typ' => ["context['betrag'] * 2 > 1", 'TypeError'];
        yield 'Funktion mit falschem Wert' => ["days(context['betrag']) > 1", ''];
    }

    /** An einem Formular steht der Durchlauf danach unverändert da; auch dort nennt die Meldung keine Daten. */
    #[DataProvider('expressions')]
    public function testTheMessageNeverContainsData(string $when, string $class): void
    {
        $this->h->define(['id' => 'f', 'startStep' => 'a', 'steps' => [
            'a' => ['type' => 'interactive', 'transitions' => [['to' => 'b', 'event' => 'weiter', 'when' => $when]]],
            'b' => [],
        ]]);
        $id = $this->h->engine->start('f', ['betrag' => 'vertraulich'])->id;

        try {
            $this->h->engine->handleEvent($id, 'weiter');
            self::fail('Ausgewertet.');
        } catch (ExpressionException $e) {
            self::assertSame("Schritt 'a': Die Bedingung für den Übergang nach 'b' lässt sich nicht auswerten" . ($class === '' ? '' : " ({$class})") . '.', $e->getMessage());
        }
        self::assertSame(InstanceStatus::WaitingEvent, $this->h->reload($id)->status);
    }
}
