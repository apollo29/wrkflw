<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Trigger\TriggerStart;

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

    public function testTheInstanceFailsWithItsReason(): void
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

    /** Trifft es einen Schritt nach dem Formular, ist das Ereignis verarbeitet und der Durchlauf fehlgeschlagen. */
    public function testAStepAfterAFormFails(): void
    {
        $this->h->define(['id' => 'n', 'startStep' => 'form', 'steps' => [
            'form' => ['type' => 'interactive', 'transitions' => [['to' => 'a', 'event' => 'weiter']]],
            'a' => ['transitions' => [['to' => 'b', 'when' => "context['betrag'] + 1 > 5"]]],
            'b' => [],
        ]]);
        $id = $this->h->engine->start('n', ['betrag' => 'vertraulich'])->id;

        $instance = $this->h->engine->handleEvent($id, 'weiter');

        self::assertSame([InstanceStatus::Failed, 'a', self::REASON], [$instance->status, $instance->currentStep, $instance->lastError]);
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

    /** Ein Trigger hat ihn gestartet: Er zählt als gestartet, und die Sperrfrist gilt. */
    public function testATriggerCountsItAsStarted(): void
    {
        $runner = new WorkflowRunner($this->h->engine, $this->h->repo, new InMemoryTriggerLock(), $this->h->clock);
        $runner->addTrigger(new class () implements TriggerInterface {
            public function poll(): array
            {
                return [new TriggerStart('w', ['betrag' => 'vertraulich'], 'person', '7')];
            }
        }, 'k', 3600);

        $first = $runner->tick();
        $second = $runner->tick();

        self::assertSame([1, 0, 0], [$first->started, $first->locked, $first->errors]);
        self::assertSame([0, 1, 0], [$second->started, $second->locked, $second->errors]);
        self::assertSame(InstanceStatus::Failed, $this->h->repo->allInstances()[0]->status);
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function endings(): iterable
    {
        foreach (['Formular', 'Freigabe', 'Aufgabe', 'Abbruch'] as $name) {
            yield $name => [$name];
        }
    }

    /** Endet ein Unter-Ablauf, gelingt der Aufruf an ihm, und der wartende Eltern-Ablauf endet als fehlgeschlagen. */
    #[DataProvider('endings')]
    public function testAParentFailsWhenItsChildEnds(string $ending): void
    {
        $this->h->define(['id' => 'kind', 'startStep' => 'k', 'steps' => [
            'k' => match ($ending) {
                'Freigabe' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'z']]],
                'Aufgabe' => ['type' => 'tasks', 'tasks' => [['key' => 'x', 'title' => 'T', 'role' => 'it']], 'transitions' => [['to' => 'z']]],
                default => ['type' => 'interactive', 'transitions' => [['to' => 'z', 'event' => 'weiter']]],
            },
            'z' => [],
        ]], validate: false);
        $this->h->define(['id' => 'eltern', 'startStep' => 'a', 'steps' => [
            'a' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'b', 'when' => "context['betrag'] + 1 > 5"]]],
            'b' => [],
        ]]);
        $this->h->define(['id' => 'gross', 'startStep' => 'g', 'steps' => [
            'g' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'eltern', 'waitForCompletion' => true, 'inputs' => ['betrag' => 'vertraulich']], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]], validate: false);
        $gross = $this->h->engine->start('gross')->id;
        $eltern = (string) $this->h->reload($gross)->awaitedChildId();
        $kind = (string) $this->h->reload($eltern)->awaitedChildId();
        $lea = new Actor('lea', 'Lea');

        $child = match ($ending) {
            'Freigabe' => $this->h->engine->approve($this->h->approvals->approvalsOf($kind)[0]->id, $lea),
            'Aufgabe' => $this->h->engine->completeTask($this->h->tasks->tasksOf($kind)[0]->id, new Actor('ida', 'Ida')),
            'Abbruch' => $this->h->engine->cancel($kind),
            default => $this->h->engine->handleEvent($kind, 'weiter'),
        };

        self::assertSame($ending === 'Abbruch' ? InstanceStatus::Cancelled : InstanceStatus::Completed, $child->status);
        $parent = $this->h->reload($eltern);
        self::assertSame([InstanceStatus::Failed, 'a', self::REASON], [$parent->status, $parent->currentStep, $parent->lastError]);
        self::assertSame([InstanceStatus::Completed, 'ende'], [$this->h->reload($gross)->status, $this->h->reload($gross)->currentStep]);

        // Nach dem Fortsetzen entsteht kein zweiter Unter-Ablauf.
        $parent->context['betrag'] = 10;
        $this->h->repo->saveInstance($parent);
        $count = count($this->h->repo->allInstances());
        self::assertSame([InstanceStatus::Completed, 'b'], [$this->h->engine->resume($eltern)->status, $this->h->reload($eltern)->currentStep]);
        self::assertCount($count, $this->h->repo->allInstances());
    }

    /**
     * @return iterable<string, array{array<string, mixed>, string}>
     */
    public static function outOfRange(): iterable
    {
        foreach (['now * 1000', '-99999999999999', '2 ** 80', '0 - 2 ** 2000', '253402400000'] as $until) {
            yield $until => [['until' => $until], "Schritt 'a': Der Zeitpunkt liegt ausserhalb der Jahre 1000 bis 9999."];
        }
        foreach ([300_000_000_000, PHP_INT_MAX, 86_400 * 4_000_000] as $seconds) {
            yield "{$seconds} Sekunden" => [['delaySeconds' => $seconds], "Schritt 'a': Der Zeitpunkt liegt ausserhalb der Jahre 1000 bis 9999."];
        }
    }

    /**
     * @param array<string, mixed> $wait
     */
    #[DataProvider('outOfRange')]
    public function testATimeOutOfRangeFails(array $wait, string $reason): void
    {
        $this->h->define(['id' => 'z', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'timer', 'transitions' => [['to' => 'b']]] + $wait, 'b' => []]]);

        $instance = $this->h->engine->start('z');

        self::assertSame([InstanceStatus::Failed, $reason], [$instance->status, $instance->lastError]);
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

    /** Ein ungültiger Ausdruck in einer gespeicherten Version: Der Grund nennt, was daran nicht geht. */
    public function testAnInvalidExpressionFailsWithItsReason(): void
    {
        $this->h->define(['id' => 'u', 'startStep' => 'a', 'steps' => ['a' => ['transitions' => [['to' => 'b', 'when' => "context['a'].b == 1"]]], 'b' => []]], validate: false);
        $this->h->define(['id' => 'z', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'timer', 'until' => '1..5000', 'transitions' => [['to' => 'b']]], 'b' => []]], validate: false);

        $condition = $this->h->engine->start('u', ['a' => 'vertraulich']);
        $until = $this->h->engine->start('z');

        self::assertSame([InstanceStatus::Failed, InstanceStatus::Failed], [$condition->status, $until->status]);
        self::assertSame("Schritt 'a': Die Bedingung für den Übergang nach 'b' lässt sich nicht auswerten. Ungültiger Ausdruck: der Zugriff mit Punkt ist nicht erlaubt, nur mit Klammern wie context['feld'].", $condition->lastError);
        self::assertSame("Schritt 'a': Der Zeitpunkt lässt sich nicht auswerten. Ungültiger Ausdruck: mehr als 1000 Werte in Listen und Bereichen.", $until->lastError);
    }

    public function testAnErrorInUntilNamesTheStep(): void
    {
        $this->h->define(['id' => 'z', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'timer', 'until' => "context['betrag'] * 2", 'transitions' => [['to' => 'b']]], 'b' => []]]);

        self::assertSame("Schritt 'a': Der Zeitpunkt lässt sich nicht auswerten (TypeError).", $this->h->engine->start('z', ['betrag' => 'vertraulich'])->lastError);
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function expressions(): iterable
    {
        yield 'Liste erwartet' => ["1 in context['betrag']", 'TypeError'];
        yield 'falscher Typ' => ["context['betrag'] * 2 > 1", 'TypeError'];
        yield 'Funktion mit falschem Wert' => ["days(context['betrag']) > 1", ''];
    }

    /** An einem Formular steht der Durchlauf danach unverändert da; die Meldung nennt Schritt und Ziel. */
    #[DataProvider('expressions')]
    public function testAFormStaysOpenAndTheMessageNamesStepAndTarget(string $when, string $class): void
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
