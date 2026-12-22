<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Laravel\Storage\StorageSwitch;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AuditEntry;

/** `php artisan wrkflw:forget` und derselbe Weg im Code (ADR 21). */
final class ForgetTest extends TestCase
{
    private const array WAITING = ['eingabe' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []];

    protected function setUp(): void
    {
        parent::setUp();
        $this->define('warten', self::WAITING);
    }

    public function testTheCommandReportsCountsOnly(): void
    {
        $logged = [];
        Log::listen(static function (MessageLogged $message) use (&$logged): void {
            $logged[] = $message->message;
        });
        $id = $this->engine()->start('warten', startedBy: new Actor('user:7', 'Alex Muster'))->id;
        $this->service(AuditLogInterface::class)->record(new AuditEntry(new \DateTimeImmutable(), new Actor('user:7', 'Alex Muster'), 'approved', 'approval', '1', ['comment' => 'gut']));

        $output = $this->artisanOk('wrkflw:forget user:7');

        self::assertStringContainsString('1 gestartete Durchläufe, 0 mit Eingaben, 0 Freigaben, 0 Einträge im Verlauf, 1 im Protokoll', $output);
        self::assertStringContainsString('stehen bleiben: 1', $output);
        self::assertStringNotContainsString('user:7', $output);
        self::assertStringNotContainsString('Alex', $output);
        self::assertNull($this->saved($id)?->startedBy());
        self::assertStringContainsString('Nichts gefunden', $this->artisanOk('wrkflw:forget user:7'));
        self::assertSame([], $logged);
    }

    public function testCommentsAreClearedOnRequest(): void
    {
        $audit = $this->service(AuditLogInterface::class);
        $audit->record(new AuditEntry(new \DateTimeImmutable(), new Actor('user:7', 'Alex'), 'approved', 'approval', '1', ['comment' => 'gut', 'level' => 1]));

        self::assertStringContainsString('geleert: 1', $this->artisanOk('wrkflw:forget user:7 --clear-comments'));
        self::assertSame(['level' => 1], $audit->entries()[0]->detail);
    }

    public function testATenantIsChosenByPrefix(): void
    {
        $this->artisanOk('wrkflw:migrate --prefix=b_');
        $start = fn (): string => $this->engine()->start('warten', startedBy: new Actor('user:7', 'Alex'))->id;
        $own = $start();
        $tenant = $this->service(StorageSwitch::class)->using(null, 'b_', function () use ($start): string {
            $this->define('warten', self::WAITING);

            return $start();
        });

        $this->artisanOk('wrkflw:forget user:7 --prefix=b_');

        self::assertSame('user:7', $this->saved($own)?->startedBy());
        self::assertStringNotContainsString('user:7', json_encode(DB::table('b_instance')->where('id', $tenant)->get(), JSON_THROW_ON_ERROR));
    }

    /** Eine eigene Ablage der App ohne den Port darf nicht still übergangen werden. */
    public function testAnOwnStorageWithoutThePortFails(): void
    {
        $id = $this->engine()->start('warten', startedBy: new Actor('user:7', 'Alex'))->id;
        $this->laravel()->scoped(AuditLogInterface::class, static fn (): AuditLogInterface => self::createStub(AuditLogInterface::class));

        try {
            $this->service(ActorEraser::class)->forget('user:7');
            self::fail('Ausnahme erwartet.');
        } catch (ErasureException $e) {
            self::assertStringContainsString('nichts geändert', $e->getMessage());
        }
        self::assertSame('user:7', $this->saved($id)?->startedBy());
    }

    /** Löscht die App das Konto in einer Transaktion, gilt beides zusammen oder nichts davon. */
    public function testItJoinsATransactionOfTheApp(): void
    {
        $id = $this->engine()->start('warten', startedBy: new Actor('user:7', 'Alex'))->id;

        DB::beginTransaction();
        self::assertSame(1, $this->service(ActorEraser::class)->forget('user:7')->started);
        DB::rollBack();
        self::assertSame('user:7', $this->saved($id)?->startedBy());

        DB::transaction(fn () => $this->service(ActorEraser::class)->forget('user:7'));
        self::assertNull($this->saved($id)->startedBy());
    }
}
