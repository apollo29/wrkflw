<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\EmailMessage;
use WorkflowEngine\Contracts\MailerInterface;
use WorkflowEngine\Contracts\RequestOriginInterface;
use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Contracts\TaskRepositoryInterface;
use WorkflowEngine\Contracts\TaskSupervisorInterface;
use WorkflowEngine\Contracts\WorkflowStarterInterface;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Exception\TaskDeniedException;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Engine\TransactionAwareEngine;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Laravel\Storage\WorkflowStorage;
use WorkflowEngine\Laravel\Tests\Support\BossApprovers;
use WorkflowEngine\Laravel\Tests\Support\BrokenTrigger;
use WorkflowEngine\Laravel\Tests\Support\RecordingAction;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Security\BlockedUrlException;
use WorkflowEngine\Security\UrlGuard;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;

final class WiringTest extends TestCase
{
    public function testTheContainerDeliversTheGuardedEngine(): void
    {
        self::assertInstanceOf(TransactionAwareEngine::class, $this->engine());
        self::assertSame($this->engine(), $this->service(WorkflowStarterInterface::class));
        $this->service(WorkflowRunner::class);
        $this->service(DefinitionValidator::class);
        self::assertSame(
            ['send_email', 'start_workflow', 'check_data', 'write_data', 'otp_request', 'otp_verify', 'api_call', 'merken'],
            $this->service(ActionRegistry::class)->keys(),
        );
    }

    /** Eine Aktion der Host-App darf die Engine verlangen, gleich, was zuerst gebaut wird. */
    public function testAnActionMayRequireTheEngine(): void
    {
        $action = $this->service(ActionRegistry::class)->get('merken');
        self::assertInstanceOf(RecordingAction::class, $action);
        self::assertSame($this->engine(), $action->engine);

        $this->laravel()->forgetScopedInstances();
        $engine = $this->engine();
        $action = $this->service(ActionRegistry::class)->get('merken');
        self::assertInstanceOf(RecordingAction::class, $action);
        self::assertInstanceOf(TransactionAwareEngine::class, $action->engine);
        self::assertSame($engine, $this->engine());
    }

    /** Octane: Zwei Anfragen verschiedener Personen teilen keinen Dienst und keine Kennung. */
    public function testTwoRequestsShareNothing(): void
    {
        $seen = [];
        Route::get('/pruefung', function () use (&$seen): string {
            $seen[] = $this->engine();
            $seen[] = $this->engine();

            return $this->service(RequestOriginInterface::class)->requester();
        });

        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.7'])->get('/pruefung')->assertContent('203.0.113.7');
        $this->laravel()->forgetScopedInstances(); // so beginnt Octane die nächste Anfrage
        $this->withServerVariables(['REMOTE_ADDR' => '203.0.113.8'])->get('/pruefung')->assertContent('203.0.113.8');

        self::assertSame($seen[0], $seen[1]);
        self::assertNotSame($seen[0], $seen[2]);
    }

    /** Octane klont die gestartete App je Anfrage samt eigener Konfiguration; der Start hinterlässt nichts. */
    public function testTheFirstRequestReadsItsOwnConfiguration(): void
    {
        $this->refreshApplication();
        $config = clone $this->laravel()->make(Repository::class);
        $config->set('wrkflw.storage.prefix', 'ta_');
        $this->laravel()->instance('config', $config);

        self::assertSame('ta_', $this->service(WorkflowStorage::class)->names->prefix);
    }

    public function testTheLogChannelIsConfigurable(): void
    {
        $file = tempnam(sys_get_temp_dir(), 'wf_log_');
        self::assertIsString($file);
        try {
            $config = $this->laravel()->make(Repository::class);
            $config->set('logging.channels.ablauf', ['driver' => 'single', 'path' => $file]);
            $config->set('wrkflw.log.channel', 'ablauf');
            $config->set('wrkflw.triggers', [BrokenTrigger::class]);
            $this->service(WorkflowRunner::class)->tick();

            self::assertNotSame('', file_get_contents($file));
        } finally {
            unlink($file);
        }
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function addresses(): iterable
    {
        yield 'IPv4' => ['203.0.113.7', '203.0.113.7'];
        yield 'IPv4 in IPv6' => ['::ffff:203.0.113.7', '203.0.113.7'];
        yield 'IPv6: das /64' => ['2001:db8:1:2:3:4:5:6', '2001:db8:1:2::/64'];
    }

    #[DataProvider('addresses')]
    public function testTheRequesterIsTheAddress(string $ip, string $expected): void
    {
        $this->laravel()->instance('request', Request::create('/', server: ['REMOTE_ADDR' => $ip]));

        self::assertSame($expected, $this->service(RequestOriginInterface::class)->requester());
    }

    public function testTheAppReplacesAPort(): void
    {
        $mailer = new class () implements MailerInterface {
            public int $sent = 0;

            public function send(EmailMessage $message): void
            {
                ++$this->sent;
            }
        };
        $this->laravel()->scoped(MailerInterface::class, static fn () => $mailer);
        $this->define('mail', ['m' => ['type' => 'automatic', 'action' => 'send_email', 'config' => ['to' => 'a@example.org']]]);
        $this->engine()->start('mail');

        self::assertSame(1, $mailer->sent);
    }

    public function testNobodyMayApproveWithoutRoles(): void
    {
        [$id, $approval] = $this->openApproval();

        $this->expectException(ApprovalDeniedException::class);
        try {
            $this->engine()->approve($approval, new Actor('chef', 'Kim'));
        } finally {
            self::assertSame(InstanceStatus::WaitingEvent, $this->saved($id)?->status);
        }
    }

    public function testRolesComeFromTheAppAndTheDecisionIsAudited(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.approvers', BossApprovers::class);
        [$id, $approval] = $this->openApproval();

        $this->engine()->approve($approval, new Actor('chef', 'Kim'));

        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(ApprovalState::Approved, $this->service(ApprovalRepositoryInterface::class)->findApproval($approval)?->state);
        self::assertSame('chef', $this->service(AuditLogInterface::class)->entries()[0]->actor->id);
    }

    /** Aufgaben (ADR 26): dieselben Rollen, Listener und Ausnahme bindet die App. */
    public function testTasksUseTheRolesOfTheApp(): void
    {
        $this->define('aufgaben', ['a' => ['type' => 'tasks', 'tasks' => [
            ['key' => 'eins', 'title' => 'Eins', 'role' => 'leitung'],
            ['key' => 'zwei', 'title' => 'Zwei', 'role' => 'leitung'],
            ['key' => 'drei', 'title' => 'Drei', 'role' => 'fehlt'],
        ]]]);
        $listener = new class () implements TaskListenerInterface {
            /** @var list<string> */
            public array $calls = [];

            public function opened(array $tasks, WorkflowInstance $instance): void
            {
                $this->calls[] = 'opened ' . count($tasks);
            }

            public function completed(Task $task, TaskProgress $progress, WorkflowInstance $instance): void
            {
                $this->calls[] = "{$task->key} {$progress->done}/{$progress->total}";
            }
        };
        $this->laravel()->scoped(TaskListenerInterface::class, static fn () => $listener);
        $this->laravel()->make(Repository::class)->set('wrkflw.approvers', BossApprovers::class);
        $id = $this->engine()->start('aufgaben')->id;
        $ids = array_map(static fn (Task $t): int => $t->id, $this->service(TaskRepositoryInterface::class)->tasksOf($id));

        $chef = new Actor('chef', 'Kim');
        $this->engine()->completeTask($ids[0], $chef);
        try {
            $this->engine()->completeTask($ids[2], $chef);
            self::fail('Ohne Rolle erledigt.');
        } catch (TaskDeniedException) {
        }

        // Eine Verwaltung ohne die Rolle, nur auf Wunsch der App.
        $this->laravel()->scoped(TaskSupervisorInterface::class, static fn () => new class () implements TaskSupervisorInterface {
            public function mayComplete(Task $task, Actor $actor): bool
            {
                return $actor->id === 'verwaltung';
            }
        });
        $this->laravel()->forgetScopedInstances();
        $this->engine()->completeTask($ids[2], new Actor('verwaltung', 'Uma'));
        $this->engine()->completeTask($ids[1], $chef);

        self::assertSame(InstanceStatus::Completed, $this->saved($id)?->status);
        self::assertSame(['opened 3', 'eins 1/3', 'drei 2/3', 'zwei 3/3'], $listener->calls);
    }

    public function testSettingsFromTheEnvironmentAreTexts(): void
    {
        $config = $this->laravel()->make(Repository::class);
        // Eine veröffentlichte Datei, in der Einträge fehlen: Es gelten die Vorgaben.
        $config->set('wrkflw.rest', ['timeout_seconds' => '2.5', 'allow_writes' => 'false', 'allowed_hosts' => ['*.example.org']]);

        $options = $this->service(RestOptions::class);
        self::assertSame(2.5, $options->timeoutSeconds);
        self::assertFalse($options->allowWrites);
        self::assertSame(['*.example.org'], $options->allowedHosts);
        self::assertSame(100, $options->maxResults);

        // Durchgesetzt wird die Liste nur hier.
        try {
            $this->service(UrlGuard::class)->check('https://fremd.example.com/');
            self::fail('Der fremde Host blieb unbemerkt.');
        } catch (BlockedUrlException $e) {
            self::assertStringContainsString('nicht freigegeben', $e->getMessage());
        }
    }

    /**
     * @return iterable<string, array{string, mixed, class-string}>
     */
    public static function mistakes(): iterable
    {
        yield 'keine Zahl' => ['engine.max_attempts', 'geheimwert', WorkflowEngine::class];
        yield 'keine Aktion' => ['actions', ['x' => BossApprovers::class], ActionRegistry::class];
        yield 'Liste ohne Namen' => ['actions', [RecordingAction::class], ActionRegistry::class];
        yield 'Klasse fehlt' => ['approvers', 'App\\Fehlt', WorkflowEngine::class];
        yield 'Präfix' => ['storage.prefix', 7, WorkflowEngine::class];
    }

    /**
     * @param class-string $service
     */
    #[DataProvider('mistakes')]
    public function testAMistakeNamesTheKeyAndNotTheValue(string $key, mixed $value, string $service): void
    {
        $this->laravel()->make(Repository::class)->set("wrkflw.{$key}", $value);
        try {
            $this->service($service);
            self::fail('Der Fehler blieb unbemerkt.');
        } catch (WorkflowException $e) {
            self::assertInstanceOf(ConfigurationException::class, $e);
            self::assertStringContainsString($key, $e->getMessage());
            self::assertStringNotContainsString('geheimwert', $e->getMessage());
        }
    }

    /** `config:cache` schreibt die Konfiguration mit `var_export`. */
    public function testTheConfigurationCanBeCached(): void
    {
        $config = require __DIR__ . '/../config/wrkflw.php';

        self::assertSame($config, eval('return ' . var_export($config, true) . ';'));
    }

    /**
     * @return array{string, int}
     */
    private function openApproval(): array
    {
        $this->define('antrag', [
            'ok' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'ende']]],
            'ende' => ['type' => 'automatic'],
        ]);
        $id = $this->engine()->start('antrag')->id;

        return [$id, $this->service(ApprovalRepositoryInterface::class)->approvalsOf($id)[0]->id];
    }
}
