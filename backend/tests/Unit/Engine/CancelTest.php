<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\EngineHarness;

/**
 * Durchlauf von Hand abbrechen (offener Punkt 4). Entscheid: ein abgebrochenes Kind
 * weckt den wartenden Eltern-Ablauf mit dem Endzustand «abgebrochen»; ein
 * abgebrochener Eltern-Ablauf nimmt sein erwartetes Kind mit.
 */
final class CancelTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define([
            'id' => 'kind', 'startStep' => 'eingabe',
            'steps' => ['eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'submit']]], 'ende' => []],
        ]);
        $this->h->define([
            'id' => 'eltern', 'startStep' => 'starten',
            'steps' => [
                'starten' => [
                    'action' => 'start_workflow',
                    'config' => ['workflowId' => 'kind', 'waitForCompletion' => true],
                    'transitions' => [
                        ['to' => 'abgebrochen', 'when' => "context['subWorkflow']['status'] == 'cancelled'"],
                        ['to' => 'weiter'],
                    ],
                ],
                'abgebrochen' => [],
                'weiter' => [],
            ],
        ]);
    }

    private function awaitedChild(string $parentId): string
    {
        return (string) $this->h->reload($parentId)->awaitedChildId();
    }

    public function testAWaitingInstanceCanBeCancelled(): void
    {
        $this->h->define([
            'id' => 'timer', 'startStep' => 't',
            'steps' => ['t' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'e']]], 'e' => []],
        ]);
        $id = $this->h->engine->start('timer')->id;

        $instance = $this->h->engine->cancel($id);

        self::assertSame(InstanceStatus::Cancelled, $instance->status);
        self::assertNull($instance->wakeAt);
        self::assertTrue($this->h->reload($id)->isFinished());
        $last = $this->h->repo->lastHistory($id);
        self::assertSame(HistoryKind::Cancelled, $last->kind);
        self::assertSame(['reason' => 'manual'], $last->detail);
    }

    public function testFinishedOrUnknownInstancesCannotBeCancelled(): void
    {
        $id = $this->h->engine->start('kind')->id;
        $this->h->engine->handleEvent($id, 'submit');

        try {
            $this->h->engine->cancel($id);
            self::fail('Beendeter Durchlauf abgebrochen.');
        } catch (InvalidStateException) {
            self::addToAssertionCount(1);
        }

        $this->expectException(NotFoundException::class);
        $this->h->engine->cancel('nope');
    }

    public function testCancellingTheChildResumesTheParentWithStatusCancelled(): void
    {
        $parentId = $this->h->engine->start('eltern')->id;

        $this->h->engine->cancel($this->awaitedChild($parentId));

        $parent = $this->h->reload($parentId);
        self::assertSame(InstanceStatus::Completed, $parent->status);
        self::assertSame('abgebrochen', $parent->currentStep);
    }

    public function testCancellingTheParentCancelsTheAwaitedChildToo(): void
    {
        $parentId = $this->h->engine->start('eltern')->id;
        $childId = $this->awaitedChild($parentId);

        $this->h->engine->cancel($parentId);

        $parent = $this->h->reload($parentId);
        $child = $this->h->reload($childId);
        self::assertSame(InstanceStatus::Cancelled, $parent->status);
        self::assertSame('starten', $parent->currentStep);
        self::assertSame(InstanceStatus::Cancelled, $child->status);
        self::assertSame(['reason' => 'parent_cancelled'], $this->h->repo->lastHistory($childId)->detail);
    }

    public function testFireAndForgetChildrenKeepRunning(): void
    {
        $this->h->define([
            'id' => 'starter', 'startStep' => 'a',
            'steps' => [
                'a' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind'], 'transitions' => [['to' => 'b']]],
                'b' => ['type' => 'interactive', 'transitions' => [['to' => 'c', 'event' => 'submit']]],
                'c' => [],
            ],
        ]);
        $parent = $this->h->engine->start('starter');
        $started = $parent->context['startedWorkflow'];
        self::assertIsArray($started);
        self::assertIsString($started['id']);

        $this->h->engine->cancel($parent->id);

        self::assertSame(InstanceStatus::WaitingEvent, $this->h->reload($started['id'])->status);
    }

    /**
     * Ein Abbruch, während eine Aktion läuft (#62): Er kommt hier aus der Aktion selbst, wie von
     * einem zweiten Prozess.
     *
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function afterTheAction(): iterable
    {
        yield 'nächster Schritt' => [['transitions' => [['to' => 'danach']]]];
        yield 'Ende' => [[]];
        yield 'Sackgasse' => [['transitions' => [['to' => 'danach', 'event' => 'nie']]]];
        yield 'Aktion scheitert' => [['config' => ['scheitert' => true], 'transitions' => [['to' => 'danach']]]];
    }

    /**
     * @param array<string, mixed> $step
     */
    #[DataProvider('afterTheAction')]
    public function testACancelDuringAnActionHolds(array $step): void
    {
        $this->cancelDuringAction(static fn (WorkflowInstance $i): string => $i->id);
        $this->h->define([
            'id' => 'lang', 'startStep' => 'a',
            'steps' => ['a' => ['action' => 'abbrechen'] + $step, 'danach' => []],
        ], validate: false);

        $instance = $this->h->engine->start('lang');

        self::assertSame(InstanceStatus::Cancelled, $instance->status);
        self::assertEquals($this->h->reload($instance->id), $instance);
        self::assertSame('a', $instance->currentStep);
        self::assertNotContains(HistoryKind::Transition, array_column($this->h->repo->findHistory($instance->id), 'kind'));
    }

    public function testAChildStartedWhileTheParentIsCancelledIsCancelledToo(): void
    {
        $this->cancelDuringAction(static fn (WorkflowInstance $i): string => (string) $i->parentId());
        $this->h->define([
            'id' => 'kind', 'startStep' => 'a',
            'steps' => [
                'a' => ['action' => 'abbrechen', 'transitions' => [['to' => 'eingabe']]],
                'eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'submit']]],
                'ende' => [],
            ],
        ], validate: false);

        $parent = $this->h->engine->start('eltern');

        self::assertSame(InstanceStatus::Cancelled, $parent->status);
        $children = array_values(array_filter(
            $this->h->repo->listInstances(new InstanceFilter()),
            static fn (InstanceSummary $i): bool => $i->definitionId === 'kind',
        ));
        self::assertCount(1, $children);
        self::assertSame(InstanceStatus::Cancelled, $children[0]->status);
    }

    public function testAnInstanceCancelledSinceItWasLoadedDoesNotRunItsAction(): void
    {
        $this->h->define([
            'id' => 'timer', 'startStep' => 't',
            'steps' => ['t' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'a']]], 'a' => ['action' => 'zaehlen']],
        ], validate: false);
        $runs = 0;
        $this->action('zaehlen', static function () use (&$runs): void {
            ++$runs;
        });
        $id = $this->h->engine->start('timer')->id;
        $this->h->clock->advance('+2 minutes');
        [$claimed] = $this->h->repo->claimDue($this->h->clock->now(), 10, 300);

        $this->h->engine->cancel($id);
        $this->h->engine->advance($claimed);

        self::assertSame(0, $runs);
        self::assertSame(InstanceStatus::Cancelled, $claimed->status);
        self::assertSame(InstanceStatus::Cancelled, $this->h->reload($id)->status);
    }

    /**
     * @param \Closure(WorkflowInstance): string $which
     */
    private function cancelDuringAction(\Closure $which): void
    {
        $this->action('abbrechen', function (WorkflowInstance $instance, Step $step) use ($which): void {
            $this->h->engine->cancel($which($instance));
            if (isset($step->config['scheitert'])) {
                throw new \RuntimeException('kaputt');
            }
        });
    }

    /**
     * @param \Closure(WorkflowInstance, Step): void $run
     */
    private function action(string $name, \Closure $run): void
    {
        $this->h->actions->register($name, new readonly class ($run) implements ActionInterface {
            public function __construct(private \Closure $run)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                ($this->run)($instance, $step);

                return ActionResult::of();
            }
        });
    }
}
