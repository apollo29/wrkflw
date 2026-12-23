<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Schema\Blueprint;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Model\Condition;
use WorkflowEngine\Model\ConditionOperator;
use WorkflowEngine\Persistence\ClaimStrategy;
use WorkflowEngine\Persistence\DatabaseApprovalRepository;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseDataSourceStore;
use WorkflowEngine\Persistence\DatabaseOtpThrottle;
use WorkflowEngine\Persistence\DatabasePublicationRepository;
use WorkflowEngine\Persistence\DatabaseTaskRepository;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseTriggerLock;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Persistence\Schema\Tables;
use WorkflowEngine\Persistence\SchemaMigrator;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskState;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RestFixtures;

/**
 * Einstellbares Tabellen-Präfix (#44): Die Engine nutzt nur ihre eigenen Tabellen, auch
 * zusammen mit dem Präfix der Verbindung (Laravel) und neben einer zweiten Installation.
 */
final class TablePrefixTest extends IntegrationTestCase
{
    /**
     * @return iterable<string, array{string, string}> Präfix der Verbindung und der Engine
     */
    public static function prefixes(): iterable
    {
        yield 'Präfix der Engine' => ['', 'coach_'];
        yield 'Präfix der Verbindung' => ['app_', 'wf_'];
        yield 'beide' => ['app_', 'flow_'];
    }

    /**
     * setUp() hat die Tabellen schon mit `wf_` angelegt; die zweite Installation kommt in
     * dieselbe Datenbank (Namen von Fremdschlüsseln und Indizes dürfen nicht kollidieren).
     */
    #[DataProvider('prefixes')]
    public function testASecondInstallationWithAnotherPrefixIsIndependent(string $connectionPrefix, string $prefix): void
    {
        $db = $this->prefixedConnection($connectionPrefix);
        $names = new TableNames($prefix);
        $migrator = new SchemaMigrator($db, $names);

        self::assertSame(Migrations::names(), $migrator->pending());
        self::assertSame([SchemaMigrator::FRESH], $migrator->migrate());
        self::assertSame([], $migrator->migrate());
        self::assertSame(Migrations::names(), $migrator->appliedMigrations());
        foreach (Tables::ALL as $table) {
            self::assertTrue($this->schema()->hasTable($connectionPrefix . $names->of($table)), $table);
        }

        $this->useEveryTable($db, $names);

        foreach (Tables::ALL as $table) {
            if ($table !== 'wf_schema_version') {
                self::assertSame(0, $this->connection()->table($table)->count(), "{$table} gehört der ersten Installation");
                self::assertGreaterThan(0, $db->table($names->of($table))->count(), $table);
            }
        }

        // Die Fremdschlüssel hängen an der eigenen Tabelle: Verlauf, Freigaben und Aufgaben gehen mit dem Durchlauf.
        $db->table($names->of('wf_instance'))->delete();
        self::assertSame(0, $db->table($names->of('wf_history'))->count());
        self::assertSame(0, $db->table($names->of('wf_approval'))->count());
        self::assertSame(0, $db->table($names->of('wf_task'))->count());
    }

    #[DataProvider('prefixes')]
    public function testMigrationsCanBeReplayedWithAPrefix(string $connectionPrefix, string $prefix): void
    {
        $db = $this->prefixedConnection($connectionPrefix);
        $names = new TableNames($prefix);
        $migrator = new SchemaMigrator($db, $names);
        $migrator->migrate();
        $instance = $names->of('wf_instance');
        $indexes = $db->getSchemaBuilder()->getIndexes($instance);

        $db->table($names->of('wf_schema_version'))->delete();
        self::assertSame(Migrations::names(), $migrator->migrate());
        self::assertSame($indexes, $db->getSchemaBuilder()->getIndexes($instance), 'kein Index doppelt');
    }

    public function testATableOfTheHostWithTheSameNameIsLeftAlone(): void
    {
        $this->schema()->create('coach_users', static fn (Blueprint $t) => $t->string('id', 10)->primary());
        $this->connection()->table('coach_users')->insert(['id' => 'u-1']);

        (new SchemaMigrator($this->connection(), new TableNames('coach_')))->migrate();

        self::assertSame(1, $this->connection()->table('coach_users')->count());
    }

    private function prefixedConnection(string $prefix): Connection
    {
        return $prefix === ''
            ? $this->connection()
            : DatabaseConnection::fromDsn(self::dsn(), self::env('WF_DB_USER', 'root'), self::env('WF_DB_PASS', ''), $prefix);
    }

    /** Ruft jede Methode der Ablage auf, die eine Tabelle nennt; am Ende hat jede Tabelle Zeilen. */
    private function useEveryTable(Connection $db, TableNames $names): void
    {
        $clock = new FrozenClock('2026-10-31 09:00:00');
        $now = $clock->now();

        $repo = new DatabaseWorkflowRepository($db, $clock, names: $names);
        $definition = DefinitionParser::fromArray(['id' => 'ablauf', 'name' => 'Ablauf', 'startStep' => 's', 'steps' => ['s' => ['type' => 'automatic', 'action' => 'send_email', 'config' => ['templateId' => 'mail']]]]);
        self::assertSame(1, $repo->save($definition, DefinitionStatus::Active)->version);
        self::assertSame(2, $repo->save($definition, DefinitionStatus::Active)->version);
        $repo->saveInstance(new WorkflowInstance(id: 'i-1', definitionId: 'ablauf', definitionVersion: 1, currentStep: 's', status: InstanceStatus::WaitingTimer, context: ['a' => 1], wakeAt: $now->modify('-1 minute')));
        $repo->logHistory('i-1', HistoryKind::Start, 's');
        self::assertCount(1, $repo->findHistory('i-1'));
        self::assertSame(2, $repo->findDefinition('ablauf')->version);
        self::assertSame(1, $repo->listDefinitions()[0]->runningInstances);
        self::assertSame([2, 1], array_column($repo->versions('ablauf'), 'version'));
        self::assertSame(VersionDeleteBlock::Referenced, $repo->deleteVersion('ablauf', 1));
        self::assertNotNull($repo->findJson('ablauf'));
        self::assertCount(2, $repo->templateUsage('mail'));
        self::assertSame([], $repo->modelUsage('antrag'));
        self::assertSame('Ablauf', $repo->listInstances(new InstanceFilter())[0]->definitionName);
        self::assertSame(1, $repo->countByStatus()['waiting_timer']);
        self::assertCount(1, $repo->claimDue($now, 10, 300));
        self::assertSame(InstanceStatus::Running, $repo->findInstance('i-1')?->status);
        self::assertCount(1, (new DatabaseWorkflowRepository($db, $clock, ClaimStrategy::CompareAndSet, $names))->claimDue($now->modify('+1 hour'), 10, 300));

        $approvals = new DatabaseApprovalRepository($db, $clock, $names);
        $request = static fn (): Approval => $approvals->request(new Approval(0, 'i-1', 's', 'Freigabe', 'leitung', 1, ApprovalState::Open, $now));
        $first = $approvals->exclusively('i-1', $request);
        self::assertTrue($approvals->decide($first->decided(ApprovalState::Approved, new Actor('u-1', 'Lea'), null, $now)));
        $approvals->exclusively('i-1', $request);
        self::assertSame('Ablauf', $approvals->openFor(['leitung'])[0]->definitionName);
        self::assertSame(1, $approvals->countOpenFor(['leitung']));
        $approvals->skipOpen('i-1');
        self::assertSame(ApprovalState::Approved, $approvals->findApproval($first->id)?->state);
        self::assertCount(2, $approvals->approvalsOf('i-1'));

        $tasks = new DatabaseTaskRepository($db, $clock, $names);
        [$task] = $tasks->exclusively('i-1', static fn (): array => $tasks->open([new Task(0, 'i-1', 's', 1, 1, 'k', 'Aufgabe', 'it', TaskState::Open, $now)]));
        self::assertSame('Ablauf', $tasks->openFor(['it'])[0]->definitionName);
        self::assertSame(1, $tasks->countOpenFor(['it']));
        self::assertTrue($tasks->complete($task->done(new Actor('u-1', 'Ida'), null, $now)));
        $tasks->skipOpen('i-1');
        self::assertSame(TaskState::Done, $tasks->findTask($task->id)?->state);
        self::assertSame(1, $tasks->progressOf(['i-1'])['i-1']->done);
        self::assertCount(1, $tasks->tasksOf('i-1'));

        $templates = new DatabaseTemplateRepository($db, $names);
        $templates->saveTemplate(new Template('mail', 'Mail', TemplateType::Email, 'Betreff', 'Inhalt'));
        $templates->saveTemplate(new Template('weg', 'Weg', TemplateType::Page, '', 'Inhalt'));
        $templates->deleteTemplate('weg');
        self::assertCount(1, $templates->listTemplates());
        self::assertNotNull($templates->findTemplate('mail'));

        $lock = new DatabaseTriggerLock($db, $names);
        self::assertTrue($lock->acquire('t', '1', $now, $now->modify('+1 day')));
        self::assertFalse($lock->acquire('t', '1', $now, $now->modify('+1 day')));
        self::assertTrue($lock->acquire('t', '2', $now, $now->modify('+1 day')));
        $lock->release('t', '2');

        self::assertTrue((new DatabaseOtpThrottle($db, $names))->acquire('k', 'r', $now, 60, 5));

        $publications = new DatabasePublicationRepository($db, $clock, $names);
        foreach (['anmeldung', 'weg'] as $name) {
            $publications->savePublication(new Publication(name: $name, definitionId: 'ablauf', title: 'Titel', description: '', active: true, validUntil: null, fixedInputs: [], urlInputs: []));
        }
        self::assertTrue($publications->deletePublication('weg'));
        $publications->recordStart('anmeldung');
        self::assertSame(1, $publications->findPublication('anmeldung')?->starts);
        self::assertCount(1, $publications->allPublications());

        $store = new DatabaseDataSourceStore($db, $clock, $names);
        $trigger = new AdminTrigger('offene', 'Offene', 'antrag', [new Condition('status', ConditionOperator::Eq, 'offen')], 'ablauf', [], 15, 7, true);
        // Zweimal: nach dem Löschen bleibt je Tabelle eine Zeile für die Zählung am Schluss.
        foreach ([true, false] as $delete) {
            $store->saveConnection(RestFixtures::connection());
            $store->saveModel(RestFixtures::model());
            $store->saveEndpoint(RestFixtures::endpoint());
            $store->saveTrigger($trigger);
            $store->markPolled('offene', $now);
            self::assertCount(1, $store->allConnections());
            self::assertCount(1, $store->allModels());
            self::assertCount(1, $store->allEndpoints());
            self::assertCount(1, $store->allTriggers());
            if ($delete) {
                $store->deleteConnection('antrag-api');
                $store->deleteModel('antrag');
                $store->deleteEndpoint('kontakt_anlegen');
                $store->deleteTrigger('offene');
            }
        }
        self::assertNotNull($store->findConnection('antrag-api'));
        self::assertNotNull($store->findModel('antrag'));
        self::assertNotNull($store->findEndpoint('kontakt_anlegen'));
        self::assertNotNull($store->findTrigger('offene'));
        $store->record(new AuditEntry($now, new Actor('u-1', 'Admin'), 'model.created', 'model', 'antrag'));
        self::assertCount(1, $store->entries());
    }
}
