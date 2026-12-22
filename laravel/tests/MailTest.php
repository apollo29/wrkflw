<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Encryption\Encrypter;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Mail\Events\MessageSending;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Mail;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Laravel\Mail\WorkflowMail;
use WorkflowEngine\Laravel\Mail\WorkflowMailFailed;

/** Mails gehen verschlüsselt über die Queue; nur sie wiederholt die Zustellung (ADR 20). */
final class MailTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        $this->define('mail', [
            'senden' => [
                'type' => 'automatic',
                'action' => 'send_email',
                'config' => [
                    'to' => '{{ mail }}',
                    'cc' => 'Kim <kim@example.org>, robin@example.org',
                    'subject' => 'Ihr Code',
                    'body' => '<p>Code 482913</p>',
                ],
                'transitions' => [['to' => 'ende']],
            ],
            'ende' => ['type' => 'automatic'],
        ]);
    }

    public function testAMailIsQueuedAndDeliveredByTheWorker(): void
    {
        $id = $this->engine()->start('mail', ['mail' => 'alex@example.org'])->id;

        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(1, DB::table('jobs')->count());

        $sent = [];
        Event::listen(static function (MessageSending $e) use (&$sent): void {
            $sent[] = $e->message;
        });
        $this->artisanOk('queue:work --stop-when-empty');

        self::assertCount(1, $sent);
        self::assertSame('Ihr Code', $sent[0]->getSubject());
        self::assertSame('<p>Code 482913</p>', $sent[0]->getHtmlBody());
        self::assertSame('alex@example.org', $sent[0]->getTo()[0]->getAddress());
        self::assertSame('app@example.org', $sent[0]->getFrom()[0]->getAddress());
        self::assertSame(['Kim', ''], array_map(static fn ($a) => $a->getName(), $sent[0]->getCc()));
        self::assertSame(0, DB::table('jobs')->count());
    }

    /** Auch hinter dem Laravel-Mailer: Ersetzt wird vor der Queue, gewarnt ohne die Adresse. */
    public function testDangerousAddressesAreReplacedAndLogged(): void
    {
        $this->define('gefahr', [
            'senden' => [
                'type' => 'automatic',
                'action' => 'send_email',
                'config' => [
                    'to' => 'alex@example.org',
                    'subject' => 'x',
                    'body' => '<a title="{{ name }}" href="msteams:/l/x">a</a><a href="{{ link }}">b</a>',
                ],
            ],
        ]);
        $logged = [];
        Event::listen(static function (MessageLogged $e) use (&$logged): void {
            $logged[] = $e;
        });
        $sent = [];
        Event::listen(static function (MessageSending $e) use (&$sent): void {
            $sent[] = $e->message->getHtmlBody();
        });

        $this->engine()->start('gefahr', ['name' => 'x" href=a:b', 'link' => 'Muster:geheim-7300']);
        $this->artisanOk('queue:work --stop-when-empty');

        self::assertSame(['<a title="x&quot; href=a:b" href="#">a</a><a href="#">b</a>'], $sent);
        $warnings = array_values(array_filter($logged, static fn (MessageLogged $e): bool => $e->message === 'workflow.email_address_replaced'));
        self::assertCount(1, $warnings);
        self::assertSame('warning', $warnings[0]->level);
        self::assertSame(['msteams'], $warnings[0]->context['schemes']);
        self::assertStringNotContainsString('uster', (string) json_encode($warnings[0]->context));
    }

    /** Der Job liegt lesbar in der Datenbank der Host-App, auch nach einem Fehlschlag. */
    public function testTheJobIsEncryptedAndWithoutTheContext(): void
    {
        $this->engine()->start('mail', ['mail' => 'alex@example.org', 'lohn' => 'geheim-7300']);

        $payload = DB::table('jobs')->value('payload');
        self::assertIsString($payload);
        self::assertStringNotContainsString('482913', $payload);
        self::assertStringNotContainsString('alex@example.org', $payload);

        $job = json_decode($payload, true);
        self::assertIsArray($job);
        self::assertIsArray($job['data']);
        self::assertIsString($job['data']['command']);
        $command = $this->laravel()->make(Encrypter::class)->decrypt($job['data']['command']);
        self::assertIsString($command);
        self::assertStringContainsString('482913', $command);
        self::assertStringNotContainsString('geheim-7300', $command);
    }

    public function testNoMailLeavesBeforeTheCommitOrAfterARollback(): void
    {
        DB::beginTransaction();
        $this->engine()->start('mail', ['mail' => 'alex@example.org']);
        self::assertSame(0, DB::table('jobs')->count());
        DB::rollBack();
        self::assertSame(0, DB::table('jobs')->count());

        DB::transaction(fn () => $this->engine()->start('mail', ['mail' => 'alex@example.org']));
        self::assertSame(1, DB::table('jobs')->count());
    }

    /**
     * Engine und Queue auf eigener Verbindung: Eine fremde Transaktion hält die Mail weder auf noch
     * nimmt sie sie bei ihrem Rollback mit, auch nicht mit `after_commit` in der Queue der App.
     */
    public function testARollbackOnAForeignConnectionKeepsTheMail(): void
    {
        $this->laravel()->make(Repository::class)->set('queue.connections.database.after_commit', true);
        DB::connection('andere')->beginTransaction();
        $id = $this->engine()->start('mail', ['mail' => 'alex@example.org'])->id;
        DB::connection('andere')->rollBack();

        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(1, DB::table('jobs')->count());
    }

    public function testAnUnreachableQueueLeavesNoDetailsInTheInstance(): void
    {
        $this->laravel()->make(Repository::class)->set('queue.connections.database.table', 'fehlt');
        $id = $this->engine()->start('mail', ['mail' => 'alex@example.org'])->id;

        $saved = $this->saved($id);
        self::assertSame(InstanceStatus::WaitingTimer, $saved?->status);
        self::assertSame('Die E-Mail liess sich nicht in die Queue einreihen (QueryException).', $saved->lastError);
    }

    /** Endgültig gescheitert: Laravel-Ereignis für die Host-App, ohne Betreff und Inhalt. */
    public function testAFinallyFailedMailRaisesAnEvent(): void
    {
        $config = $this->laravel()->make(Repository::class);
        $config->set('wrkflw.mail.tries', 2);
        $config->set('wrkflw.mail.backoff', [0]);
        $id = $this->engine()->start('mail', ['mail' => 'alex@example.org'])->id;
        $this->brokenMailer();
        $failed = $this->collectFailures();

        $this->artisanOk('queue:work --once');
        self::assertCount(0, $failed);
        $this->artisanOk('queue:work --once');

        self::assertCount(1, $failed);
        self::assertSame(['alex@example.org', 'kim@example.org', 'robin@example.org'], $failed[0]?->recipients);
        self::assertSame(1, DB::table('failed_jobs')->count());
        $stored = (string) json_encode(DB::table('failed_jobs')->get());
        self::assertStringNotContainsString('482913', $stored);
        self::assertStringNotContainsString('alex@example.org', $stored);
        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
    }

    /** Ohne Queue geht die Mail sofort hinaus; dann wiederholt die Engine, und nur sie. */
    public function testWithTheSyncQueueTheEngineRetries(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.mail.queue_connection', 'sync');
        $this->brokenMailer();
        $failed = $this->collectFailures();

        $id = $this->engine()->start('mail', ['mail' => 'alex@example.org'])->id;

        $saved = $this->saved($id);
        self::assertSame(InstanceStatus::WaitingTimer, $saved?->status);
        self::assertSame(1, $saved->attempts);
        self::assertCount(0, $failed);
    }

    public function testAnInvalidAddressFailsTheInstanceAtOnce(): void
    {
        $id = $this->engine()->start('mail', ['mail' => 'keine adresse'])->id;

        $saved = $this->saved($id);
        self::assertSame(InstanceStatus::Failed, $saved?->status);
        self::assertStringNotContainsString('keine adresse', (string) $saved->lastError);
        self::assertSame(0, DB::table('jobs')->count());
    }

    public function testSettingsAndSender(): void
    {
        Mail::fake();
        $config = $this->laravel()->make(Repository::class);
        $config->set('wrkflw.mail.queue', 'post');
        $config->set('wrkflw.mail.queue_connection', 'database');

        $this->service(MailerInterface::class)->send(new EmailMessage('a@example.org, b@example.org', 'S', 'B', 'Verein <verein@example.org>', [], ['c@example.org']));

        Mail::assertQueued(WorkflowMail::class, static fn (WorkflowMail $m): bool => $m->hasTo('a@example.org')
            && $m->hasTo('b@example.org')
            && $m->hasBcc('c@example.org')
            && $m->hasFrom('verein@example.org', 'Verein')
            && $m->queue === 'post'
            && $m->connection === 'database'
            && $m->tries === 5
            && $m->backoff === [60, 300, 900, 3600]);
    }

    private function brokenMailer(): void
    {
        Event::listen(static function (MessageSending $e): never {
            throw new \RuntimeException('Server nicht erreichbar');
        });
    }

    /**
     * @return \ArrayObject<int, WorkflowMailFailed>
     */
    private function collectFailures(): \ArrayObject
    {
        /** @var \ArrayObject<int, WorkflowMailFailed> $failed */
        $failed = new \ArrayObject();
        Event::listen(static function (WorkflowMailFailed $e) use ($failed): void {
            $failed->append($e);
        });

        return $failed;
    }
}
