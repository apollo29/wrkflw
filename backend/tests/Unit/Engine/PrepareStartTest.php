<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\MissingInputException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;

/** Start in zwei Teilen (#46): anlegen in der Transaktion der Host-App, weiterlaufen nach dem Commit. */
final class PrepareStartTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define([
            'id' => 'mail',
            'inputs' => [['name' => 'an', 'required' => true]],
            'startStep' => 'senden',
            'steps' => [
                'senden' => [
                    'type' => 'automatic',
                    'action' => 'send_email',
                    'config' => ['to' => '{{ an }}', 'subject' => 'Hallo', 'body' => 'Text'],
                    'transitions' => [['to' => 'formular']],
                ],
                'formular' => [
                    'type' => 'interactive',
                    'ui' => ['fields' => [['name' => 'x', 'type' => 'text']]],
                    'transitions' => [['to' => 'ende', 'event' => 'submit']],
                ],
                'ende' => ['type' => 'automatic'],
            ],
        ]);
    }

    /** Die startende Person kommt nur aus dem eigenen Parameter, nie aus dem Kontext. */
    public function testTheStarterIsRemembered(): void
    {
        $context = ['an' => 'a@example.com', '__startedBy' => 'user:9'];
        $alex = new Actor('user:7', 'Alex');

        self::assertSame('user:7', $this->h->engine->prepareStart('mail', $context, startedBy: $alex)->startedBy());
        $started = $this->h->reload($this->h->engine->start('mail', $context, startedBy: $alex)->id);
        self::assertSame('user:7', $started->startedBy());
        self::assertArrayNotHasKey('__startedBy', $started->publicContext());
        self::assertSame([], $started->submitters());
        self::assertNull($this->h->engine->start('mail', $context)->startedBy());
        self::assertNull($this->h->engine->prepareStart('mail', $context)->startedBy());
    }

    /** Ein Entwurf daneben hält den Betrieb nicht auf, «Inaktiv» schon (#108). */
    public function testADraftDoesNotStopTheActiveVersion(): void
    {
        $definition = $this->h->repo->findDefinition('mail');
        $running = $this->h->engine->start('mail', ['an' => 'a@example.com']);
        $this->h->repo->save($definition, DefinitionStatus::Draft);

        self::assertSame(1, $this->h->engine->start('mail', ['an' => 'a@example.com'])->definitionVersion);
        self::assertSame(1, $this->h->engine->prepareStart('mail', ['an' => 'a@example.com'])->definitionVersion);

        $this->h->repo->save($definition, DefinitionStatus::Inactive);
        self::assertSame(InstanceStatus::Completed, $this->h->engine->handleEvent($running->id, 'submit', ['x' => '1'])->status, 'Laufende laufen weiter.');
        foreach (['start', 'prepareStart'] as $method) {
            try {
                $this->h->engine->{$method}('mail', ['an' => 'a@example.com']);
                self::fail("{$method}: ausgeschaltet");
            } catch (NotFoundException $e) {
                self::assertStringContainsString('nicht aktiv', $e->getMessage());
            }
        }
    }

    public function testPreparingSavesWithoutRunningAnyAction(): void
    {
        $instance = $this->h->engine->prepareStart('mail', ['an' => 'a@example.com'], 'antrag', 'A-1');

        self::assertSame(InstanceStatus::Running, $instance->status);
        self::assertSame('senden', $instance->currentStep);
        self::assertSame(['an' => 'a@example.com'], $instance->publicContext());
        self::assertSame(['antrag', 'A-1'], [$instance->subjectType, $instance->subjectId]);
        self::assertEquals($instance, $this->h->reload($instance->id));
        self::assertSame(['start'], $this->h->repo->historyKinds($instance->id));
        self::assertSame([], $this->h->mailer->sent);
    }

    public function testContinuingEndsLikeAnOrdinaryStart(): void
    {
        $prepared = $this->h->engine->prepareStart('mail', ['an' => 'a@example.com']);
        $continued = $this->h->engine->continueStart($prepared->id);
        $started = $this->h->engine->start('mail', ['an' => 'a@example.com']);

        self::assertSame(InstanceStatus::WaitingEvent, $continued->status);
        self::assertSame('formular', $continued->currentStep);
        self::assertSame($started->context, $continued->context);
        self::assertEquals($continued, $this->h->reload($prepared->id));
        self::assertSame($this->h->repo->historyKinds($started->id), $this->h->repo->historyKinds($prepared->id));
        self::assertCount(2, $this->h->mailer->sent);
    }

    public function testContinuingTwiceRunsOnce(): void
    {
        $id = $this->h->engine->prepareStart('mail', ['an' => 'a@example.com'])->id;

        $first = $this->h->engine->continueStart($id);
        self::assertEquals($first, $this->h->engine->continueStart($id));
        self::assertCount(1, $this->h->mailer->sent);
    }

    public function testContinuingAnOrdinaryOrCancelledInstanceChangesNothing(): void
    {
        $started = $this->h->engine->start('mail', ['an' => 'a@example.com']);
        self::assertEquals($started, $this->h->engine->continueStart($started->id));

        $cancelled = $this->h->engine->cancel($this->h->engine->prepareStart('mail', ['an' => 'b@example.com'])->id);
        self::assertSame(InstanceStatus::Cancelled, $this->h->engine->continueStart($cancelled->id)->status);
        self::assertCount(1, $this->h->mailer->sent);
    }

    /** Stirbt der Prozess nach dem Commit, nimmt der Hintergrundlauf den Durchlauf nach der Lease auf. */
    public function testTheBackgroundRunPicksUpAPreparedStartExactlyOnce(): void
    {
        $id = $this->h->engine->prepareStart('mail', ['an' => 'a@example.com'])->id;
        $runner = new WorkflowRunner($this->h->engine, $this->h->repo, new InMemoryTriggerLock(), $this->h->clock);

        self::assertSame(0, $runner->tick()->woken, 'die Lease läuft noch');
        $this->h->clock->advance('+6 minutes');
        self::assertSame(1, $runner->tick()->woken);
        self::assertSame('formular', $this->h->reload($id)->currentStep);

        // Der Aufruf nach dem Commit kommt doch noch: die Mail geht nicht zweimal hinaus.
        self::assertSame('formular', $this->h->engine->continueStart($id)->currentStep);
        self::assertCount(1, $this->h->mailer->sent);
    }

    /** Umgekehrt: Der Lauf hat ihn schon belegt, wenn der Aufruf nach dem Commit ihm zuvorkommt. */
    public function testABackgroundRunWithAnOldCopyDoesNotRunItAgain(): void
    {
        $id = $this->h->engine->prepareStart('mail', ['an' => 'a@example.com'])->id;
        $this->h->clock->advance('+6 minutes');
        [$claimed] = $this->h->repo->claimDue($this->h->clock->now(), 10, 300);

        $continued = $this->h->engine->continueStart($id);
        $this->h->engine->advance($claimed);

        self::assertCount(1, $this->h->mailer->sent);
        self::assertEquals($continued, $claimed);
        self::assertEquals($continued, $this->h->reload($id));
    }

    /** Der heikle Moment: Der zweite kommt, während die Aktion des ersten noch läuft. */
    public function testASecondRunDuringTheFirstActionDoesNotRunItAgain(): void
    {
        $action = new class () implements ActionInterface {
            public int $runs = 0;

            /** @var (\Closure(): void)|null */
            public ?\Closure $meanwhile = null;

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                ++$this->runs;
                [$meanwhile, $this->meanwhile] = [$this->meanwhile, null];
                $meanwhile?->__invoke();

                return ActionResult::of();
            }
        };
        $this->h->actions->register('langsam', $action);
        $this->h->define(['id' => 'langsam', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'automatic', 'action' => 'langsam']]]);
        $id = $this->h->engine->prepareStart('langsam')->id;
        $this->h->clock->advance('+6 minutes');
        [$claimed] = $this->h->repo->claimDue($this->h->clock->now(), 10, 300);
        $action->meanwhile = fn () => $this->h->engine->advance($claimed);

        self::assertSame(InstanceStatus::Completed, $this->h->engine->continueStart($id)->status);
        self::assertSame(1, $action->runs);
    }

    public function testMissingInputsAndUnknownInstancesFail(): void
    {
        try {
            $this->h->engine->prepareStart('mail');
            self::fail('Pflichtwert fehlt');
        } catch (MissingInputException) {
            self::assertSame([], $this->h->mailer->sent);
        }

        $this->expectException(NotFoundException::class);
        $this->h->engine->continueStart('00000000-0000-4000-8000-000000000000');
    }
}
