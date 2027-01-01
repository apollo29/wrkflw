<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Engine\Duration;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\ClaimStrategy;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/**
 * Hintergrundlauf: fällige Durchläufe belegen (ADR 4, Q-02, Q-03), mit `SKIP LOCKED`
 * (MariaDB/MySQL) und mit dem Ausweichweg «Vergleichen und Setzen» (alle Datenbanken).
 */
final class ClaimDueInstancesTest extends IntegrationTestCase
{
    private const string TIME = '2026-10-31 09:00:00';

    private FrozenClock $clock;

    protected function setUp(): void
    {
        parent::setUp();
        $this->clock = new FrozenClock(self::TIME);
        $this->repo(ClaimStrategy::CompareAndSet)->save(DefinitionParser::fromArray(['id' => 'w', 'startStep' => 's', 'steps' => ['s' => []]]), DefinitionStatus::Active);
    }

    /**
     * @return iterable<string, array{ClaimStrategy}>
     */
    public static function strategies(): iterable
    {
        yield 'SKIP LOCKED' => [ClaimStrategy::SkipLocked];
        yield 'Vergleichen und Setzen' => [ClaimStrategy::CompareAndSet];
    }

    public function testTheStrategyFollowsTheDatabase(): void
    {
        self::assertSame(
            DatabaseConnection::isMySqlFamily($this->connection()) ? ClaimStrategy::SkipLocked : ClaimStrategy::CompareAndSet,
            ClaimStrategy::for($this->connection()),
        );
    }

    #[DataProvider('strategies')]
    public function testClaimsDueTimersAndStaleRunsButNotFutureOnes(ClaimStrategy $strategy): void
    {
        $repo = $this->repo($strategy);
        $this->save('000000000001', InstanceStatus::WaitingTimer, '-1 minute');
        $this->save('000000000002', InstanceStatus::WaitingTimer, '+1 minute');
        $this->save('000000000003', InstanceStatus::WaitingEvent);
        $this->save('000000000004', InstanceStatus::Running);

        self::assertSame(['00000000-0000-4000-8000-000000000001'], $this->ids($repo->claimDue($this->clock->now(), 10, 300)));
        self::assertSame(InstanceStatus::Running, $repo->findInstance('00000000-0000-4000-8000-000000000001')?->status);

        // Die belegte Instanz ist bis zum Ablauf der Lease nicht noch einmal fällig.
        self::assertSame([], $repo->claimDue($this->clock->now(), 10, 300));

        $this->clock->advance('+6 minutes');
        self::assertSame(
            ['00000000-0000-4000-8000-000000000001', '00000000-0000-4000-8000-000000000002', '00000000-0000-4000-8000-000000000004'],
            $this->ids($repo->claimDue($this->clock->now(), 10, 300)),
        );
    }

    #[DataProvider('strategies')]
    public function testTheLimitKeepsTheOrderOfWakeTimesThenStaleRuns(ClaimStrategy $strategy): void
    {
        $repo = $this->repo($strategy);
        $this->save('000000000001', InstanceStatus::Running);
        $this->save('000000000002', InstanceStatus::WaitingTimer, '-1 minute');
        $this->save('000000000003', InstanceStatus::WaitingTimer, '-3 minutes');
        $this->clock->advance('+6 minutes');

        self::assertSame(['00000000-0000-4000-8000-000000000003'], $this->ids($repo->claimDue($this->clock->now(), 1, 300)));
        self::assertSame(['00000000-0000-4000-8000-000000000002'], $this->ids($repo->claimDue($this->clock->now(), 1, 300)));
        self::assertSame(['00000000-0000-4000-8000-000000000001'], $this->ids($repo->claimDue($this->clock->now(), 1, 300)));
    }

    public function testALockedRowIsSkipped(): void
    {
        $this->requireMySqlFamily('Zeilensperren (SKIP LOCKED)');
        $this->save('000000000001', InstanceStatus::WaitingTimer, '-1 minute');
        $this->save('000000000002', InstanceStatus::WaitingTimer, '-1 minute');

        $other = $this->newConnection();
        $other->beginTransaction();
        $other->table('wf_instance')->where('id', '00000000-0000-4000-8000-000000000001')->lockForUpdate()->first();

        self::assertSame(['00000000-0000-4000-8000-000000000002'], $this->ids($this->repo(ClaimStrategy::SkipLocked)->claimDue($this->clock->now(), 10, 300)));
        $other->rollBack();
    }

    /**
     * Abnahme #43: Parallele Läufe (eigene Prozesse, gleichzeitiger Start) verarbeiten keine
     * Instanz doppelt und lassen keine aus.
     */
    #[DataProvider('strategies')]
    public function testParallelRunnersNeverClaimTheSameInstanceTwice(ClaimStrategy $strategy): void
    {
        if ($strategy === ClaimStrategy::SkipLocked) {
            $this->requireMySqlFamily('SKIP LOCKED');
        }
        $ids = [];
        $rows = [];
        for ($i = 1; $i <= 120; ++$i) {
            $id = sprintf('00000000-0000-4000-8000-%012d', $i);
            $ids[] = $id;
            $rows[] = [
                'id' => $id,
                'definition_id' => 'w',
                'definition_ver' => 1,
                'current_step' => 's',
                'status' => InstanceStatus::WaitingTimer->value,
                'context' => '{}',
                'wake_at' => '2026-10-31 08:00:00',
                'attempts' => 0,
                'created_at' => '2026-10-31 08:00:00',
                'updated_at' => '2026-10-31 08:00:00',
            ];
        }
        $this->connection()->table('wf_instance')->insert($rows);

        $start = sprintf('%.3F', microtime(true) + 1.0);
        $workers = [];
        for ($w = 0; $w < 4; ++$w) {
            $process = proc_open(
                [PHP_BINARY, dirname(__DIR__, 2) . '/Support/claim-worker.php', $strategy->name, self::TIME, $start],
                [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
                $pipes,
            );
            self::assertIsResource($process);
            $workers[] = [$process, $pipes];
        }

        $claimed = [];
        foreach ($workers as [$process, $pipes]) {
            $out = (string) stream_get_contents($pipes[1]);
            $err = (string) stream_get_contents($pipes[2]);
            self::assertSame(0, proc_close($process), "Hilfsprozess fehlgeschlagen: {$err}");
            $batch = json_decode($out, true, 512, JSON_THROW_ON_ERROR);
            self::assertIsArray($batch);
            foreach ($batch as $id) {
                self::assertIsString($id);
                $claimed[] = $id;
            }
        }

        $counts = array_count_values($claimed);
        self::assertSame([], array_keys(array_filter($counts, static fn (int $n): bool => $n > 1)), 'doppelt belegt');
        sort($claimed);
        self::assertSame($ids, $claimed, 'alle genau einmal belegt');
    }

    /**
     * Zeitumstellung jeweils um 01:00 UTC.
     *
     * @return iterable<string, array{ClaimStrategy, string, string, string, string}> Strategie, Zeitzone, belegt um, letzter Versuch in der Lease, danach
     */
    public static function leasesAcrossAClockChange(): iterable
    {
        foreach (self::strategies() as $name => [$strategy]) {
            foreach (['Europe/Zurich', 'UTC'] as $zone) {
                yield "{$name}, 28.3.2027 über die Umstellung, {$zone}" => [$strategy, $zone, '2027-03-28 00:55:00', '2027-03-28 01:09:59', '2027-03-28 01:10:00'];
                yield "{$name}, 28.3.2027 danach, {$zone}" => [$strategy, $zone, '2027-03-28 01:02:00', '2027-03-28 01:16:59', '2027-03-28 01:17:00'];
                yield "{$name}, 31.10.2027 danach, {$zone}" => [$strategy, $zone, '2027-10-31 01:05:00', '2027-10-31 01:19:59', '2027-10-31 01:20:00'];
                // In der doppelten Stunde ist 02:55 nicht eindeutig: frei spätestens eine Stunde später.
                yield "{$name}, 31.10.2027 über die Umstellung, {$zone}" => [$strategy, $zone, '2027-10-31 00:55:00', '2027-10-31 01:09:59', '2027-10-31 02:10:00'];
            }
        }
    }

    #[DataProvider('leasesAcrossAClockChange')]
    public function testTheLeaseHoldsAcrossAClockChange(ClaimStrategy $strategy, string $zone, string $claimed, string $within, string $after): void
    {
        $this->clock = FrozenClock::atUtc($claimed, $zone);
        $repo = $this->repo($strategy);
        $this->save('000000000001', InstanceStatus::Running);

        for ($now = $this->clock->now()->getTimestamp(), $end = FrozenClock::atUtc($within)->now()->getTimestamp(); $now <= $end; $now += 60) {
            self::assertSame([], $repo->claimDue($this->clock->now(), 10, 900), $this->clock->now()->format('c'));
            $this->clock->elapse(60);
        }
        $this->clock = FrozenClock::atUtc($within, $zone);
        self::assertSame([], $this->repo($strategy)->claimDue($this->clock->now(), 10, 900));

        $this->clock = FrozenClock::atUtc($after, $zone);
        self::assertCount(1, $this->repo($strategy)->claimDue($this->clock->now(), 10, 900));
    }

    /**
     * @return iterable<string, array{string, int, string, string}> Zeitzone, Wartezeit, Start, spätestens geweckt
     */
    public static function timersAcrossAClockChange(): iterable
    {
        foreach (['Europe/Zurich', 'UTC'] as $zone) {
            yield "28.3.2027, {$zone}" => [$zone, 1800, '2027-03-28 00:50:00', '2027-03-28 01:20:00'];
            yield "31.10.2027, {$zone}" => [$zone, 1800, '2027-10-31 00:50:00', '2027-10-31 02:00:00'];
            yield "31.10.2027 danach, {$zone}" => [$zone, 1800, '2027-10-31 01:10:00', '2027-10-31 01:40:00'];
        }
    }

    #[DataProvider('timersAcrossAClockChange')]
    public function testATimerNeverWakesEarlyAcrossAClockChange(string $zone, int $seconds, string $start, string $latest): void
    {
        $this->clock = FrozenClock::atUtc($start, $zone);
        $repo = $this->repo(ClaimStrategy::CompareAndSet);
        $wake = Duration::after($this->clock->now(), $seconds);
        $repo->saveInstance(new WorkflowInstance('00000000-0000-4000-8000-000000000001', 'w', 1, 's', InstanceStatus::WaitingTimer, [], $wake));

        for ($left = $seconds; $left > 0; $left -= 60) {
            self::assertSame([], $repo->claimDue($this->clock->now(), 10, 900), $this->clock->now()->format('c'));
            $this->clock->elapse(60);
        }
        $this->clock = FrozenClock::atUtc($latest, $zone);
        self::assertCount(1, $this->repo(ClaimStrategy::CompareAndSet)->claimDue($this->clock->now(), 10, 900));
    }

    private function repo(ClaimStrategy $strategy): DatabaseWorkflowRepository
    {
        if ($strategy === ClaimStrategy::SkipLocked) {
            $this->requireMySqlFamily('SKIP LOCKED');
        }

        return new DatabaseWorkflowRepository($this->connection(), $this->clock, $strategy);
    }

    private function save(string $suffix, InstanceStatus $status, ?string $wake = null): void
    {
        $this->repo(ClaimStrategy::CompareAndSet)->saveInstance(new WorkflowInstance(
            "00000000-0000-4000-8000-{$suffix}",
            'w',
            1,
            's',
            $status,
            [],
            $wake === null ? null : $this->clock->now()->modify($wake),
        ));
    }

    /**
     * @param list<WorkflowInstance> $instances
     *
     * @return list<string>
     */
    private function ids(array $instances): array
    {
        $ids = array_map(static fn (WorkflowInstance $i): string => $i->id, $instances);
        sort($ids);

        return $ids;
    }
}
