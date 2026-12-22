<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\DB;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Laravel\Exception\OpenTransactionException;

/** So testet eine Host-App: mit `RefreshDatabase`, also in einer Transaktion je Test. */
final class RefreshDatabaseTest extends TestCase
{
    use RefreshDatabase;

    protected function migrate(): void
    {
        // Übernimmt `RefreshDatabase`.
    }

    protected function setUp(): void
    {
        parent::setUp();
        $this->define('formular', [
            'eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => ['type' => 'automatic'],
        ]);
    }

    public function testStartAndEventWorkAsInProduction(): void
    {
        self::assertSame(1, $this->db()->transactionLevel());

        $id = $this->db()->transaction(fn (): string => $this->engine()->start('formular')->id);
        self::assertSame(InstanceStatus::WaitingEvent, $this->saved($id)?->status);
        self::assertSame(InstanceStatus::Completed, $this->engine()->handleEvent($id, 'weiter')->status);
    }

    public function testAnOpenTransactionOfTheAppStillCounts(): void
    {
        $id = $this->engine()->start('formular')->id;

        $this->expectException(OpenTransactionException::class);
        DB::transaction(fn () => $this->engine()->handleEvent($id, 'weiter'));
    }
}
