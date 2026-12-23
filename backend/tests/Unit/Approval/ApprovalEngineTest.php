<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Approval;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalDenial;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\EngineOptions;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\EngineHarness;

/** Freigaben in der Engine: Rolle, Vier-Augen, Stufen, Ablehnung, Idempotenz (#50, ADR 18). */
final class ApprovalEngineTest extends TestCase
{
    private EngineHarness $h;

    private ?\Closure $during = null;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $this->h->define(ApprovalDefinitions::spesen());
    }

    public function testTheFormOpensTheFirstLevel(): void
    {
        $instance = $this->submitted();

        self::assertSame('freigabe1', $instance->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $instance->status);
        $approval = $this->open($instance);
        self::assertSame(['freigabe1', 'leitung', 1, 'Freigabe Leitung'], [$approval->step, $approval->role, $approval->level, $approval->title]);
        self::assertEquals($this->h->clock->now()->modify('+7 days'), $approval->dueAt);
        self::assertSame(HistoryKind::WaitApproval, $this->h->repo->lastHistory($instance->id)->kind);
        self::assertSame(['approvalId' => $approval->id, 'role' => 'leitung', 'level' => 1], $this->h->repo->lastHistory($instance->id)->detail);
        self::assertSame(['requested freigabe1'], $this->h->approvalListener->calls);
    }

    public function testTwoLevelsThenTheAction(): void
    {
        $instance = $this->submitted();

        $after1 = $this->h->engine->approve($this->open($instance)->id, self::actor('lea'), ' in Ordnung ');
        self::assertSame('freigabe2', $after1->currentStep);
        self::assertSame(0, $this->mails(), 'Aktion erst nach der letzten Freigabe');

        $second = $this->open($instance);
        self::assertSame([2, 'finanzen', 'freigabe2', null], [$second->level, $second->role, $second->title, $second->dueAt]);
        $after2 = $this->h->engine->approve($second->id, self::actor('fin'));

        self::assertSame(InstanceStatus::Completed, $after2->status);
        self::assertSame(1, $this->mails());
        self::assertSame(InstanceStatus::Completed, $this->h->reload($instance->id)->status);
        self::assertSame(
            ['requested freigabe1', 'approved freigabe1', 'requested freigabe2', 'approved freigabe2'],
            $this->h->approvalListener->calls,
        );
        [$one, $two] = $this->h->approvals->approvalsOf($instance->id);
        self::assertSame([ApprovalState::Approved, 'lea', 'in Ordnung'], [$one->state, $one->actor?->id, $one->comment]);
        self::assertEquals($this->h->clock->now(), $one->decidedAt);
        self::assertSame([ApprovalState::Approved, 'fin', null], [$two->state, $two->actor?->id, $two->comment]);
    }

    public function testAnApprovalAsLastStepCompletesTheInstance(): void
    {
        $this->h->define(ApprovalDefinitions::spesenWith(['freigabe1' => ['type' => 'approval', 'role' => 'leitung'], 'freigabe2' => null, 'mail' => null, 'ende' => null], 'kurz'));
        $instance = $this->submitted('kurz');

        self::assertSame(InstanceStatus::Completed, $this->h->engine->approve($this->open($instance)->id, self::actor('lea'))->status);
    }

    public function testRejectionEndsTheInstanceWithoutTheRemainingSteps(): void
    {
        $instance = $this->submitted();
        $id = $this->open($instance)->id;

        $rejected = $this->h->engine->reject($id, self::actor('lea'), 'Beleg fehlt');

        self::assertSame(InstanceStatus::Rejected, $rejected->status);
        self::assertTrue($this->h->reload($instance->id)->isFinished());
        self::assertSame('freigabe1', $rejected->currentStep);
        self::assertSame([], $this->h->mailer->sent);
        self::assertCount(1, $this->h->approvals->approvalsOf($instance->id));
        self::assertSame(HistoryKind::Rejected, $this->h->repo->lastHistory($instance->id)->kind);
        self::assertSame(['requested freigabe1', 'rejected freigabe1'], $this->h->approvalListener->calls);
        $this->assertInvalidState(fn () => $this->h->engine->cancel($instance->id));
    }

    public function testARejectionTakesItsOwnPathAndStillCountsAsRejected(): void
    {
        $this->h->define(ApprovalDefinitions::mitAbsage());
        $instance = $this->submitted();

        $after = $this->h->engine->reject($this->open($instance)->id, self::actor('lea'), 'Beleg fehlt');

        self::assertSame(['ende', InstanceStatus::Rejected], [$after->currentStep, $after->status]);
        self::assertSame(['Freigabe Leitung: Beleg fehlt'], array_map(static fn ($m): string => trim(strip_tags($m->body)), $this->h->mailer->sent));
        $saved = $this->h->reload($instance->id);
        self::assertSame(InstanceStatus::Rejected, $saved->status);
        self::assertSame([
            'step' => 'freigabe1',
            'title' => 'Freigabe Leitung',
            'role' => 'leitung',
            'level' => 1,
            'comment' => 'Beleg fehlt',
            'at' => $this->h->clock->now()->format(\DATE_ATOM),
        ], $saved->context['rejection'] ?? null, 'ohne die Person');
        self::assertArrayNotHasKey('rejection', $saved->visibleContext(), 'die API gibt den Grund nicht aus');
        self::assertCount(1, $this->h->approvals->approvalsOf($instance->id));
        $last = $this->h->repo->lastHistory($instance->id);
        self::assertSame([HistoryKind::Complete, ['status' => 'rejected']], [$last->kind, $last->detail]);
    }

    public function testApprovingIgnoresThePathForRejections(): void
    {
        $this->h->define(ApprovalDefinitions::mitAbsage());
        $instance = $this->submitted();
        $this->h->engine->approve($this->open($instance)->id, self::actor('lea'));
        $after = $this->h->engine->approve($this->open($instance)->id, self::actor('fin'));

        self::assertSame(InstanceStatus::Completed, $after->status);
        self::assertSame(['kasse@example.org'], array_map(static fn ($m): string => $m->to, $this->h->mailer->sent));
        self::assertArrayNotHasKey('rejection', $after->context);
    }

    public function testApprovingEndsTheInstanceIfOnlyTheRejectionHasAPath(): void
    {
        $this->h->define(ApprovalDefinitions::spesenWith([
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'mail', 'event' => 'reject']]],
            'freigabe2' => null,
        ]));

        self::assertSame(InstanceStatus::Completed, $this->h->engine->approve($this->open($this->submitted())->id, self::actor('lea'))->status);
        self::assertSame([], $this->h->mailer->sent);
    }

    /** Bedingungen gelten auch hier; trifft keine zu, endet der Durchlauf wie ohne eigenen Weg. */
    public function testThePathForRejectionsMayBeConditional(): void
    {
        $this->h->define(ApprovalDefinitions::spesenWith([
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [
                ['to' => 'mail', 'event' => 'reject', 'when' => "context['betrag'] > 1000"],
            ]],
            'freigabe2' => null,
        ]));
        $instance = $this->submitted();

        $after = $this->h->engine->reject($this->open($instance)->id, self::actor('lea'), 'nein');

        self::assertSame(['freigabe1', InstanceStatus::Rejected], [$after->currentStep, $after->status]);
        self::assertSame([], $this->h->mailer->sent);
        self::assertArrayNotHasKey('rejection', $this->h->reload($instance->id)->context);
        self::assertSame(HistoryKind::Rejected, $this->h->repo->lastHistory($instance->id)->kind);
    }

    public function testRepeatingARejectionDoesNotRunThePathAgain(): void
    {
        $this->h->define(ApprovalDefinitions::mitAbsage());
        $id = $this->open($this->submitted())->id;
        $this->h->engine->reject($id, self::actor('lea'));
        $this->h->engine->reject($id, self::actor('lea'));

        self::assertCount(1, $this->h->mailer->sent);
        $this->assertInvalidState(fn () => $this->h->engine->approve($id, self::actor('leo')));
    }

    /** Wartet der Weg, etwa auf Aufgaben, bleibt der Durchlauf offen und endet danach als abgelehnt. */
    public function testThePathMayWaitForTasksAndCancellingWins(): void
    {
        $this->h->define(ApprovalDefinitions::spesenWith([
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'freigabe2'], ['to' => 'klaeren', 'event' => 'reject']]],
            'klaeren' => ['type' => 'tasks', 'tasks' => [['key' => 'a', 'title' => 'Anrufen', 'role' => 'it']], 'transitions' => [['to' => 'ende']]],
        ]));
        $instance = $this->h->engine->reject($this->open($this->submitted())->id, self::actor('lea'));
        self::assertSame(['klaeren', InstanceStatus::WaitingEvent], [$instance->currentStep, $instance->status]);
        self::assertFalse($this->h->engine->canGoBack($instance));

        $done = $this->h->engine->completeTask($this->h->tasks->tasksOf($instance->id)[0]->id, self::actor('ida'));
        self::assertSame(InstanceStatus::Rejected, $done->status);

        $other = $this->h->engine->reject($this->open($this->submitted())->id, self::actor('lea'));
        self::assertSame(InstanceStatus::Cancelled, $this->h->engine->cancel($other->id)->status);
    }

    /** Scheitert ein Schritt danach, ist er fehlgeschlagen; fortgesetzt endet er als abgelehnt (#17). */
    public function testAFailureOnThePathCanBeResumed(): void
    {
        $this->h = new EngineHarness(new EngineOptions(maxAttempts: 1));
        $this->h->define(['steps' => ['absage' => ['action' => 'kaputt', 'transitions' => [['to' => 'ende']]]] + ApprovalDefinitions::mitAbsage()['steps']] + ApprovalDefinitions::mitAbsage(), validate: false);
        $instance = $this->h->engine->reject($this->open($this->submitted())->id, self::actor('lea'));
        self::assertSame(InstanceStatus::Failed, $instance->status);

        $this->h->actions->register('kaputt', new class () implements ActionInterface {
            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                return ActionResult::of();
            }
        });
        self::assertSame(InstanceStatus::Rejected, $this->h->engine->resume($instance->id)->status);
    }

    public function testHistoryNamesThePersonButNotTheCommentAndTheAuditHasBoth(): void
    {
        $instance = $this->submitted();
        $approval = $this->open($instance);
        $this->h->engine->reject($approval->id, self::actor('lea'), 'Beleg fehlt');

        self::assertSame(
            ['approvalId' => $approval->id, 'role' => 'leitung', 'level' => 1, 'actorId' => 'lea'],
            $this->h->repo->lastHistory($instance->id)->detail,
        );
        self::assertCount(1, $this->h->audit->entries);
        $entry = $this->h->audit->entries[0];
        self::assertSame(['rejected', 'approval', (string) $approval->id, 'lea'], [$entry->action, $entry->objectType, $entry->objectId, $entry->actor->id]);
        self::assertSame(
            ['instanceId' => $instance->id, 'step' => 'freigabe1', 'role' => 'leitung', 'level' => 1, 'comment' => 'Beleg fehlt'],
            $entry->detail,
        );
    }

    public function testOnlyTheRoleOfTheStepMayDecide(): void
    {
        $id = $this->open($this->submitted())->id;

        $this->assertDenied(ApprovalDenial::Role, fn () => $this->h->engine->approve($id, self::actor('fin')));
        $this->assertDenied(ApprovalDenial::Role, fn () => $this->h->engine->reject($id, self::actor('fremd')));
        self::assertTrue($this->h->approvals->findApproval($id)?->isOpen());
        self::assertSame([], $this->h->audit->entries);
    }

    public function testWhoSubmittedTheFormMayNeitherApproveNorReject(): void
    {
        $id = $this->open($this->submitted(by: 'leo'))->id;

        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->approve($id, self::actor('leo')));
        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->reject($id, self::actor('leo')));
        self::assertSame('freigabe2', $this->h->engine->approve($id, self::actor('lea'))->currentStep);
    }

    public function testTheSamePersonMayNotGiveBothLevels(): void
    {
        $instance = $this->submitted();
        $this->h->engine->approve($this->open($instance)->id, self::actor('leo'));
        $second = $this->open($instance)->id;

        $this->assertDenied(ApprovalDenial::OtherLevel, fn () => $this->h->engine->approve($second, self::actor('leo')));
        self::assertSame(InstanceStatus::Completed, $this->h->engine->approve($second, self::actor('nina'))->status);
    }

    public function testTheHostRecognisesAPersonWithSeveralIds(): void
    {
        $this->h->approvers->aliases = [['link:leo', 'leo'], ['leo', 'nina']];
        $instance = $this->submitted(by: 'link:leo');
        $first = $this->open($instance)->id;
        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->approve($first, self::actor('leo')));

        $other = $this->submitted();
        $this->h->engine->approve($this->open($other)->id, self::actor('leo'));
        $this->assertDenied(ApprovalDenial::OtherLevel, fn () => $this->h->engine->approve($this->open($other)->id, self::actor('nina')));
    }

    /** Auch wer nur einen abgelehnten Versuch beisteuerte: dessen Werte stehen im Kontext. */
    public function testEveryoneWhoEnteredDataCountsAsSubmitter(): void
    {
        $id = $this->h->engine->start('spesen')->id;
        try {
            $this->h->engine->handleEvent($id, 'einreichen', ['ahv' => '756'], actor: self::actor('leo'));
            self::fail('Pflichtfeld fehlt');
        } catch (InputRejectedException) {
        }
        $instance = $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 5], actor: self::actor('erika'));

        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->approve($this->open($instance)->id, self::actor('leo')));
        self::assertSame(['leo', 'erika'], $this->h->reload($id)->submitters());
        self::assertArrayNotHasKey('__submittedBy', $instance->publicContext());
    }

    public function testRepeatingTheSameDecisionHasNoEffect(): void
    {
        $instance = $this->submitted();
        $id = $this->open($instance)->id;
        $this->h->engine->approve($id, self::actor('lea'), 'ok');
        $history = count($this->h->repo->findHistory($instance->id));

        $again = $this->h->engine->approve($id, self::actor('lea'), 'anders');

        self::assertSame('freigabe2', $again->currentStep);
        self::assertCount($history, $this->h->repo->findHistory($instance->id));
        self::assertSame('ok', $this->h->approvals->findApproval($id)?->comment);
        self::assertCount(1, $this->h->audit->entries);
    }

    public function testADecidedApprovalCannotBeDecidedDifferently(): void
    {
        $id = $this->open($this->submitted())->id;
        $this->h->engine->approve($id, self::actor('lea'));

        $this->assertInvalidState(fn () => $this->h->engine->reject($id, self::actor('lea')));
        $this->assertInvalidState(fn () => $this->h->engine->approve($id, self::actor('nina')));
        // Ohne Rolle erfährt niemand, wie entschieden wurde.
        $this->assertDenied(ApprovalDenial::Role, fn () => $this->h->engine->approve($id, self::actor('fremd')));
    }

    public function testCancellingClosesTheOpenApproval(): void
    {
        $instance = $this->submitted();
        $id = $this->open($instance)->id;
        $this->h->engine->cancel($instance->id);

        self::assertSame(ApprovalState::Skipped, $this->h->approvals->findApproval($id)?->state);
        $this->assertInvalidState(fn () => $this->h->engine->approve($id, self::actor('lea')));
        self::assertSame(InstanceStatus::Cancelled, $this->h->reload($instance->id)->status);
    }

    /**
     * Ein verspätetes Schreiben (zwei gleichzeitige Eingaben) bringt den Durchlauf mit anderen
     * Daten noch einmal zur Freigabe: die alte gilt dafür nicht.
     */
    public function testAnApprovalOnlyCoversTheDataItWasRequestedFor(): void
    {
        $id = $this->h->engine->start('spesen')->id;
        $stale = $this->h->reload($id);
        $first = $this->open($this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 5], actor: self::actor('erika')))->id;
        $this->h->repo->saveInstance($stale);

        // Solange der Durchlauf nicht bei dieser Freigabe steht, gilt kein Entscheid.
        $this->assertInvalidState(fn () => $this->h->engine->approve($first, self::actor('lea')));

        $second = $this->open($this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 5000], actor: self::actor('erika')))->id;
        self::assertNotSame($first, $second);
        $this->assertInvalidState(fn () => $this->h->engine->approve($first, self::actor('lea')));
        $this->h->engine->approve($second, self::actor('lea'));

        $this->h->repo->saveInstance($stale);
        $again = $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 9000], actor: self::actor('erika'));
        self::assertSame('freigabe1', $again->currentStep, 'früher Freigegebenes zählt nicht für neue Daten');
        self::assertCount(1, array_filter($this->h->approvals->approvalsOf($id), static fn (Approval $a): bool => $a->isOpen()));
    }

    /**
     * Mit dem Entscheid steht der Durchlauf gespeichert am nächsten Schritt; nach einem
     * Absturz direkt danach macht der Hintergrundlauf dort weiter.
     */
    public function testACrashAfterTheDecisionIsResumed(): void
    {
        $instance = $this->submitted();
        $saved = null;
        $this->h->approvalListener->onCall = function (string $call) use ($instance, &$saved): void {
            if ($call === 'approved freigabe1') {
                $saved = clone $this->h->reload($instance->id);
            }
        };
        $this->h->engine->approve($this->open($instance)->id, self::actor('lea'));

        self::assertInstanceOf(WorkflowInstance::class, $saved);
        self::assertSame(['freigabe2', InstanceStatus::Running], [$saved->currentStep, $saved->status]);
        $this->h->repo->saveInstance($saved);
        $this->h->engine->advance($saved);
        self::assertSame(InstanceStatus::WaitingEvent, $this->h->reload($instance->id)->status);
        self::assertCount(1, array_filter($this->h->approvals->approvalsOf($instance->id), static fn (Approval $a): bool => $a->isOpen()));
    }

    /** Abgebrochen zwischen Entscheid und nächster Stufe: es bleibt beim Abbruch. */
    public function testACancellationBeforeTheNextLevelWins(): void
    {
        $instance = $this->submitted();
        $this->h->approvalListener->onCall = function (string $call) use ($instance): void {
            if ($call === 'approved freigabe1') {
                $this->h->engine->cancel($instance->id);
            }
        };
        $result = $this->h->engine->approve($this->open($instance)->id, self::actor('lea'));

        self::assertSame(InstanceStatus::Cancelled, $result->status);
        self::assertSame(InstanceStatus::Cancelled, $this->h->reload($instance->id)->status);
        self::assertCount(1, $this->h->approvals->approvalsOf($instance->id));
    }

    public function testAnEventCannotPassAnApproval(): void
    {
        $instance = $this->submitted();

        $this->assertInvalidState(fn () => $this->h->engine->handleEvent($instance->id, 'einreichen', actor: self::actor('lea')));
        self::assertFalse($this->h->engine->canGoBack($instance));
    }

    public function testGoingBackStopsAtAnApproval(): void
    {
        $form = ['type' => 'interactive', 'ui' => ['back' => true, 'fields' => [['name' => 'a', 'type' => 'text']]]];
        $this->h->define(['id' => 'zurueck', 'startStep' => 'eins', 'steps' => [
            'eins' => $form + ['transitions' => [['to' => 'freigabe', 'event' => 'weiter']]],
            'freigabe' => ['type' => 'approval', 'role' => 'leitung', 'ui' => ['back' => true], 'transitions' => [['to' => 'zwei']]],
            'zwei' => $form + ['transitions' => [['to' => 'drei', 'event' => 'weiter']]],
            'drei' => $form + ['transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]]);
        $id = $this->h->engine->start('zurueck')->id;
        $instance = $this->h->engine->handleEvent($id, 'weiter');
        self::assertFalse($this->h->engine->canGoBack($instance), 'eingereicht ist eingereicht');

        $instance = $this->h->engine->approve($this->open($instance)->id, self::actor('lea'));
        self::assertSame('zwei', $instance->currentStep);
        self::assertFalse($this->h->engine->canGoBack($instance), 'nicht hinter die Freigabe');

        $instance = $this->h->engine->handleEvent($id, 'weiter');
        self::assertTrue($this->h->engine->canGoBack($instance));
        self::assertSame('zwei', $this->h->engine->goBack($id)->currentStep);
    }

    public function testARejectedChildWakesItsParentAndSubmittersCarryOver(): void
    {
        $this->h->define(['id' => 'eltern', 'startStep' => 'vorher', 'steps' => [
            'vorher' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'v', 'type' => 'text']]], 'transitions' => [['to' => 'kind', 'event' => 'weiter']]],
            'kind' => [
                'action' => 'start_workflow',
                'config' => ['workflowId' => 'spesen', 'waitForCompletion' => true],
                'transitions' => [
                    ['to' => 'abgelehnt', 'when' => "context['subWorkflow']['status'] == 'rejected'"],
                    ['to' => 'nachher'],
                ],
            ],
            'nachher' => ['type' => 'approval', 'role' => 'leitung'],
            'abgelehnt' => [],
        ]]);
        $child = function (): string {
            $parent = $this->h->engine->start('eltern');
            $parent = $this->h->engine->handleEvent($parent->id, 'weiter', actor: self::actor('leo'));

            return (string) $parent->awaitedChildId();
        };

        $first = $child();
        $instance = $this->h->engine->handleEvent($first, 'einreichen', ['betrag' => 1], actor: self::actor('erika'));
        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->approve($this->open($instance)->id, self::actor('leo')));
        $this->h->engine->reject($this->open($instance)->id, self::actor('lea'));
        $parent = $this->h->reload((string) $instance->parentId());
        self::assertSame(['abgelehnt', InstanceStatus::Completed], [$parent->currentStep, $parent->status]);

        // Die Eingaben im Kind zählen auch für die Freigabe im Eltern-Ablauf.
        $second = $this->h->engine->handleEvent($child(), 'einreichen', ['betrag' => 1], actor: self::actor('nina'));
        $this->h->engine->approve($this->open($second)->id, self::actor('lea'));
        $this->h->engine->approve($this->open($second)->id, self::actor('fin'));
        $parent = $this->h->reload((string) $second->parentId());
        self::assertSame('nachher', $parent->currentStep);
        $this->assertDenied(ApprovalDenial::Submitter, fn () => $this->h->engine->approve($this->open($parent)->id, self::actor('nina')));
    }

    /** Der Eltern-Ablauf wartet, bis der eigene Weg zu Ende ist, und erfährt dann «abgelehnt» samt Grund. */
    public function testAChildWithItsOwnPathEndsAsRejectedForItsParent(): void
    {
        $this->h->define(ApprovalDefinitions::mitAbsage());
        $this->h->define(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'spesen', 'waitForCompletion' => true], 'transitions' => [
                ['to' => 'abgelehnt', 'when' => "context['subWorkflow']['status'] == 'rejected' and context['subWorkflow']['context']['rejection']['comment'] == 'nein'"],
                ['to' => 'nachher'],
            ]],
            'nachher' => [],
            'abgelehnt' => [],
        ]]);
        $parent = $this->h->engine->start('eltern');
        $child = $this->h->engine->handleEvent((string) $parent->awaitedChildId(), 'einreichen', ['betrag' => 1], actor: self::actor('erika'));

        $this->h->engine->reject($this->open($child)->id, self::actor('lea'), 'nein');

        $parent = $this->h->reload($parent->id);
        self::assertSame(['abgelehnt', InstanceStatus::Completed], [$parent->currentStep, $parent->status]);
        self::assertStringNotContainsString('nein', json_encode($parent->visibleContext(), JSON_THROW_ON_ERROR));
    }

    public function testABrokenListenerDoesNotStopTheWorkflow(): void
    {
        $this->h->approvalListener->broken = true;
        $instance = $this->submitted();
        $after = $this->h->engine->approve($this->open($instance)->id, self::actor('lea'));

        self::assertSame('freigabe2', $after->currentStep);
        $errors = array_filter($this->h->repo->findHistory($instance->id), static fn ($e): bool => $e->kind === HistoryKind::Error);
        self::assertCount(3, $errors);
        self::assertStringNotContainsString('geheim', json_encode($errors, JSON_THROW_ON_ERROR));
    }

    public function testTheCommentIsLimited(): void
    {
        $id = $this->open($this->submitted())->id;
        $this->h->engine->approve($id, self::actor('lea'), str_repeat('ä', Approval::COMMENT_MAX));
        self::assertSame(Approval::COMMENT_MAX, mb_strlen((string) $this->h->approvals->findApproval($id)?->comment));

        $this->expectException(InputRejectedException::class);
        $this->h->engine->approve($id + 1, self::actor('fin'), str_repeat('ä', Approval::COMMENT_MAX + 1));
    }

    public function testAnOverlappingSubmissionDoesNotRevertADecision(): void
    {
        $id = $this->slowForm();
        $this->during = function () use ($id): void {
            $open = $this->open($this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 1], actor: self::actor('erika')));
            $this->h->engine->reject($open->id, self::actor('lea'));
        };

        $this->assertInvalidState(fn () => $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 2], actor: self::actor('max')));

        $instance = $this->h->reload($id);
        self::assertSame([InstanceStatus::Rejected, 1, ['erika']], [$instance->status, $instance->context['betrag'], $instance->submitters()]);
        self::assertCount(1, $this->h->approvals->approvalsOf($id));
    }

    public function testAnOverlappingDoubleClickAppliesOnce(): void
    {
        $id = $this->slowForm();
        $submit = fn (): WorkflowInstance => $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 1], 'klick-1', self::actor('erika'));
        $this->during = $submit;

        self::assertSame('freigabe1', $submit()->currentStep);
        self::assertCount(1, $this->h->approvals->approvalsOf($id));
    }

    public function testUnknownApproval(): void
    {
        $this->expectException(NotFoundException::class);
        $this->h->engine->approve(99, self::actor('lea'));
    }

    public function testWithoutApprovalsInTheHostTheInstanceFailsVisibly(): void
    {
        $this->h = new EngineHarness(withApprovals: false);
        $this->h->define(ApprovalDefinitions::spesen());
        $instance = $this->submitted();

        self::assertSame(InstanceStatus::Failed, $instance->status);
        self::assertStringContainsString('nicht eingerichtet', (string) $instance->lastError);
        $this->assertInvalidState(fn () => $this->h->engine->approve(1, self::actor('lea')));
    }

    private function submitted(string $definition = 'spesen', string $by = 'erika'): WorkflowInstance
    {
        $id = $this->h->engine->start($definition)->id;

        return $this->h->engine->handleEvent($id, 'einreichen', ['betrag' => 120, 'ahv' => '756.1'], actor: self::actor($by));
    }

    /**
     * Ein Formular mit langsamer Aktion: {@see $during} läuft einmal, während die erste
     * Einreichung noch in der Aktion steckt.
     */
    private function slowForm(): string
    {
        $run = function (): void {
            [$call, $this->during] = [$this->during, null];
            if ($call !== null) {
                $call();
            }
        };
        $this->h->actions->register('langsam', new class ($run) implements ActionInterface {
            public function __construct(private readonly \Closure $run)
            {
            }

            public function label(): string
            {
                return 'Langsam';
            }

            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                ($this->run)();

                return ActionResult::of([]);
            }
        });
        $form = ApprovalDefinitions::spesen()['steps']['formular'];
        $this->h->define(ApprovalDefinitions::spesenWith(['formular' => ['action' => 'langsam'] + $form], 'langsam'));

        return $this->h->engine->start('langsam')->id;
    }

    private function open(WorkflowInstance $instance): Approval
    {
        $all = $this->h->approvals->approvalsOf($instance->id);

        return $all[count($all) - 1] ?? throw new \LogicException('Keine Freigabe.');
    }

    private static function actor(string $id): Actor
    {
        return new Actor($id, ucfirst($id));
    }

    /**
     * @param \Closure(): mixed $call
     */
    private function assertDenied(ApprovalDenial $reason, \Closure $call): void
    {
        try {
            $call();
        } catch (ApprovalDeniedException $e) {
            self::assertSame($reason, $e->reason);

            return;
        }
        self::fail('Entscheid wurde nicht abgewiesen.');
    }

    /**
     * @param \Closure(): mixed $call
     */
    private function assertInvalidState(\Closure $call): void
    {
        try {
            $call();
        } catch (InvalidStateException) {
            $this->addToAssertionCount(1);

            return;
        }
        self::fail('InvalidStateException erwartet.');
    }

    /** @phpstan-impure */
    private function mails(): int
    {
        return count($this->h->mailer->sent);
    }
}
