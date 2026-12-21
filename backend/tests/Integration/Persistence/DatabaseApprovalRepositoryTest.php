<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Approval\OpenApproval;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Ablage der Freigaben (#50, ADR 18). */
final class DatabaseApprovalRepositoryTest extends IntegrationTestCase
{
    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());
        $this->h->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::spesen()), DefinitionStatus::Active);
    }

    public function testRoundTrip(): void
    {
        $instance = $this->instance('01');
        $saved = $this->request($instance, 'leitung', '+7 days');

        self::assertGreaterThan(0, $saved->id);
        self::assertEquals($saved, $this->h->approvals->findApproval($saved->id));
        self::assertNull($this->h->approvals->findApproval($saved->id + 1));

        $decided = $saved->decided(ApprovalState::Approved, new Actor('lea', 'Lea Ö.'), "Zeile 1\nZeile 2 ✓", $this->h->clock->now());
        self::assertTrue($this->h->approvals->decide($decided));
        self::assertEquals($decided, $this->h->approvals->findApproval($saved->id));
        self::assertFalse($this->h->approvals->decide($decided), 'nur einmal');
        self::assertEquals([$decided], $this->h->approvals->approvalsOf($instance));
    }

    public function testSkippingClosesOnlyOpenOnesOfThisInstance(): void
    {
        [$a, $b] = [$this->instance('01'), $this->instance('02')];
        $done = $this->request($a, 'leitung');
        $this->h->approvals->decide($done->decided(ApprovalState::Rejected, new Actor('lea', 'Lea'), null, $this->h->clock->now()));
        $open = $this->request($a, 'leitung');
        $other = $this->request($b, 'leitung');

        $this->h->approvals->skipOpen($a);

        self::assertSame(ApprovalState::Rejected, $this->h->approvals->findApproval($done->id)?->state);
        self::assertSame(ApprovalState::Skipped, $this->h->approvals->findApproval($open->id)?->state);
        self::assertSame(ApprovalState::Open, $this->h->approvals->findApproval($other->id)?->state);
    }

    public function testOpenForSortsByDueDateAndPages(): void
    {
        $instance = $this->instance('01');
        $ids = [];
        foreach (['spät' => '+9 days', 'ohne1' => null, 'früh' => '+1 day', 'ohne2' => null] as $name => $due) {
            $ids[$name] = $this->request($instance, 'leitung', $due)->id;
        }
        $this->request($instance, 'finanzen');
        $this->request($instance, 'Leitung');

        $order = [$ids['früh'], $ids['spät'], $ids['ohne1'], $ids['ohne2']];
        self::assertSame($order, $this->ids(['leitung']));
        for ($limit = 1; $limit <= 4; ++$limit) {
            for ($offset = 0; $offset <= 4; ++$offset) {
                self::assertSame(array_slice($order, $offset, $limit), $this->ids(['leitung'], $limit, $offset), "{$limit}/{$offset}");
            }
        }
        self::assertSame(4, $this->h->approvals->countOpenFor(['leitung']));
        self::assertSame(5, $this->h->approvals->countOpenFor(['leitung', 'finanzen']));
        self::assertSame([[], 0], [$this->ids([]), $this->h->approvals->countOpenFor([])]);

        $first = $this->h->approvals->openFor(['leitung'])[0];
        self::assertSame(['spesen', 1, 'Spesen', 'antrag', 'A-01'], [$first->definitionId, $first->definitionVersion, $first->definitionName, $first->subjectType, $first->subjectId]);
    }

    public function testDeletingAnInstanceDeletesItsApprovals(): void
    {
        $instance = $this->instance('01');
        $id = $this->request($instance, 'leitung')->id;

        $this->connection()->table('wf_instance')->where('id', $instance)->delete();

        self::assertNull($this->h->approvals->findApproval($id));
    }

    public function testAnExceptionRollsEverythingBack(): void
    {
        $instance = $this->instance('01');
        try {
            $this->h->approvals->exclusively($instance, function () use ($instance): never {
                $this->request($instance, 'leitung');
                throw new \RuntimeException('Abbruch');
            });
        } catch (\RuntimeException $e) {
            self::assertSame('Abbruch', $e->getMessage());
        }
        self::assertSame([], $this->h->approvals->approvalsOf($instance));
    }

    public function testTheWholeFlowOnTheDatabase(): void
    {
        $instance = $this->h->engine->start('spesen');
        $this->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => 120], actor: new Actor('max', 'Max'));
        $this->h->engine->approve($this->h->approvals->approvalsOf($instance->id)[0]->id, new Actor('lea', 'Lea'), 'gut');
        $done = $this->h->engine->approve($this->h->approvals->approvalsOf($instance->id)[1]->id, new Actor('fin', 'Fin'));

        self::assertSame(InstanceStatus::Completed, $done->status);
        self::assertSame(InstanceStatus::Completed, $this->h->workflows->findInstance($instance->id)?->status);
        $kinds = array_map(static fn ($e): HistoryKind => $e->kind, $this->h->workflows->findHistory($instance->id));
        self::assertCount(2, array_keys($kinds, HistoryKind::Approved, true));
        self::assertCount(2, array_keys($kinds, HistoryKind::WaitApproval, true));
        self::assertSame(2, $this->connection()->table('wf_audit')->where('object_type', 'approval')->count());
    }

    /**
     * @param list<string> $roles
     *
     * @return list<int>
     */
    private function ids(array $roles, int $limit = 50, int $offset = 0): array
    {
        return array_map(static fn (OpenApproval $o): int => $o->approval->id, $this->h->approvals->openFor($roles, $limit, $offset));
    }

    private function instance(string $suffix): string
    {
        $id = "00000000-0000-4000-8000-0000000000{$suffix}";
        $this->h->workflows->saveInstance(new WorkflowInstance($id, 'spesen', 1, 'freigabe1', InstanceStatus::WaitingEvent, subjectType: 'antrag', subjectId: "A-{$suffix}"));

        return $id;
    }

    private function request(string $instanceId, string $role, ?string $due = null): Approval
    {
        $now = $this->h->clock->now();

        return $this->h->approvals->request(new Approval(0, $instanceId, 'freigabe1', 'Freigabe', $role, 1, ApprovalState::Open, $now, $due === null ? null : $now->modify($due)));
    }
}
