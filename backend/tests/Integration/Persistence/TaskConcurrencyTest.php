<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Task\TaskState;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/**
 * Aufgaben aus mehreren Prozessen zugleich (#107, ADR 26): Jede zählt einmal, und der Ablauf geht genau
 * einmal weiter. Jeweils auch in einer Transaktion des Hosts, die schon vor der Sperre gelesen hat.
 */
final class TaskConcurrencyTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const int INSTANCES = 20;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());
        $this->h->workflows->save(DefinitionParser::fromArray(TaskDefinitions::eintritt(step: ['tasks' => [
            ['key' => 'konto', 'title' => 'Konto anlegen', 'role' => 'it'],
            ['key' => 'schluessel', 'title' => 'Schlüssel ausgeben', 'role' => 'empfang'],
        ]])), DefinitionStatus::Active);
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function hosts(): iterable
    {
        yield 'ohne Host' => ['', ''];
        yield 'beide im Host' => ['-im-host', '-im-host'];
        yield 'einer im Host' => ['', '-im-host'];
        yield 'ohne Freigaben' => ['-ohne-freigaben', '-im-host-ohne-freigaben'];
    }

    #[DataProvider('hosts')]
    public function testTheLastTwoTasksMoveOnOnce(string $a, string $b): void
    {
        $instances = $this->started();

        $results = $this->workers([["complete{$a}", 'ida', $this->taskIds($instances, 0)], ["complete{$b}", 'eva', $this->taskIds($instances, 1)]]);

        self::assertSame([array_fill(0, self::INSTANCES, 'ok'), array_fill(0, self::INSTANCES, 'ok')], $results);
        foreach ($instances as $id) {
            self::assertSame(InstanceStatus::Completed, $this->statusOf($id));
            self::assertSame([2, 1, 1], $this->counted($id, HistoryKind::TaskDone, HistoryKind::Action, HistoryKind::Complete));
        }
    }

    #[DataProvider('hosts')]
    public function testTheSameTaskCountsOnce(string $a, string $b): void
    {
        $instances = $this->started();
        $ids = $this->taskIds($instances, 0);

        $results = $this->workers([["complete{$a}", 'ida', $ids], ["complete{$b}", 'ivo', $ids]]);

        foreach ($instances as $i => $id) {
            self::assertEqualsCanonicalizing(['ok', 'InvalidStateException'], [$results[0][$i], $results[1][$i]]);
            $winner = $results[0][$i] === 'ok' ? 'ida' : 'ivo';
            $task = $this->h->tasks->tasksOf($id)[0];
            self::assertSame([$winner, "von {$winner}"], [$task->actor?->id, $task->comment]);
            self::assertSame([1], $this->counted($id, HistoryKind::TaskDone));
        }
        self::assertSame(self::INSTANCES, $this->connection()->table('wf_audit')->count());
    }

    #[DataProvider('hosts')]
    public function testADoubleClickCountsOnce(string $a, string $b): void
    {
        $instances = $this->started();
        $ids = $this->taskIds($instances, 0);

        $results = $this->workers([["complete{$a}", 'ida', $ids], ["complete{$b}", 'ida', $ids]]);

        self::assertSame([array_fill(0, self::INSTANCES, 'ok'), array_fill(0, self::INSTANCES, 'ok')], $results);
        foreach ($instances as $id) {
            self::assertSame([1], $this->counted($id, HistoryKind::TaskDone));
        }
        self::assertSame(self::INSTANCES, $this->connection()->table('wf_audit')->count());
    }

    /** Die letzte Aufgabe gegen einen Abbruch: Es gilt, wer zuerst kommt, und offen bleibt nichts. */
    #[DataProvider('hosts')]
    public function testTheLastTaskAgainstCancelling(string $a, string $b): void
    {
        $instances = $this->started(lastOnly: true);

        $results = $this->workers([["complete{$a}", 'eva', $this->taskIds($instances, 1)], ["cancel{$b}", '-', $instances]]);

        foreach ($instances as $i => $id) {
            $outcome = [$results[0][$i], $results[1][$i]];
            self::assertContains($outcome, [['ok', 'ok'], ['ok', 'InvalidStateException'], ['InvalidStateException', 'ok']]);
            $last = $this->h->tasks->tasksOf($id)[1];
            self::assertSame($outcome[0] === 'ok' ? TaskState::Done : TaskState::Skipped, $last->state);
            self::assertSame($outcome[1] === 'ok' ? InstanceStatus::Cancelled : InstanceStatus::Completed, $this->statusOf($id));
            [$done, $actions] = $this->counted($id, HistoryKind::TaskDone, HistoryKind::Action);
            self::assertSame($outcome[0] === 'ok' ? 2 : 1, $done);
            self::assertLessThanOrEqual($outcome[0] === 'ok' ? 1 : 0, $actions);
        }
    }

    /** Die letzte Aufgabe gegen das Löschen über das Subjekt: Danach steht kein Kommentar mehr da. */
    #[DataProvider('hosts')]
    public function testTheLastTaskAgainstErasingTheSubject(string $a, string $b): void
    {
        $instances = $this->started(lastOnly: true);

        $results = $this->workers([["complete{$a}", 'eva', $this->taskIds($instances, 1)], ["erase{$b}", '-', $instances]]);

        self::assertSame(array_fill(0, self::INSTANCES, 'ok'), $results[1]);
        self::assertSame([], array_diff($results[0], ['ok', 'InvalidStateException']));
        foreach ($instances as $id) {
            self::assertTrue($this->h->workflows->findInstance($id)?->isErased());
            foreach ($this->h->tasks->tasksOf($id) as $task) {
                self::assertFalse($task->isOpen());
                self::assertNull($task->comment);
            }
        }
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function starts(): iterable
    {
        yield 'ohne Host' => ['continue'];
        yield 'im Host' => ['continue-im-host'];
    }

    /** Viele Durchläufe öffnen zugleich Aufgaben, auch in Transaktionen, die niemand wiederholt: Keiner blockiert den anderen. */
    #[DataProvider('starts')]
    public function testManyInstancesOpenTheirTasksAtOnce(string $command): void
    {
        $calls = $all = [];
        for ($p = 0; $p < 6; ++$p) {
            $ids = [];
            for ($i = 0; $i < self::INSTANCES; ++$i) {
                $ids[] = $all[] = $this->h->engine->prepareStart('eintritt')->id;
            }
            $calls[] = [$command, '-', $ids];
        }

        foreach ($this->workers($calls) as $result) {
            self::assertSame(array_fill(0, self::INSTANCES, 'ok'), $result);
        }
        self::assertSame(2 * count($all), $this->h->tasks->countOpenFor(['it', 'empfang']));
    }

    /**
     * @return list<string>
     */
    private function started(bool $lastOnly = false): array
    {
        $out = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $id = $out[] = $this->h->engine->start('eintritt', [], 'person', "s{$i}")->id;
            if ($lastOnly) {
                $this->h->engine->completeTask($this->h->tasks->tasksOf($id)[0]->id, new Actor('ida', 'Ida'), 'erste');
            }
        }

        return $out;
    }

    /**
     * @param list<string> $instances
     *
     * @return list<string>
     */
    private function taskIds(array $instances, int $index): array
    {
        return array_map(fn (string $id): string => (string) $this->h->tasks->tasksOf($id)[$index]->id, $instances);
    }

    private function statusOf(string $id): ?InstanceStatus
    {
        return $this->h->workflows->findInstance($id)?->status;
    }

    /**
     * @return list<int>
     */
    private function counted(string $id, HistoryKind ...$kinds): array
    {
        $found = array_map(static fn ($e): HistoryKind => $e->kind, $this->h->workflows->findHistory($id));

        return array_values(array_map(static fn (HistoryKind $k): int => count(array_keys($found, $k, true)), $kinds));
    }
}
