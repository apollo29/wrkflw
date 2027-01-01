<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Tests\Support\ClockChanges;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Trigger\TriggerStart;

/**
 * Wartezeiten, Wiederholungen, Takt und Fristen über die Zeitumstellungen vom 28.3.2027 und 31.10.2027
 * (jeweils um 01:00 UTC): Stunden sind vergangene Zeit, ganze Tage Kalendertage in Ortszeit.
 */
final class ClockChangeTest extends TestCase
{
    /**
     * @return iterable<string, array{string, string, int, string}> Zeitzone, jetzt, Sekunden, geweckt (alles in UTC)
     */
    public static function waits(): iterable
    {
        foreach (['Europe/Zurich', 'UTC'] as $zone) {
            foreach (['2027-03-28', '2027-10-31'] as $day) {
                yield "{$day}, 10 Minuten, {$zone}" => [$zone, "{$day} 00:55:00", 600, "{$day} 01:05:00"];
                yield "{$day}, 3 Stunden, {$zone}" => [$zone, "{$day} 00:00:00", 10_800, "{$day} 03:00:00"];
                yield "{$day}, 36 Stunden, {$zone}" => [$zone, "{$day} 00:00:00", 129_600, (new \DateTimeImmutable("{$day} 12:00:00 +1 day"))->format('Y-m-d H:i:s')];
            }
        }
        foreach (ClockChanges::all() as $name => [$zone, $change]) {
            foreach ([-50, 10] as $from) {
                $at = static fn (int $minutes): string => ClockChanges::clock('UTC', $change, $minutes)->now()->format('Y-m-d H:i:s');
                yield "{$name}, ab {$from}, 1 Stunde" => [$zone, $at($from), 3600, $at($from + 60)];
            }
        }
        // Ganze Tage: dieselbe Uhrzeit.
        yield '3 Tage ab 12.3., New York' => ['America/New_York', '2027-03-12 13:00:00', 259_200, '2027-03-15 12:00:00'];
        yield '3 Tage ab 5.11., New York' => ['America/New_York', '2027-11-05 12:00:00', 259_200, '2027-11-08 13:00:00'];
        yield '3 Tage ab 26.3., Zürich' => ['Europe/Zurich', '2027-03-26 08:00:00', 259_200, '2027-03-29 07:00:00'];
        yield '3 Tage ab 29.10., Zürich' => ['Europe/Zurich', '2027-10-29 07:00:00', 259_200, '2027-11-01 08:00:00'];
        yield '3 Tage ab 26.3., UTC' => ['UTC', '2027-03-26 08:00:00', 259_200, '2027-03-29 08:00:00'];
        yield '3 Tage ab 29.10., UTC' => ['UTC', '2027-10-29 07:00:00', 259_200, '2027-11-01 07:00:00'];
    }

    #[DataProvider('waits')]
    public function testATimerWaitsForTheWholeTime(string $zone, string $now, int $seconds, string $expected): void
    {
        $h = new EngineHarness(clock: FrozenClock::atUtc($now, $zone));
        $h->define(['id' => 'w', 'startStep' => 't', 'steps' => ['t' => ['type' => 'timer', 'delaySeconds' => $seconds, 'transitions' => [['to' => 'e']]], 'e' => []]]);

        $wakeAt = $h->engine->start('w')->wakeAt;

        self::assertEquals(FrozenClock::atUtc($expected)->now(), $wakeAt);
        self::assertSame($zone, $wakeAt?->getTimezone()->getName());
    }

    #[DataProvider('waits')]
    public function testThePollIntervalOfATrigger(string $zone, string $now, int $seconds, string $expected): void
    {
        $trigger = new AdminTrigger('t', 'T', 'm', [], 'w', [], intervalMinutes: intdiv($seconds, 60), active: true, lastPolledAt: FrozenClock::atUtc($now, $zone)->now());
        $due = FrozenClock::atUtc($expected, $zone);

        self::assertTrue($trigger->isDue($due->now()));
        $due->elapse(-1);
        self::assertFalse($trigger->isDue($due->now()));
    }

    #[DataProvider('waits')]
    public function testTheLockOfATrigger(string $zone, string $now, int $seconds, string $expected): void
    {
        $clock = FrozenClock::atUtc($now, $zone);
        $h = new EngineHarness(clock: $clock);
        $h->define(['id' => 'w', 'startStep' => 'e', 'steps' => ['e' => []]]);
        $runner = new WorkflowRunner($h->engine, $h->repo, new InMemoryTriggerLock(), $clock);
        $runner->addTrigger(new class () implements TriggerInterface {
            public function poll(): array
            {
                return [new TriggerStart('w', [], 'person', '7')];
            }
        }, 'k', $seconds);

        self::assertSame(1, $runner->tick()->started);
        $clock->elapse(FrozenClock::atUtc($expected)->now()->getTimestamp() - $clock->now()->getTimestamp() - 1);
        self::assertSame(1, $runner->tick()->locked);
        $clock->elapse(1);
        self::assertSame(1, $runner->tick()->started);
    }

    public function testARetryKeepsItsDistance(): void
    {
        foreach (['2027-03-28 00:59:30', '2027-10-31 00:59:30'] as $now) {
            $h = new EngineHarness(clock: FrozenClock::atUtc($now));
            $h->define(['id' => 'mail', 'startStep' => 's', 'steps' => [
                's' => ['action' => 'send_email', 'config' => ['to' => 'a@example.org', 'subject' => 'Hallo', 'body' => 'Text'], 'transitions' => [['to' => 'e']]],
                'e' => [],
            ]]);
            $h->mailer->failNext(1);

            $instance = $h->engine->start('mail');

            self::assertSame(InstanceStatus::WaitingTimer, $instance->status);
            self::assertSame($h->clock->now()->getTimestamp() + 60, $instance->wakeAt?->getTimestamp());
        }
    }

    /** Die Frist einer Freigabe zählt Kalendertage, auch über die Umstellung: dieselbe Uhrzeit. */
    public function testADueDateIsACalendarDay(): void
    {
        foreach (['2027-03-26 08:00:00', '2027-10-29 07:00:00'] as $now) {
            foreach (['Europe/Zurich', 'UTC'] as $zone) {
                $h = new EngineHarness(clock: FrozenClock::atUtc($now, $zone));
                $h->define(['id' => 'f', 'startStep' => 'a', 'steps' => [
                    'a' => ['type' => 'approval', 'role' => 'leitung', 'dueDays' => 3, 'transitions' => [['to' => 'b']]],
                    'b' => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it', 'dueDays' => 3]], 'transitions' => [['to' => 'e']]],
                    'e' => [],
                ]], validate: false);
                $id = $h->engine->start('f')->id;
                $approval = $h->approvals->approvalsOf($id)[0];
                $h->engine->approve($approval->id, new Actor('lea', 'Lea'));
                $expected = $h->clock->now()->modify('+3 days');

                self::assertSame($h->clock->now()->format('H:i'), $expected->format('H:i'));
                self::assertEquals($expected, $approval->dueAt);
                self::assertEquals($expected, $h->tasks->tasksOf($id)[0]->dueAt);
            }
        }
    }
}
