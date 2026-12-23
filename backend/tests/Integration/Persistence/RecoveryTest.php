<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Contracts\PermanentFailureInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\RunnerStats;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\FlakyContentCipher;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/** Fehlgeschlagene fortsetzen, verlorene Rückgaben nachholen, Unlesbares anzeigen (#17, ADR 25). */
final class RecoveryTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const int INSTANCES = 12;

    private bool $broken = true;

    private bool $loseReturn = false;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = $this->harness();
        $mail = static fn (string $to): array => ['action' => 'send_email', 'transitions' => [['to' => $to]]];
        $this->define('lauf', ['mail' => $mail('ende'), 'ende' => []]);
        $this->define('kind', ['form' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter'], ['to' => 'mail', 'event' => 'mail']]], 'mail' => $mail('ende'), 'ende' => []]);
        $this->define('eltern', [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'mail']]],
            'mail' => $mail('danach'),
            'danach' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]);
        // Der Prozess «stirbt», sobald er den wartenden Eltern-Ablauf für die Rückgabe sperren will.
        $this->connection()->beforeExecuting(function (string $query, array $bindings): void {
            $id = $bindings[0] ?? null;
            if ($this->loseReturn && str_starts_with($query, 'update') && is_string($id) && $bindings === [$id, $id]
                && $this->h->workflows->findInstance($id)?->awaitedChildId() !== null) {
                $this->loseReturn = false;
                throw new \RuntimeException('abgestürzt');
            }
        });
    }

    /** Ein Ablauf, der nur ausprobiert wurde (#115): scheitern, abbrechen, löschen, auch ohne Subjekt. */
    public function testAfterCancellingTheFailedTheWorkflowCanBeDeleted(): void
    {
        $repo = $this->h->workflows;
        $remover = new WorkflowRemover($repo);
        $ids = [
            $this->h->engine->start('eltern', [])->id,
            $this->h->engine->start('eltern', [], 'person', 'P-1')->id,
        ];
        foreach ($ids as $id) {
            $this->h->engine->handleEvent((string) $this->reload($id)->awaitedChildId(), 'mail');
        }
        $failed = array_map(static fn (InstanceSummary $i): string => $i->id, $repo->listInstances(new InstanceFilter(status: InstanceStatus::Failed)));
        self::assertCount(4, $failed, 'Kind und Eltern-Ablauf, je zweimal');
        foreach (['eltern', 'kind'] as $definition) {
            $repo->save($repo->findDefinition($definition), DefinitionStatus::Inactive);
        }

        foreach (['eltern', 'kind'] as $definition) {
            $refusal = $remover->delete($definition, $this->revision($definition));
            self::assertSame('Es gibt noch offene Durchläufe: 2 fehlgeschlagen (fortsetzen oder abbrechen).', $refusal?->message());
        }
        foreach ($failed as $id) {
            $this->h->engine->cancel($id);
        }
        foreach (['eltern', 'kind'] as $definition) {
            self::assertSame(['running' => 0, 'failed' => 0], $repo->openInstances($definition));
            self::assertNull($remover->delete($definition, $this->revision($definition)));
        }
        foreach ($failed as $id) {
            self::assertSame(InstanceStatus::Cancelled, $this->reload($id)->status);
            self::assertNotSame([], $repo->findHistory($id));
        }
    }

    private function revision(string $definition): string
    {
        $newest = $this->h->workflows->versions($definition)[0];

        return DefinitionRevision::of($newest->version, $newest->status, (string) $this->h->workflows->findJson($definition, $newest->version));
    }

    /** Zwei Personen klicken zugleich: Es gibt eine Fortsetzung, und die Aktion läuft einmal. */
    public function testTwoProcessesResumeOnce(): void
    {
        $ids = $this->failed();

        $results = $this->workers([['resume', 'user:7', $ids], ['resume', 'user:8', $ids]]);

        foreach ($ids as $i => $id) {
            self::assertEqualsCanonicalizing(['ok', 'InvalidStateException'], [$results[0][$i], $results[1][$i]]);
            self::assertSame(InstanceStatus::Completed, $this->reload($id)->status);
            self::assertSame(['resumed' => 1, 'action' => 1], $this->counted($id, 'resumed', 'action'));
        }
    }

    /** Wer zuerst kommt, gilt; leer ist er danach immer, und nichts lebt wieder auf. */
    public function testResumingWhileTheSubjectIsErased(): void
    {
        $ids = $this->failed();

        putenv('WF_TEST_SLOW=15');
        try {
            $results = $this->workers([['resume', 'user:7', $ids], ['erase', '-', $ids]]);
        } finally {
            putenv('WF_TEST_SLOW');
        }

        foreach ($ids as $i => $id) {
            $instance = $this->reload($id);
            self::assertSame('ok', $results[1][$i]);
            self::assertTrue($instance->isErased());
            self::assertSame([], $instance->publicContext());
            $resumed = $results[0][$i] === 'ok';
            self::assertSame($resumed ? 1 : 0, $this->counted($id, 'resumed')['resumed']);
            self::assertContains($instance->status, $resumed ? [InstanceStatus::Cancelled, InstanceStatus::Completed] : [InstanceStatus::Failed]);
        }
    }

    public function testAnErasedInstanceIsNotOfferedForResuming(): void
    {
        [$erased, $failed] = $this->failed(2);
        (new SubjectEraser($this->h->workflows, $this->h->approvals, $this->h->audit))->erase('person', '0', 'gelöscht');

        $resumable = [];
        foreach ($this->h->workflows->listInstances(new InstanceFilter()) as $row) {
            self::assertSame(InstanceStatus::Failed, $row->status);
            $resumable[$row->id] = $row->resumable;
        }
        self::assertEquals([$erased => false, $failed => true], $resumable);
        self::assertNull($this->reload($failed)->context[ContextKeys::ERASED] ?? null);
    }

    /**
     * @return iterable<string, array{string, string, string}> Ereignis am Kind, danach am Kind, Endzustand für den Eltern-Ablauf
     */
    public static function lostReturns(): iterable
    {
        yield 'fertig' => ['weiter', '', 'completed'];
        yield 'fehlgeschlagen' => ['mail', '', 'failed'];
        yield 'fertig und gelöscht' => ['weiter', 'delete', 'cancelled'];
        yield 'fertig und geleert' => ['weiter', 'erase', 'cancelled'];
    }

    #[DataProvider('lostReturns')]
    public function testTheBackgroundRunHandsOverALostResult(string $event, string $then, string $status): void
    {
        [$parent, $child] = $this->lostReturn($event);
        if ($then === 'delete') {
            $this->connection()->table('wf_instance')->where('id', $child)->delete();
        }
        if ($then === 'erase') {
            $this->connection()->table('wf_instance')->where('id', $child)->update(['context' => json_encode([ContextKeys::ERASED => ['children' => []]])]);
        }
        $this->broken = false;

        $stats = $this->tick();

        self::assertSame([1, 0], [$stats->woken, $stats->errors]);
        $after = $this->reload($parent);
        $sub = $after->context['subWorkflow'] ?? null;
        self::assertIsArray($sub);
        self::assertSame(['danach', InstanceStatus::WaitingEvent, $child, 'kind', $status], [$after->currentStep, $after->status, $sub['id'], $sub['definitionId'], $sub['status']]);
        self::assertSame(0, $this->tick()->woken);
        self::assertSame(['subworkflow_done' => 1, 'action' => 2], $this->counted($parent, 'subworkflow_done', 'action'));
    }

    /** Scheitert auch der Hintergrundlauf einmal, holt es der nächste nach. */
    public function testALostResultIsRetriedByTheNextRun(): void
    {
        [$parent] = $this->lostReturn('weiter');
        $this->broken = false;
        $this->loseReturn = true;

        self::assertSame([0, 1], [($first = $this->tick())->woken, $first->errors]);
        self::assertSame(1, $this->tick()->woken);
        self::assertSame('danach', $this->reload($parent)->currentStep);
    }

    public function testSeveralProcessesHandOverALostResultOnce(): void
    {
        $parents = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $parents[] = $this->lostReturn('weiter')[0];
        }

        $results = $this->workers([['wake', '-', $parents], ['wake', '-', $parents], ['wake', '-', $parents]]);

        foreach ($parents as $i => $parent) {
            self::assertEqualsCanonicalizing(['ok', 'LogicException', 'LogicException'], array_column($results, $i));
            self::assertSame('danach', $this->reload($parent)->currentStep);
            // Kind gestartet, danach die Mail einmal
            self::assertSame(['subworkflow_done' => 1, 'action' => 2], $this->counted($parent, 'subworkflow_done', 'action'));
        }
    }

    /** Wer zu Recht wartet, bleibt unberührt, und viele davon kosten wenig. */
    public function testParentsWithARunningChildStayAndCostFewQueries(): void
    {
        $context = json_encode([ContextKeys::AWAIT_WORKFLOW => $this->h->engine->start('kind')->id]);
        $rows = [];
        for ($i = 0; $i < 450; ++$i) {
            $rows[] = ['id' => sprintf('00000000-0000-4000-8000-%012d', $i), 'definition_id' => 'eltern', 'definition_ver' => 1, 'current_step' => 'kind',
                'status' => 'waiting_event', 'context' => $context, 'attempts' => 0, 'created_at' => '2026-10-01 00:00:00', 'updated_at' => '2026-10-01 00:00:00'];
        }
        foreach (array_chunk($rows, 50) as $chunk) {
            $this->connection()->table('wf_instance')->insert($chunk);
        }

        $this->connection()->enableQueryLog();
        self::assertSame([], iterator_to_array($this->h->workflows->parentsOfFinishedChildren(), false));
        self::assertCount(6, $this->connection()->getQueryLog());
        $this->connection()->disableQueryLog();
        self::assertSame(0, $this->tick()->woken);
    }

    /** Der Schlüsseldienst fällt genau bei der Rückgabe aus: sichtbar, und danach geht es von selbst weiter. */
    public function testAParentBlockedByTheCipherIsMarkedUntilItGoesOn(): void
    {
        $this->broken = false;
        $cipher = new FlakyContentCipher();
        $this->h = $this->harness($cipher);
        [$parent] = $this->lostReturn('weiter', ['name' => 'GEHEIM']);
        $before = $this->connection()->table('wf_instance')->where('id', $parent)->value('updated_at');
        $this->h->clock->advance('+1 minute');
        $since = $this->h->clock->now();

        for ($i = 0; $i < 3; ++$i) {
            $cipher->failures = 1;
            self::assertSame([0, 1], [($stats = $this->tick())->woken, $stats->errors]);
            $this->h->clock->advance('+1 minute');
        }
        self::assertEquals($since, $this->summary($parent)->blockedSince, 'seit dem ersten Mal');
        self::assertSame($before, $this->connection()->table('wf_instance')->where('id', $parent)->value('updated_at'));

        self::assertSame(1, $this->tick()->woken);
        self::assertNull($this->summary($parent)->blockedSince);
        self::assertSame(['danach', 'GEHEIM'], [$this->reload($parent)->currentStep, $this->reload($parent)->publicContext()['name'] ?? null]);
        self::assertArrayNotHasKey(ContextKeys::BLOCKED, $this->reload($parent)->context);
    }

    // ------------------------------------------------------------ Hilfen

    private function harness(?FlakyContentCipher $cipher = null): DatabaseApprovalEngine
    {
        return new DatabaseApprovalEngine($this->connection(), duringAction: function (): void {
            if ($this->broken) {
                throw new class ('kaputt') extends \RuntimeException implements PermanentFailureInterface {};
            }
        }, cipher: $cipher);
    }

    private function tick(): RunnerStats
    {
        return (new WorkflowRunner($this->h->engine, $this->h->workflows, new InMemoryTriggerLock(), $this->h->clock, new ArrayLogger()))->tick();
    }

    /**
     * @return list<string>
     */
    private function failed(int $count = self::INSTANCES): array
    {
        $ids = [];
        for ($i = 0; $i < $count; ++$i) {
            $instance = $this->h->engine->start('lauf', ['name' => 'Berta'], 'person', (string) $i);
            self::assertSame(InstanceStatus::Failed, $instance->status);
            $ids[] = $instance->id;
        }

        return $ids;
    }

    /**
     * @param array<string, mixed> $context
     *
     * @return array{string, string} wartender Eltern-Ablauf und sein beendetes Kind
     */
    private function lostReturn(string $event, array $context = []): array
    {
        $parent = $this->h->engine->start('eltern', $context);
        $child = (string) $parent->awaitedChildId();
        $this->loseReturn = true;
        try {
            $this->h->engine->handleEvent($child, $event);
            self::fail('Die Rückgabe fiel nicht aus.');
        } catch (\RuntimeException $e) {
            self::assertSame('abgestürzt', $e->getMessage());
        }
        self::assertTrue($this->reload($child)->isFinished());
        self::assertSame($child, $this->reload($parent->id)->awaitedChildId());

        return [$parent->id, $child];
    }

    /**
     * @return array<string, int>
     */
    private function counted(string $id, string ...$kinds): array
    {
        $all = array_map(static fn ($e): string => $e->kind->value, $this->h->workflows->findHistory($id));

        return array_combine($kinds, array_map(static fn (string $kind): int => count(array_keys($all, $kind, true)), $kinds));
    }

    private function summary(string $id): InstanceSummary
    {
        foreach ($this->h->workflows->listInstances(new InstanceFilter()) as $row) {
            if ($row->id === $id) {
                return $row;
            }
        }
        self::fail('Durchlauf fehlt.');
    }

    private function reload(string $id): WorkflowInstance
    {
        return $this->h->workflows->findInstance($id) ?? self::fail('Durchlauf fehlt.');
    }

    /**
     * @param array<string, mixed> $steps
     */
    private function define(string $id, array $steps): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => $id, 'name' => $id, 'startStep' => array_key_first($steps), 'steps' => $steps]), DefinitionStatus::Active);
    }
}
