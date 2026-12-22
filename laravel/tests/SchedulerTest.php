<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Console\Command;
use Illuminate\Console\Scheduling\Event;
use Illuminate\Console\Scheduling\Schedule;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Facades\Artisan;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Laravel\Tests\Support\BrokenTrigger;
use WorkflowEngine\Laravel\Tests\Support\RecordingAction;

final class SchedulerTest extends TestCase
{
    public function testTheRunIsScheduledEveryMinuteWithAShortLock(): void
    {
        $events = $this->scheduled();

        self::assertCount(1, $events);
        self::assertStringContainsString('wrkflw:run', (string) $events[0]->command);
        self::assertSame('* * * * *', $events[0]->expression);
        self::assertTrue($events[0]->withoutOverlapping);
        self::assertSame(10, $events[0]->expiresAt);
    }

    public function testTheScheduleCanBeTurnedOff(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.runner.schedule', false);

        self::assertSame([], $this->scheduled());
    }

    /** Für Hosting ohne dauerhaften Worker: ein Cron genügt. */
    public function testTheQueueWorkerFollowsTheRun(): void
    {
        $config = $this->laravel()->make(Repository::class);
        $config->set('wrkflw.runner.queue_worker', true);
        $config->set('wrkflw.mail.queue', 'post');
        $config->set('wrkflw.mail.queue_connection', 'database');

        $events = $this->scheduled();

        self::assertCount(2, $events);
        self::assertStringContainsString('wrkflw:run', (string) $events[0]->command);
        self::assertStringContainsString('queue:work database --queue=post --stop-when-empty --max-time=50', str_replace("'", '', (string) $events[1]->command));
    }

    /** Stirbt der Prozess zwischen Commit und erstem Schritt, übernimmt der Hintergrundlauf. */
    public function testTheRunTakesOverAnInterruptedStart(): void
    {
        $this->define('kurz', ['arbeit' => ['type' => 'automatic', 'action' => 'merken', 'transitions' => [['to' => 'ende']]], 'ende' => []]);
        $id = $this->engine()->prepareStart('kurz')->id;

        $this->artisanOk('wrkflw:run');
        self::assertSame([], RecordingAction::$calls);
        $this->travel(6)->minutes();
        $this->artisanOk('wrkflw:run');

        self::assertSame(['arbeit'], RecordingAction::$calls);
        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(0, DB::table('jobs')->count());
    }

    public function testErrorsFailTheCommand(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.triggers', [BrokenTrigger::class]);

        self::assertSame(Command::FAILURE, Artisan::call('wrkflw:run'));
        self::assertStringContainsString('Fehler: 1', Artisan::output());
    }

    /**
     * @return list<Event>
     */
    private function scheduled(): array
    {
        return array_values($this->service(Schedule::class)->events());
    }
}
