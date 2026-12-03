<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Exception\ActionFailedException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\EngineHarness;

/**
 * Aktion an einem interaktiven Schritt (ADR 13): sie läuft beim Ereignis, nach dem
 * Übernehmen der Eingaben und vor der Wahl des Übergangs. Sie kann die Eingabe ablehnen;
 * der Schritt bleibt dann stehen.
 */
final class InteractiveActionTest extends TestCase
{
    private EngineHarness $h;

    /** @var \Closure(WorkflowInstance): ActionResult */
    private \Closure $behaviour;

    public int $calls = 0;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->behaviour = static fn (WorkflowInstance $i): ActionResult => ActionResult::of(['gesehen' => $i->context['eingabe'] ?? null]);
        $test = $this;
        $this->h->actions->register('pruefen', new class ($test) implements ActionInterface {
            public function __construct(private InteractiveActionTest $test)
            {
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                $this->test->calls++;

                return $this->test->behave($instance);
            }
        });
    }

    public function behave(WorkflowInstance $instance): ActionResult
    {
        return ($this->behaviour)($instance);
    }

    /** @param list<string>|null $actionOn */
    private function start(?array $actionOn = null): string
    {
        $step = [
            'type' => 'interactive',
            'action' => 'pruefen',
            'ui' => ['fields' => [['name' => 'eingabe', 'type' => 'text']]],
            'transitions' => [
                ['to' => 'ok', 'event' => 'weiter', 'when' => "context['gesehen'] == 'ja'"],
                ['to' => 'abbruch', 'event' => 'abbrechen'],
            ],
        ];
        if ($actionOn !== null) {
            $step['actionOn'] = $actionOn;
        }
        $this->h->define([
            'id' => 'f',
            'startStep' => 'frage',
            'steps' => ['frage' => $step, 'ok' => [], 'abbruch' => []],
        ]);

        return $this->h->engine->start('f')->id;
    }

    public function testTheActionRunsWithTheInputBeforeTheTransitionIsChosen(): void
    {
        $id = $this->start();

        $instance = $this->h->engine->handleEvent($id, 'weiter', ['eingabe' => 'ja']);

        self::assertSame('ok', $instance->currentStep);
        self::assertSame('ja', $instance->context['gesehen']);
        self::assertContains('action', $this->h->repo->historyKinds($id));
    }

    public function testActionOnLimitsTheEvents(): void
    {
        $id = $this->start(['weiter']);

        $instance = $this->h->engine->handleEvent($id, 'abbrechen');

        self::assertSame(0, $this->calls);
        self::assertSame('abbruch', $instance->currentStep);
    }

    public function testARejectionKeepsTheStepAndStoresTheContext(): void
    {
        $this->behaviour = static fn (): ActionResult => ActionResult::reject(['eingabe' => 'Stimmt nicht.'], ['versuche' => 1]);
        $id = $this->start();

        try {
            $this->h->engine->handleEvent($id, 'weiter', ['eingabe' => 'nein'], 'k1');
            self::fail('Die Eingabe hätte abgelehnt werden müssen.');
        } catch (InputRejectedException $e) {
            self::assertSame(['eingabe' => 'Stimmt nicht.'], $e->fields);
        }

        $stored = $this->h->reload($id);
        self::assertSame('frage', $stored->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $stored->status);
        self::assertSame(1, $stored->context['versuche']);
        $last = $this->h->repo->lastHistory($id);
        self::assertSame(HistoryKind::Action, $last->kind);
        self::assertSame(['eingabe'], $last->detail['rejected']);

        // Abgelehnt heisst nicht angewendet: derselbe Schlüssel darf es erneut versuchen.
        $this->behaviour = static fn (): ActionResult => ActionResult::of(['gesehen' => 'ja']);
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['eingabe' => 'ja'], 'k1')->currentStep);
    }

    public function testATechnicalErrorLeavesTheInstanceUntouched(): void
    {
        $this->behaviour = static fn (): ActionResult => throw new \RuntimeException('Datenbank weg: geheim@example.org');
        $id = $this->start();

        try {
            $this->h->engine->handleEvent($id, 'weiter', ['eingabe' => 'ja']);
            self::fail('Der Fehler hätte gemeldet werden müssen.');
        } catch (ActionFailedException $e) {
            self::assertStringNotContainsString('geheim', $e->getMessage());
        }

        $stored = $this->h->reload($id);
        self::assertSame('frage', $stored->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $stored->status);
        self::assertArrayNotHasKey('eingabe', $stored->context);
        self::assertSame(0, $stored->attempts);
        self::assertSame(HistoryKind::Error, $this->h->repo->lastHistory($id)->kind);
    }

    public function testInternalResultKeysAreNotNamedInTheHistory(): void
    {
        $this->behaviour = static fn (): ActionResult => ActionResult::of(['gesehen' => 'ja', '__geheim' => 'x']);
        $id = $this->start();

        $this->h->engine->handleEvent($id, 'weiter', ['eingabe' => 'ja']);

        foreach ($this->h->repo->findHistory($id) as $entry) {
            if ($entry->kind === HistoryKind::Action) {
                self::assertSame(['gesehen'], $entry->detail['resultKeys']);
            }
        }
    }

    public function testActionOnIsReadAndWrittenAndMustNameKnownEvents(): void
    {
        $def = DefinitionParser::fromArray([
            'id' => 'f', 'startStep' => 's',
            'steps' => [
                's' => ['type' => 'interactive', 'action' => 'pruefen', 'actionOn' => ['weiter'], 'transitions' => [['to' => 'e', 'event' => 'weiter']]],
                'e' => [],
            ],
        ], 1);
        self::assertSame(['weiter'], $def->step('s')->actionOn);
        self::assertSame(['weiter'], $def->step('s')->toArray()['actionOn']);

        $this->expectException(InvalidDefinitionException::class);
        $this->h->define([
            'id' => 'g', 'startStep' => 's',
            'steps' => [
                's' => ['type' => 'interactive', 'action' => 'pruefen', 'actionOn' => ['gibtsnicht'], 'transitions' => [['to' => 'e', 'event' => 'weiter']]],
                'e' => [],
            ],
        ]);
    }
}
