<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Foundation\Testing\DatabaseTransactionsManager as TestTransactionsManager;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Schema;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Exception\OpenTransactionException;
use WorkflowEngine\Laravel\Tests\Support\RecordingAction;
use WorkflowEngine\Rest\Actor;

/** Offene Transaktionen der Host-App (ADR 20). */
final class TransactionTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->define('kurz', [
            'arbeit' => ['type' => 'automatic', 'action' => 'merken', 'transitions' => [['to' => 'ende']]],
            'ende' => ['type' => 'automatic'],
        ]);
        $this->define('formular', [
            'eingabe' => ['type' => 'interactive', 'action' => 'merken', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => ['type' => 'automatic'],
        ]);
    }

    public function testWithoutATransactionAStartRunsAtOnce(): void
    {
        self::assertSame(InstanceStatus::Completed, $this->engine()->start('kurz')->status);
        self::assertSame(['arbeit'], RecordingAction::$calls);
    }

    public function testAStartInATransactionRunsAfterTheCommit(): void
    {
        $id = $this->db()->transaction(function (): string {
            $instance = $this->engine()->start('kurz');
            self::assertSame(InstanceStatus::Running, $instance->status);
            self::assertNotNull($this->saved($instance->id));
            self::assertSame([], RecordingAction::$calls);

            return $instance->id;
        });

        self::assertSame(['arbeit'], RecordingAction::$calls);
        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
    }

    public function testAnInnerTransactionWaitsForTheOutermostCommit(): void
    {
        DB::beginTransaction();
        DB::transaction(fn () => $this->engine()->start('kurz'));
        self::assertSame([], RecordingAction::$calls);

        DB::commit();
        self::assertSame(['arbeit'], RecordingAction::$calls);
    }

    public function testNothingHappensAfterARollback(): void
    {
        DB::beginTransaction();
        $id = $this->engine()->start('kurz')->id;
        DB::rollBack();

        self::assertNull($this->saved($id));
        DB::transaction(static fn () => null);
        self::assertSame([], RecordingAction::$calls);
    }

    public function testARolledBackInnerTransactionTakesOnlyItsStart(): void
    {
        DB::beginTransaction();
        $outer = $this->engine()->start('kurz')->id;
        DB::beginTransaction();
        $inner = $this->engine()->start('kurz')->id;
        DB::rollBack();
        DB::commit();

        self::assertSame(InstanceStatus::Completed, $this->saved($outer)?->status);
        self::assertNull($this->saved($inner));
        self::assertSame(1, RecordingAction::count());
    }

    /** Der Commit einer später begonnenen Transaktion auf einer fremden Verbindung zählt nicht. */
    public function testOnlyTheConnectionOfTheEngineCounts(): void
    {
        DB::connection('andere')->beginTransaction();
        self::assertSame(InstanceStatus::Completed, $this->engine()->start('kurz')->status);

        DB::beginTransaction();
        DB::connection('andere')->beginTransaction();
        $this->engine()->start('kurz');
        DB::connection('andere')->commit();
        DB::connection('andere')->commit();
        self::assertSame(1, RecordingAction::count());

        DB::commit();
        self::assertSame(2, RecordingAction::count());
    }

    /** Die Tabelle `jobs` liegt bei der Host-App: Deren Rollback nähme eingereihte Mails mit. */
    public function testATransactionOnTheConnectionOfTheQueueIsRefused(): void
    {
        $form = $this->engine()->start('formular')->id;
        $this->laravel()->make(Repository::class)->set('queue.connections.database.connection', 'andere');
        $before = [DB::table('wf_instance')->count(), DB::table('wf_history')->count()];

        DB::connection('andere')->beginTransaction();
        foreach (['start' => 'prepareStart()', 'handleEvent' => 'DB::afterCommit(fn () => $engine->handleEvent('] as $method => $way) {
            try {
                $method === 'start' ? $this->engine()->start('kurz') : $this->engine()->handleEvent($form, 'weiter');
                self::fail('Die Transaktion der Queue blieb unbemerkt.');
            } catch (OpenTransactionException $e) {
                self::assertStringContainsString("::{$method}()", $e->getMessage());
                self::assertStringContainsString("'andere'", $e->getMessage());
                self::assertStringContainsString($way, $e->getMessage());
            }
        }

        self::assertSame(0, RecordingAction::count());
        self::assertSame($before, [DB::table('wf_instance')->count(), DB::table('wf_history')->count()]);
        DB::connection('andere')->commit();
        self::assertSame(InstanceStatus::Completed, $this->engine()->start('kurz')->status);
    }

    /** Der Weg, den die Meldung nennt. */
    public function testAStartInTwoPartsWorksThere(): void
    {
        $this->laravel()->make(Repository::class)->set('queue.connections.database.connection', 'andere');
        $id = DB::connection('andere')->transaction(function (): string {
            $id = $this->engine()->prepareStart('kurz')->id;
            DB::afterCommit(fn () => $this->engine()->continueStart($id));

            return $id;
        });

        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(1, RecordingAction::count());
    }

    /** Nach dem Start beginnt noch eine Transaktion bei der Queue: Es geht erst nach beiden weiter. */
    public function testAStartAlsoWaitsForALaterTransactionOfTheQueue(): void
    {
        $this->laravel()->make(Repository::class)->set('queue.connections.database.connection', 'andere');
        DB::beginTransaction();
        $id = $this->engine()->start('kurz')->id;
        DB::connection('andere')->beginTransaction();
        DB::commit();
        self::assertSame(0, RecordingAction::count());

        DB::connection('andere')->commit();
        self::assertSame(1, RecordingAction::count());
        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
    }

    /**
     * @return iterable<string, array{array<string, mixed>, bool}>
     */
    public static function queues(): iterable
    {
        yield 'database' => [['driver' => 'database', 'connection' => 'andere', 'table' => 'jobs', 'queue' => 'default'], true];
        yield 'failover' => [['driver' => 'failover', 'connections' => ['sync', 'eigene2']], true];
        yield 'failover auf sich selbst' => [['driver' => 'failover', 'connections' => ['eigene']], false];
        yield 'redis' => [['driver' => 'redis', 'connection' => 'andere'], false];
        yield 'sync' => [['driver' => 'sync'], false];
    }

    /**
     * @param array<string, mixed> $queue
     */
    #[DataProvider('queues')]
    public function testOnlyAQueueInADatabaseCounts(array $queue, bool $counts): void
    {
        $config = $this->laravel()->make(Repository::class);
        $config->set('queue.connections.eigene2', ['driver' => 'database', 'connection' => 'andere', 'table' => 'jobs', 'queue' => 'default']);
        $config->set('queue.connections.eigene', $queue);
        $config->set('wrkflw.mail.queue_connection', 'eigene');

        DB::connection('andere')->beginTransaction();
        try {
            $this->engine()->start('kurz');
            self::assertFalse($counts);
        } catch (OpenTransactionException) {
            self::assertTrue($counts);
        }
        DB::connection('andere')->rollBack();
    }

    public function testAFailureAfterTheCommitIsReportedAndDoesNotReachTheCaller(): void
    {
        Exceptions::fake();
        $id = '';
        DB::transaction(function () use (&$id): void {
            $id = $this->engine()->start('kurz')->id;
            // Etwas anderes löscht den Durchlauf noch vor dem Commit.
            DB::table('wf_history')->where('instance_id', $id)->delete();
            DB::table('wf_instance')->where('id', $id)->delete();
        });

        self::assertNull($this->saved($id));
        Exceptions::assertReported(NotFoundException::class);
    }

    public function testAFailureOfTheDatabaseAfterTheCommitIsReportedWithoutValues(): void
    {
        Exceptions::fake();
        $id = '';
        DB::transaction(function () use (&$id): void {
            // Vor dem Start der Engine angemeldet, läuft also auch nach dem Commit zuerst.
            DB::afterCommit(static function (): void {
                Schema::drop('wf_approval');
                Schema::drop('wf_task');
                Schema::drop('wf_history');
                Schema::drop('wf_instance');
            });
            $id = $this->engine()->start('kurz')->id;
        });

        Exceptions::assertReported(static fn (DatabaseFailure $e): bool => !str_contains((string) $e, $id));
    }

    /**
     * @return iterable<string, array{\Closure(WorkflowEngine, string): mixed}>
     */
    public static function changes(): iterable
    {
        $actor = new Actor('1', 'Kim');
        yield 'handleEvent' => [static fn (WorkflowEngine $e, string $id) => $e->handleEvent($id, 'weiter')];
        yield 'goBack' => [static fn (WorkflowEngine $e, string $id) => $e->goBack($id)];
        yield 'cancel' => [static fn (WorkflowEngine $e, string $id) => $e->cancel($id)];
        yield 'resume' => [static fn (WorkflowEngine $e, string $id) => $e->resume($id, $actor)];
        yield 'wakeParent' => [static fn (WorkflowEngine $e, string $id) => $e->wakeParent($id)];
        yield 'approve' => [static fn (WorkflowEngine $e) => $e->approve(1, $actor)];
        yield 'reject' => [static fn (WorkflowEngine $e) => $e->reject(1, $actor)];
        yield 'completeTask' => [static fn (WorkflowEngine $e) => $e->completeTask(1, $actor)];
        yield 'advance' => [static fn (WorkflowEngine $e, string $id) => $e->advance(new WorkflowInstance($id, 'formular', 1, 'eingabe', InstanceStatus::WaitingEvent))];
        yield 'continueStart' => [static fn (WorkflowEngine $e, string $id) => $e->continueStart($id)];
    }

    /**
     * @param \Closure(WorkflowEngine, string): mixed $change
     */
    #[DataProvider('changes')]
    public function testEverythingElseIsRefusedInATransaction(\Closure $change): void
    {
        $id = $this->engine()->start('formular')->id;
        $before = $this->saved($id);
        $history = DB::table('wf_history')->count();

        DB::beginTransaction();
        try {
            $change($this->engine(), $id);
            self::fail('Die offene Transaktion blieb unbemerkt.');
        } catch (OpenTransactionException $e) {
            self::assertStringContainsString('DB::afterCommit', $e->getMessage());
        }
        DB::commit();

        self::assertSame([], RecordingAction::$calls);
        self::assertEquals($before, $this->saved($id));
        self::assertSame($history, DB::table('wf_history')->count());
    }

    /** Der Weg, den die Meldung nennt. */
    public function testAnEventInAfterCommitWorks(): void
    {
        $id = $this->engine()->start('formular')->id;
        DB::transaction(function () use ($id): void {
            DB::afterCommit(fn () => $this->engine()->handleEvent($id, 'weiter'));
        });

        self::assertSame(['eingabe'], RecordingAction::$calls);
        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
    }

    /**
     * `RefreshDatabase` legt eine Transaktion um jeden Test der Host-App und tauscht dafür den
     * Verwalter aus. Diese Transaktion zählt nicht, eine der Host-App darin schon.
     */
    public function testTheTransactionOfRefreshDatabaseDoesNotCount(): void
    {
        $connection = $this->db();
        $this->laravel()->instance('db.transactions', $manager = new TestTransactionsManager([null]));
        $connection->setTransactionManager($manager);
        $this->laravel()->forgetScopedInstances();
        $connection->beginTransaction();

        self::assertSame(InstanceStatus::Completed, $this->engine()->start('kurz')->status);
        $id = $this->engine()->start('formular')->id;
        self::assertSame(InstanceStatus::Completed, $this->engine()->handleEvent($id, 'weiter')->status);

        RecordingAction::$calls = [];
        DB::transaction(function (): void {
            $this->engine()->start('kurz');
            self::assertSame([], RecordingAction::$calls);
        });
        self::assertSame(['arbeit'], RecordingAction::$calls);
        DB::beginTransaction();
        try {
            $this->expectException(OpenTransactionException::class);
            $this->engine()->cancel($id);
        } finally {
            DB::rollBack();
            $connection->rollBack();
        }
    }
}
