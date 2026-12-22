<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\EngineHarness;

/** «Ein Schritt zurück» (F-56). */
final class GoBackTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define([
            'id' => 'strecke', 'startStep' => 'angaben',
            'steps' => [
                'angaben' => [
                    'type' => 'interactive',
                    'ui' => ['fields' => [['name' => 'zertifikat']]],
                    'transitions' => [['to' => 'mail', 'event' => 'submit']],
                ],
                'mail' => [
                    'action' => 'send_email',
                    'config' => ['to' => 'a@example.org', 'subject' => 'Eingang', 'body' => 'x'],
                    'transitions' => [['to' => 'upload']],
                ],
                'upload' => [
                    'type' => 'interactive',
                    'ui' => ['back' => true],
                    'transitions' => [['to' => 'ende', 'event' => 'submit']],
                ],
                'ende' => [],
            ],
        ]);
    }

    public function testGoesBackToTheLastVisitedInteractiveStepWithoutRepeatingActions(): void
    {
        $id = $this->h->engine->start('strecke')->id;
        $this->h->engine->handleEvent($id, 'submit', ['zertifikat' => 'ja']);
        self::assertTrue($this->h->engine->canGoBack($this->h->reload($id)));

        $instance = $this->h->engine->goBack($id);

        self::assertSame('angaben', $instance->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $instance->status);
        self::assertSame('ja', $instance->context['zertifikat']);
        self::assertCount(1, $this->h->mailer->sent);
        self::assertContains('back', $this->h->repo->historyKinds($id));
    }

    public function testNotAllowedWithoutTheSwitchOrWithoutTarget(): void
    {
        $id = $this->h->engine->start('strecke')->id;
        self::assertFalse($this->h->engine->canGoBack($this->h->reload($id)));

        $this->h->define([
            'id' => 'nur-einer', 'startStep' => 'a',
            'steps' => ['a' => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => 'b', 'event' => 'submit']]], 'b' => []],
        ]);
        $single = $this->h->engine->start('nur-einer');
        self::assertFalse($this->h->engine->canGoBack($single));

        $this->expectException(InvalidStateException::class);
        $this->h->engine->goBack($id);
    }

    /** Ein Doppelklick auf «Zurück» geht nur einen Schritt zurück. */
    public function testTheSameKeyGoesBackOnce(): void
    {
        $step = static fn (string $to): array => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => $to, 'event' => 'submit']]];
        $this->h->define(['id' => 'drei', 'name' => 'D', 'startStep' => 'a', 'steps' => ['a' => $step('b'), 'b' => $step('c'), 'c' => $step('d'), 'd' => []]]);
        $id = $this->h->engine->start('drei')->id;
        $this->h->engine->handleEvent($id, 'submit');
        $this->h->engine->handleEvent($id, 'submit');

        self::assertSame('b', $this->h->engine->goBack($id, 'k1')->currentStep);
        self::assertSame('b', $this->h->engine->goBack($id, 'k1')->currentStep);
        self::assertSame('a', $this->h->engine->goBack($id, 'k2')->currentStep);
    }

    public function testWithoutTargetInTheChildTheChildIsCancelledAndTheParentGoesBack(): void
    {
        $this->h->define([
            'id' => 'upload-kind', 'startStep' => 'hochladen',
            'steps' => ['hochladen' => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => 'fertig', 'event' => 'submit']]], 'fertig' => []],
        ]);
        $this->h->define([
            'id' => 'eltern', 'startStep' => 'frage',
            'steps' => [
                'frage' => ['type' => 'interactive', 'transitions' => [['to' => 'kind', 'event' => 'submit']]],
                'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'upload-kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ],
        ]);
        $parentId = $this->h->engine->start('eltern')->id;
        $this->h->engine->handleEvent($parentId, 'submit');
        $childId = (string) $this->h->reload($parentId)->awaitedChildId();

        self::assertTrue($this->h->engine->canGoBack($this->h->reload($childId)));
        $parent = $this->h->engine->goBack($childId, 'k');
        // Der zweite Klick kommt noch beim abgebrochenen Kind an.
        self::assertSame($parentId, $this->h->engine->goBack($childId, 'k')->id);

        self::assertSame($parentId, $parent->id);
        self::assertSame('frage', $parent->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $parent->status);
        self::assertNull($parent->awaitedChildId());
        self::assertSame(InstanceStatus::Cancelled, $this->h->reload($childId)->status);
        // Der Rücksprung weckt den Eltern-Ablauf nicht über das Ende des Kindes.
        self::assertNotContains('subworkflow_done', $this->h->repo->historyKinds($parentId));
    }

    /** Ein alter Schlüssel nennt den Durchlauf, der weitergeht, auch über mehrere Ebenen. */
    public function testALateRepeatFollowsUpToTheRunningAncestor(): void
    {
        $form = static fn (string $to): array => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => $to, 'event' => 'weiter']]];
        $sub = static fn (string $id): array => ['action' => 'start_workflow', 'config' => ['workflowId' => $id, 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]];
        $this->h->define(['id' => 'enkel', 'name' => 'E', 'startStep' => 'x', 'steps' => ['x' => $form('ende'), 'ende' => []]]);
        $this->h->define(['id' => 'kind', 'name' => 'K', 'startStep' => 'x', 'steps' => ['x' => $form('sub'), 'sub' => $sub('enkel'), 'ende' => []]]);
        $this->h->define(['id' => 'eltern', 'name' => 'P', 'startStep' => 'a', 'steps' => ['a' => $form('sub'), 'sub' => $sub('kind'), 'ende' => []]]);
        $parent = $this->h->engine->start('eltern')->id;
        $child = (string) $this->h->engine->handleEvent($parent, 'weiter')->awaitedChildId();
        $grandchild = (string) $this->h->engine->handleEvent($child, 'weiter')->awaitedChildId();

        self::assertSame($child, $this->h->engine->goBack($grandchild, 'k1')->id);
        self::assertSame($child, $this->h->engine->goBack($grandchild, 'k1')->id);
        self::assertSame($parent, $this->h->engine->goBack($child, 'k2')->id);
        self::assertSame($parent, $this->h->engine->goBack($grandchild, 'k1')->id);

        $this->h->engine->cancel($parent);
        self::assertSame($parent, $this->h->engine->goBack($grandchild, 'k1')->id);
    }
}
