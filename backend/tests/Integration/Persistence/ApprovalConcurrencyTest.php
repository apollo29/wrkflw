<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/**
 * Gleichzeitige Entscheide aus zwei Prozessen (#50, ADR 18): je Freigabe gilt genau einer,
 * und der Ablauf geht genau einmal weiter.
 */
final class ApprovalConcurrencyTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const int INSTANCES = 25;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());
        $this->h->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::spesen()), DefinitionStatus::Active);
    }

    /**
     * @return iterable<string, array{array{string, string}, array{string, string}}>
     */
    public static function races(): iterable
    {
        yield 'zwei Freigaben' => [['approve', 'lea'], ['approve', 'leo']];
        yield 'Freigabe gegen Ablehnung' => [['approve', 'lea'], ['reject', 'leo']];
        yield 'Freigabe gegen Abbruch' => [['approve', 'lea'], ['cancel', 'admin']];
    }

    /**
     * @param array{string, string} $a
     * @param array{string, string} $b
     */
    #[DataProvider('races')]
    public function testExactlyOneDecisionCounts(array $a, array $b): void
    {
        $approvals = $this->openApprovals();
        [$first, $second] = $this->race($approvals, $a, $b);

        foreach ($approvals as $i => $approval) {
            $label = "Durchlauf {$i}: {$first[$i]} / {$second[$i]}";
            $instance = $this->h->workflows->findInstance($approval->instanceId);
            $rows = $this->h->approvals->approvalsOf($approval->instanceId);
            $kinds = $this->kinds($approval->instanceId);
            $decisions = count(array_keys($kinds, HistoryKind::Approved, true)) + count(array_keys($kinds, HistoryKind::Rejected, true));

            if ($b[0] === 'cancel') {
                // Abbrechen geht auch nach der ersten Stufe; der Durchlauf ist am Ende immer abgebrochen.
                self::assertSame('ok', $second[$i], $label);
                self::assertSame(InstanceStatus::Cancelled, $instance?->status, $label);
                self::assertSame($first[$i] === 'ok' ? 1 : 0, $decisions, $label);
                self::assertSame([], array_filter($rows, static fn (Approval $r): bool => $r->isOpen()), $label);
                continue;
            }

            $outcome = [$first[$i], $second[$i]];
            sort($outcome);
            self::assertSame(['InvalidStateException', 'ok'], $outcome, $label);
            self::assertSame(1, $decisions, $label);
            $winner = $first[$i] === 'ok' ? $a : $b;
            self::assertSame($winner[1], $rows[0]->actor?->id, $label);
            if ($winner[0] === 'approve') {
                self::assertSame(ApprovalState::Approved, $rows[0]->state, $label);
                self::assertCount(2, $rows, "{$label}: nächste Stufe genau einmal angefragt");
                self::assertSame('freigabe2', $instance?->currentStep, $label);
            } else {
                self::assertSame(ApprovalState::Rejected, $rows[0]->state, $label);
                self::assertCount(1, $rows, $label);
                self::assertSame(InstanceStatus::Rejected, $instance?->status, $label);
            }
        }
        self::assertSame(
            $b[0] === 'cancel' ? count(array_keys($first, 'ok', true)) : self::INSTANCES,
            $this->connection()->table('wf_audit')->count(),
        );
    }

    /** Ablehnen und Freigeben zugleich: genau ein Ausgang, und die Absage läuft höchstens einmal (#116). */
    public function testARejectionWithItsOwnPathRunsOnce(): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::mitAbsage()), DefinitionStatus::Active);
        foreach ([['approve', 'lea'], ['reject', 'lea']] as $other) {
            $approvals = $this->openApprovals();
            [$first, $second] = $this->race($approvals, $other, ['reject', 'leo']);
            foreach ($approvals as $i => $approval) {
                $label = "Durchlauf {$i}: {$first[$i]} / {$second[$i]}";
                $rejected = $other[0] === 'reject' || $second[$i] === 'ok';
                $outcome = [$first[$i], $second[$i]];
                sort($outcome);
                self::assertSame(['InvalidStateException', 'ok'], $outcome, $label);
                $instance = $this->h->workflows->findInstance($approval->instanceId);
                self::assertSame($rejected ? ['ende', InstanceStatus::Rejected] : ['freigabe2', InstanceStatus::WaitingEvent], [$instance?->currentStep, $instance?->status], $label);
                $kinds = $this->kinds($approval->instanceId);
                self::assertCount((int) $rejected, array_keys($kinds, HistoryKind::Action, true), $label);
                self::assertCount((int) $rejected, array_keys($kinds, HistoryKind::Rejected, true), $label);
            }
        }
    }

    public function testADoubleClickCountsOnce(): void
    {
        $approvals = $this->openApprovals();
        [$first, $second] = $this->race($approvals, ['approve', 'lea'], ['approve', 'lea']);

        self::assertSame(array_fill(0, self::INSTANCES, 'ok'), $first);
        self::assertSame(array_fill(0, self::INSTANCES, 'ok'), $second);
        foreach ($approvals as $approval) {
            self::assertCount(1, array_keys($this->kinds($approval->instanceId), HistoryKind::Approved, true));
            self::assertCount(2, $this->h->approvals->approvalsOf($approval->instanceId));
            self::assertSame('freigabe2', $this->h->workflows->findInstance($approval->instanceId)?->currentStep);
        }
        self::assertSame(self::INSTANCES, $this->connection()->table('wf_audit')->count());
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function backs(): iterable
    {
        yield 'mit Freigaben' => ['back'];
        yield 'ohne Freigaben' => ['back-ohne-freigaben'];
    }

    /** «Zurück» mit demselben Schlüssel aus fünf Prozessen zugleich: ein Schritt, fünfmal dieselbe Antwort. */
    #[DataProvider('backs')]
    public function testBackWithTheSameKeyCountsOnce(string $command): void
    {
        $form = static fn (string $to): array => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => $to, 'event' => 'weiter']]];
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'kind', 'name' => 'K', 'startStep' => 'x', 'steps' => ['x' => $form('y'), 'y' => []]]), DefinitionStatus::Active);
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => 'eltern', 'name' => 'E', 'startStep' => 'a', 'steps' => [
            'a' => $form('b'),
            'b' => $form('kind'),
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $children = $expected = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $id = $this->h->engine->start('eltern')->id;
            $this->h->engine->handleEvent($id, 'weiter');
            $children[] = (string) $this->h->engine->handleEvent($id, 'weiter')->awaitedChildId();
            $expected[] = "{$id} b";
        }

        foreach ($this->workers(array_fill(0, 5, [$command, 'k1', $children])) as $result) {
            self::assertSame($expected, $result);
        }
        foreach ($expected as $line) {
            $id = explode(' ', $line)[0];
            self::assertSame('b', $this->h->workflows->findInstance($id)?->currentStep);
            self::assertCount(1, array_keys($this->kinds($id), HistoryKind::Back, true));
        }
    }

    /**
     * @return list<HistoryKind>
     */
    private function kinds(string $instanceId): array
    {
        return array_map(static fn ($e): HistoryKind => $e->kind, $this->h->workflows->findHistory($instanceId));
    }

    /**
     * @return list<Approval>
     */
    private function openApprovals(): array
    {
        $out = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $instance = $this->h->engine->start('spesen');
            $this->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => $i], actor: new Actor('max', 'Max'));
            $out[] = $this->h->approvals->approvalsOf($instance->id)[0];
        }

        return $out;
    }

    /**
     * @param list<Approval>        $approvals
     * @param array{string, string} $a Entscheid und Person
     * @param array{string, string} $b
     *
     * @return array{list<string>, list<string>} Ergebnis je Freigabe
     */
    private function race(array $approvals, array $a, array $b): array
    {
        $ids = static fn (string $decision): array => array_map(static fn (Approval $x): string => $decision === 'cancel' ? $x->instanceId : (string) $x->id, $approvals);
        $results = $this->workers([[...$a, $ids($a[0])], [...$b, $ids($b[0])]]);

        return [$results[0], $results[1]];
    }
}
