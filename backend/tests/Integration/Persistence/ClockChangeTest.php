<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProviderExternal;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Engine\Duration;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;
use WorkflowEngine\Persistence\DatabaseTriggerLock;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Tests\Support\ClockChanges;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/**
 * Gespeicherte Zeiten über Zeitumstellungen hinweg, Minute für Minute mit Hintergrundlauf: frühestens nach
 * der verlangten Zeit, spätestens um die Umstellung später.
 */
final class ClockChangeTest extends IntegrationTestCase
{
    private const array DELAYS = [10, 30, 60, 88];

    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testTimers(string $zone, string $change): void
    {
        $clock = ClockChanges::clock($zone, $change, -120);
        $repo = new DatabaseWorkflowRepository($this->connection(), $clock);
        $engine = new WorkflowEngine($repo, new ActionRegistry(), new SymfonyExpressionEvaluator($clock), $clock);
        $runner = new WorkflowRunner($engine, $repo, new DatabaseTriggerLock($this->connection()), $clock);
        foreach (self::DELAYS as $minutes) {
            $repo->save(DefinitionParser::fromArray(['id' => "w{$minutes}", 'startStep' => 't', 'steps' => [
                't' => ['type' => 'timer', 'delaySeconds' => $minutes * 60, 'transitions' => [['to' => 'e']]],
                'e' => [],
            ]]), DefinitionStatus::Active);
        }

        $due = [];
        $late = [];
        for ($minute = 0; $minute < 360; ++$minute) {
            $runner->tick();
            $now = $clock->now()->getTimestamp();
            $waiting = $this->connection()->table('wf_instance')->where('status', '<>', InstanceStatus::Completed->value)->pluck('id')->map(static fn (mixed $id): string => is_string($id) ? $id : '')->all();
            foreach (array_diff_key($due, array_fill_keys($waiting, true)) as $id => $at) {
                $late[] = $now - $at;
                unset($due[$id]);
            }
            foreach ($minute < 200 && $minute % 10 === 0 ? self::DELAYS : [] as $delay) {
                $due[$engine->start("w{$delay}")->id] = $now + $delay * 60;
            }
            $clock->elapse(60);
        }

        self::assertSame([], $due);
        self::assertCount(80, $late);
        self::assertNeverEarly($late, $zone, $change);
    }

    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testThePollIntervalOfATrigger(string $zone, string $change): void
    {
        $clock = ClockChanges::clock($zone, $change, -120);
        $store = new DatabaseDataSourceStore($this->connection(), $clock);
        foreach ([5, 15, 30, 60] as $minutes) {
            $store->saveTrigger(new AdminTrigger("t{$minutes}", 'T', 'm', [], 'w', [], intervalMinutes: $minutes, active: true));
        }

        $last = [];
        $gaps = [];
        for ($minute = 0; $minute < 360; ++$minute) {
            $now = $clock->now();
            foreach ($store->allTriggers() as $trigger) {
                if ($trigger->isDue($now)) {
                    $store->markPolled($trigger->id, $now);
                    if (isset($last[$trigger->id])) {
                        $gaps[] = $now->getTimestamp() - $last[$trigger->id] - $trigger->intervalMinutes * 60;
                    }
                    $last[$trigger->id] = $now->getTimestamp();
                }
            }
            $clock->elapse(60);
        }

        self::assertCount(4, $last);
        self::assertNeverEarly($gaps, $zone, $change);
    }

    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testTheLockOfATrigger(string $zone, string $change): void
    {
        $lock = new DatabaseTriggerLock($this->connection());
        foreach ([300, 1800, 3600] as $seconds) {
            $clock = ClockChanges::clock($zone, $change, -120);
            $last = null;
            $gaps = [];
            for ($minute = 0; $minute < 360; ++$minute) {
                $now = $clock->now();
                if ($lock->acquire("k{$seconds}", 's', $now, Duration::after($now, $seconds))) {
                    $gaps[] = $last === null ? 0 : $now->getTimestamp() - $last - $seconds;
                    $last = $now->getTimestamp();
                }
                $clock->elapse(60);
            }

            self::assertGreaterThan(3, count($gaps));
            self::assertNeverEarly($gaps, $zone, $change);
        }
    }

    /** Ein Durchlauf, den niemand abschliesst, ist erst nach der Lease wieder frei. */
    #[DataProviderExternal(ClockChanges::class, 'all')]
    public function testTheLease(string $zone, string $change): void
    {
        $clock = ClockChanges::clock($zone, $change, -120);
        $repo = new DatabaseWorkflowRepository($this->connection(), $clock);
        $repo->saveInstance(new WorkflowInstance('00000000-0000-4000-8000-000000000001', 'w', 1, 's', InstanceStatus::Running));

        $last = $clock->now()->getTimestamp();
        $gaps = [];
        for ($minute = 0; $minute < 360; ++$minute) {
            $now = $clock->now();
            if ($repo->claimDue($now, 10, 900) !== []) {
                $gaps[] = $now->getTimestamp() - $last - 900;
                $last = $now->getTimestamp();
            }
            $clock->elapse(60);
        }

        self::assertGreaterThan(10, count($gaps));
        self::assertNeverEarly($gaps, $zone, $change);
    }

    /** Was als Zeitpunkt zulässig ist, lässt sich auch speichern. */
    public function testTheOutermostTimesCanBeSaved(): void
    {
        foreach (['Europe/Zurich', 'America/New_York', 'Australia/Sydney'] as $zone) {
            $clock = FrozenClock::atUtc('2027-06-01 12:00:00', $zone);
            $repo = new DatabaseWorkflowRepository($this->connection(), $clock);
            $engine = new WorkflowEngine($repo, new ActionRegistry(), new SymfonyExpressionEvaluator($clock), $clock);
            foreach (['1000-01-02 00:00:00', '9999-12-31 00:00:00'] as $text) {
                $until = $clock->now()->modify($text)->getTimestamp();
                $repo->save(DefinitionParser::fromArray(['id' => 'rand', 'startStep' => 't', 'steps' => [
                    't' => ['type' => 'timer', 'until' => "{$until}", 'transitions' => [['to' => 'e']]],
                    'e' => [],
                ]]), DefinitionStatus::Active);
                $id = $engine->start('rand')->id;

                self::assertSame([InstanceStatus::WaitingTimer, $text], [$repo->findInstance($id)?->status, $repo->findInstance($id)?->wakeAt?->format('Y-m-d H:i:s')]);
            }
        }
    }

    /**
     * Manche sind genau pünktlich, keiner zu früh, und der späteste höchstens um die doppelte Zeit verspätet.
     *
     * @param list<int> $late Sekunden nach der verlangten Zeit
     */
    private static function assertNeverEarly(array $late, string $zone, string $change): void
    {
        sort($late);
        self::assertSame(0, $late[0] ?? null);
        self::assertLessThanOrEqual(self::shift($zone, $change), $late[count($late) - 1]);
    }

    /** So viele Sekunden gibt es doppelt; im Frühling und in UTC keine. */
    private static function shift(string $zone, string $change): int
    {
        $before = FrozenClock::atUtc($change, $zone);
        $before->elapse(-1);

        return max(0, $before->now()->getOffset() - FrozenClock::atUtc($change, $zone)->now()->getOffset());
    }
}
