<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\EngineHarness;

/** Verknüpfte Abläufe (F-39). */
final class SubWorkflowTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define([
            'id' => 'kind', 'startStep' => 'eingabe',
            'steps' => [
                'eingabe' => [
                    'type' => 'interactive',
                    'ui' => ['fields' => [['name' => 'antwort']]],
                    'transitions' => [['to' => 'ok', 'event' => 'submit'], ['to' => 'kaputt', 'event' => 'fehler']],
                ],
                'ok' => [],
                'kaputt' => ['action' => 'send_email', 'config' => ['to' => '']],
            ],
        ]);
        $this->h->define([
            'id' => 'sofort', 'startStep' => 'fertig', 'steps' => ['fertig' => []],
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function parent(string $child, bool $wait): array
    {
        return [
            'id' => 'eltern', 'startStep' => 'starten',
            'steps' => [
                'starten' => [
                    'action' => 'start_workflow',
                    'config' => ['workflowId' => $child, 'waitForCompletion' => $wait],
                    'transitions' => [
                        ['to' => 'gescheitert', 'when' => "context['subWorkflow'] != null and context['subWorkflow']['status'] != 'completed'"],
                        ['to' => 'weiter'],
                    ],
                ],
                'gescheitert' => [],
                'weiter' => [],
            ],
        ];
    }

    private function childOf(string $parentId): string
    {
        foreach ($this->h->repo->allInstances() as $instance) {
            if ($instance->parentId() === $parentId) {
                return $instance->id;
            }
        }
        self::fail('Kein Kind gefunden.');
    }

    public function testFireAndForgetContinuesImmediately(): void
    {
        $this->h->define(self::parent('kind', wait: false));

        $parent = $this->h->engine->start('eltern', ['antrag_id' => 'A-1']);

        self::assertSame(InstanceStatus::Completed, $parent->status);
        self::assertSame('weiter', $parent->currentStep);
        $started = $parent->context['startedWorkflow'];
        self::assertIsArray($started);
        self::assertIsString($started['id']);
        $child = $this->h->reload($started['id']);
        self::assertSame(InstanceStatus::WaitingEvent, $child->status);
        self::assertSame('A-1', $child->context['antrag_id']);
        self::assertNull($child->parentId());
    }

    public function testWaitingParentResumesWithTheChildResult(): void
    {
        $this->h->define(self::parent('kind', wait: true));
        $parent = $this->h->engine->start('eltern');
        self::assertSame(InstanceStatus::WaitingEvent, $parent->status);
        self::assertContains('wait_subworkflow', $this->h->repo->historyKinds($parent->id));

        $this->h->engine->handleEvent($this->childOf($parent->id), 'submit', ['antwort' => 'ja']);

        $parent = $this->h->reload($parent->id);
        self::assertSame(InstanceStatus::Completed, $parent->status);
        self::assertSame('weiter', $parent->currentStep);
        $result = $parent->context['subWorkflow'];
        self::assertIsArray($result);
        self::assertSame('completed', $result['status']);
        self::assertSame(['antwort' => 'ja'], array_intersect_key((array) $result['context'], ['antwort' => 1]));
        self::assertArrayNotHasKey('__parent', (array) $result['context']);
        self::assertArrayNotHasKey('__awaitWorkflow', $parent->context);
    }

    public function testAFailedChildLetsTheParentBranch(): void
    {
        $this->h->define(self::parent('kind', wait: true));
        $parent = $this->h->engine->start('eltern');
        $childId = $this->childOf($parent->id);

        $this->h->engine->handleEvent($childId, 'fehler');
        foreach (['+60 seconds', '+120 seconds'] as $wait) {
            $this->h->clock->advance($wait);
            $this->h->engine->advance($this->h->reload($childId));
        }

        self::assertSame(InstanceStatus::Failed, $this->h->reload($childId)->status);
        $parent = $this->h->reload($parent->id);
        self::assertSame('gescheitert', $parent->currentStep);
        self::assertSame(InstanceStatus::Completed, $parent->status);
    }

    public function testAChildThatFinishesSynchronouslyNeedsNoWaiting(): void
    {
        $this->h->define(self::parent('sofort', wait: true));

        $parent = $this->h->engine->start('eltern');

        self::assertSame(InstanceStatus::Completed, $parent->status);
        self::assertSame('weiter', $parent->currentStep);
    }

    public function testEventsOnAParentWaitingForAChildAreRejected(): void
    {
        $this->h->define(self::parent('kind', wait: true));
        $parent = $this->h->engine->start('eltern');

        $this->expectException(\WorkflowEngine\Exception\InvalidStateException::class);
        $this->h->engine->handleEvent($parent->id, 'submit');
    }

    /**
     * Startkontext zuordnen (F-39): das Kind verlangt `person_id`, der Eltern-Ablauf hat
     * den Wert unter einem anderen Namen. Eine Variable behält ihren Typ, Text wird
     * gesetzt, leer heisst «nicht gesetzt», und die Zuordnung gewinnt gegen einen
     * gleichnamigen Eltern-Wert.
     */
    public function testInputsMapParentValuesOntoTheChildStartContext(): void
    {
        $this->h->define([
            'id' => 'mit-start', 'startStep' => 'warten',
            'inputs' => [['name' => 'person_id', 'label' => 'Person', 'required' => true]],
            'steps' => ['warten' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'ok']]], 'ende' => []],
        ]);
        $this->h->define([
            'id' => 'eltern-map', 'startStep' => 'starten',
            'steps' => [
                'starten' => [
                    'action' => 'start_workflow',
                    'config' => [
                        'workflowId' => 'mit-start',
                        'inputs' => [
                            'person_id' => '{{trainer}}',
                            'betrag' => '{{summe}}',
                            'gruss' => 'Hallo {{name}}',
                            'name' => 'Überschrieben',
                            'leer' => '',
                        ],
                    ],
                    'transitions' => [['to' => 'weiter']],
                ],
                'weiter' => [],
            ],
        ]);

        $this->h->engine->start('eltern-map', ['trainer' => 'T-7', 'summe' => 1250, 'name' => 'Ina']);
        $children = array_values(array_filter(
            $this->h->repo->allInstances(),
            static fn (\WorkflowEngine\Instance\WorkflowInstance $i): bool => $i->definitionId === 'mit-start',
        ));
        self::assertCount(1, $children, 'Das Kind startet dank der Zuordnung.');
        $child = $children[0];

        self::assertSame('T-7', $child->context['person_id']);
        self::assertSame(1250, $child->context['betrag']);
        self::assertSame('Hallo Ina', $child->context['gruss']);
        self::assertSame('Überschrieben', $child->context['name']);
        self::assertArrayNotHasKey('leer', $child->context);
        self::assertSame('T-7', $child->context['trainer'], 'Der übrige Eltern-Kontext kommt weiter mit.');
    }

    public function testTheStructureNamesTheStartContextForTheEditor(): void
    {
        $def = $this->h->define([
            'id' => 'mit-start-struktur', 'startStep' => 'ende',
            'inputs' => [
                ['name' => 'person_id', 'label' => 'Person', 'required' => true],
                ['name' => 'notiz'],
            ],
            'steps' => ['ende' => []],
        ]);

        self::assertSame(
            [
                ['name' => 'person_id', 'label' => 'Person', 'required' => true],
                ['name' => 'notiz', 'label' => 'notiz', 'required' => false],
            ],
            \WorkflowEngine\Definition\DefinitionStructure::of($def)['inputs'],
        );
    }

    /**
     * Ein anderer Prozess beendet das Kind, bevor der Eltern-Ablauf darauf wartet.
     *
     * @return iterable<string, array{\Closure(WorkflowEngine, string): mixed, string}>
     */
    public static function earlyEnds(): iterable
    {
        yield 'fertig' => [static fn (WorkflowEngine $e, string $id): mixed => $e->handleEvent($id, 'submit', ['wert' => 7]), 'completed'];
        yield 'gescheitert' => [static fn (WorkflowEngine $e, string $id): mixed => $e->handleEvent($id, 'scheitern'), 'failed'];
        yield 'abgebrochen' => [static fn (WorkflowEngine $e, string $id): mixed => $e->cancel($id), 'cancelled'];
    }

    /**
     * @param \Closure(WorkflowEngine, string): mixed $end
     */
    #[DataProvider('earlyEnds')]
    public function testAChildThatEndsBeforeTheParentWaitsStillWakesIt(\Closure $end, string $status): void
    {
        $h = new EngineHarness();
        $h->actions->register('start_und_ende', new readonly class ($h, $end) implements ActionInterface {
            /**
             * @param \Closure(WorkflowEngine, string): mixed $end
             */
            public function __construct(private EngineHarness $h, private \Closure $end)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                $result = $this->h->actions->get('start_workflow')->execute($instance, $step);
                ($this->end)($this->h->engine, (string) $result->awaitChildId);

                return $result;
            }
        });
        $h->define(['id' => 'kind', 'startStep' => 'x', 'steps' => [
            'x' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'wert', 'label' => 'Wert', 'type' => 'number']]], 'transitions' => [
                ['to' => 'ende', 'event' => 'submit'],
                ['to' => 'sackgasse', 'event' => 'scheitern'],
            ]],
            'sackgasse' => ['action' => 'send_email', 'transitions' => [['to' => 'ende', 'event' => 'nie']]],
            'ende' => [],
        ]], validate: false);
        $h->actions->register('send_email', new class () implements ActionInterface {
            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                return ActionResult::of();
            }
        });
        $h->define(['id' => 'eltern', 'startStep' => 'a', 'steps' => [
            'a' => ['action' => 'start_und_ende', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'b']]],
            'b' => ['type' => 'interactive', 'transitions' => [['to' => 'c', 'event' => 'submit']]],
            'c' => [],
        ]], validate: false);

        $parent = $h->engine->start('eltern');

        self::assertSame('b', $h->reload($parent->id)->currentStep);
        self::assertNull($h->reload($parent->id)->awaitedChildId());
        self::assertEquals($h->reload($parent->id), $parent);
        $sub = $parent->context['subWorkflow'] ?? null;
        self::assertIsArray($sub);
        self::assertSame($status, $sub['status']);
        self::assertCount(1, array_keys(array_column($h->repo->findHistory($parent->id), 'kind'), HistoryKind::SubWorkflowDone, true));
    }
}
