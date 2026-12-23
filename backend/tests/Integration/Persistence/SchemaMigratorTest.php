<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use Illuminate\Database\Schema\Blueprint;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\Schema\Tables;
use WorkflowEngine\Persistence\SchemaMigrator;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/**
 * Schema über den Schema-Builder (ADR 17): frisch anlegen, und bestehende 2.x- und
 * 3.x-Datenbanken ohne Datenverlust auf 4.0 heben (F-114, #43/#44).
 */
final class SchemaMigratorTest extends IntegrationTestCase
{
    private const string WAITING = '11111111-1111-4111-8111-111111111111';

    /** Dateinamen der Migrationen, wie sie eine 3.x-Datenbank in wf_schema_version führt. */
    private const array NAMES_3X = [
        '001_wf_template_type.sql', '002_wf_definition_status.sql', '3.0.0-001-v3.sql', '3.0.0-002-rest.sql',
        '3.3.0-001-otp-throttle.sql', '3.3.0-002-publication.sql', '3.4.0-001-otp-requester.sql', '3.4.0-001-rest-endpoint.sql',
    ];

    private function dropAll(): void
    {
        $schema = $this->schema();
        $schema->disableForeignKeyConstraints();
        foreach (array_reverse(Tables::ALL) as $table) {
            $schema->dropIfExists($table);
        }
        $schema->enableForeignKeyConstraints();
    }

    private function migrator(): SchemaMigrator
    {
        return new SchemaMigrator($this->connection());
    }

    /**
     * Spalten je Tabelle der Engine: Name, Typ (mit `unsigned`), NULL, Vorgabe,
     * Autoinkrement; nach Namen sortiert.
     *
     * @return array<string, list<string>>
     */
    private function columns(): array
    {
        $out = [];
        foreach (Tables::ALL as $table) {
            $columns = array_map(
                static fn (array $c): string => implode(' ', [
                    Rows::str($c, 'name'),
                    Rows::str($c, 'type'),
                    $c['nullable'] === true ? 'null' : 'not null',
                    // SQLite gibt die Vorgabe so zurück, wie sie im DDL stand ('0' oder 0).
                    is_string($c['default']) ? trim($c['default'], "'") : 'ohne Vorgabe',
                    $c['auto_increment'] === true ? 'auto_increment' : '',
                ]),
                $this->schema()->getColumns($table),
            );
            sort($columns);
            $out[$table] = $columns;
        }

        return $out;
    }

    public function testFreshDatabaseGetsTheSchemaAndAllMigrationsMarked(): void
    {
        $this->dropAll();

        self::assertSame([SchemaMigrator::FRESH], $this->migrator()->migrate());
        foreach (Tables::ALL as $table) {
            self::assertTrue($this->schema()->hasTable($table), $table);
        }
        self::assertSame([], $this->migrator()->migrate(), 'zweiter Lauf ohne Wirkung');
        self::assertSame(Migrations::names(), $this->migrator()->appliedMigrations());
    }

    public function testMigrationsCanBeReplayedOnAnAlreadyMigratedDatabase(): void
    {
        $fresh = $this->columns();

        // Buchführung verloren (z. B. abgebrochener Lauf): alles läuft erneut, ohne Fehler.
        $this->connection()->table('wf_schema_version')->delete();
        self::assertSame(Migrations::names(), $this->migrator()->migrate());

        self::assertSame($fresh, $this->columns(), 'jede Spalte genau einmal');
        foreach (['idx_definition', 'idx_list'] as $index) {
            self::assertTrue($this->schema()->hasIndex('wf_instance', (new Tables($this->schema()))->indexName('wf_instance', $index)), $index);
        }
    }

    /**
     * 2.x-Stände: 2.0.0 hatte schon beide Spalten, ältere Datenbanken nicht (Migrationen
     * 001 und 002).
     *
     * @return iterable<string, array{bool}>
     */
    public static function states2x(): iterable
    {
        yield 'mit type und status' => [true];
        yield 'ohne type und status' => [false];
    }

    #[DataProvider('states2x')]
    public function testA2xDatabaseIsMigratedAndItsRunsContinue(bool $withLateColumns): void
    {
        $fresh = $this->columns();
        $this->dropAll();
        $this->load2x($withLateColumns);
        $before = $this->rows();

        self::assertSame(Migrations::names(), $this->migrator()->pending());
        self::assertSame(Migrations::names(), $this->migrator()->migrate());
        self::assertSame([], $this->migrator()->migrate());
        self::assertSame($fresh, $this->columns(), 'gleiche Spalten wie eine frische Datenbank');
        $this->assertRowsKept($before);
        foreach (['idx_definition', 'idx_list'] as $index) {
            self::assertTrue($this->schema()->hasIndex('wf_instance', (new Tables($this->schema()))->indexName('wf_instance', $index)), $index);
        }
        self::assertSame('2026-01-15 10:00:00', $this->connection()->table('wf_definition')->value('updated_at'), 'updated_at = created_at');

        $this->assertRunsContinue();
        $template = (new DatabaseTemplateRepository($this->connection()))->findTemplate('alt');
        self::assertSame(TemplateType::Email, $template?->type, 'bestehende Vorlagen bekommen den Typ email');
    }

    public function testA3xDatabaseKeepsItsBookkeepingAndData(): void
    {
        $fresh = $this->columns();
        $this->dropAll();
        $this->load3x();
        $before = $this->rows();

        self::assertSame(['4.0.0-001-approval', '4.1.0-001-draft-off', '4.1.0-002-definition-deleted', '4.1.0-003-task'], $this->migrator()->pending());
        self::assertSame(['4.0.0-001-approval', '4.1.0-001-draft-off', '4.1.0-002-definition-deleted', '4.1.0-003-task'], $this->migrator()->migrate(), 'nur, was seit 4.0 dazukam');
        self::assertSame([], $this->migrator()->migrate());
        self::assertSame(Migrations::names(), $this->migrator()->appliedMigrations());
        self::assertSame($fresh, $this->columns());
        $this->assertRowsKept($before);
        $this->assertRunsContinue();
    }

    /**
     * Bis 4.0 schaltete ein neuerer Entwurf den Ablauf aus. Damit nichts von selbst wieder
     * anläuft, bleibt genau das so (#108).
     */
    public function testWorkflowsSwitchedOffByADraftStayOff(): void
    {
        $this->connection()->table('wf_schema_version')->where('name', '4.1.0-001-draft-off')->delete();
        $before = [
            'entwurf-daneben' => ['active', 'draft'],
            'mehrere' => ['active', 'draft', 'draft'],
            'nur-entwurf' => ['draft'],
            'ausgeschaltet' => ['active', 'inactive', 'draft'],
            'veröffentlicht' => ['draft', 'active'],
            'aus' => ['active', 'inactive'],
        ];
        foreach ($before as $id => $statuses) {
            foreach ($statuses as $i => $status) {
                $this->connection()->table('wf_definition')->insert([
                    'id' => $id, 'version' => $i + 1, 'name' => $id, 'definition' => '{}', 'status' => $status, 'active' => $i + 1 === count($statuses) ? 1 : 0, 'updated_at' => '2026-01-01 00:00:00',
                ]);
            }
        }

        $logger = new ArrayLogger();
        self::assertSame(['4.1.0-001-draft-off'], (new SchemaMigrator($this->connection(), logger: $logger))->migrate());
        self::assertSame(['workflow.draft_switched_off'], array_values(array_unique(array_column($logger->records, 'message'))));
        self::assertEqualsCanonicalizing(
            [['definitionId' => 'entwurf-daneben', 'version' => 2], ['definitionId' => 'mehrere', 'version' => 3]],
            array_column($logger->records, 'context'),
        );

        $after = [];
        foreach (Rows::all($this->connection()->table('wf_definition')->orderBy('version')->get()) as $row) {
            $after[Rows::str($row, 'id')][] = Rows::str($row, 'status');
            self::assertSame('2026-01-01 00:00:00', Rows::str($row, 'updated_at'));
        }
        self::assertEquals([
            'entwurf-daneben' => ['active', 'inactive'],
            'mehrere' => ['active', 'draft', 'inactive'],
        ] + $before, $after);
    }

    /** Auch ohne Buchführung: Ein weiterer Lauf schaltet nichts aus, was seit 4.1 läuft. */
    public function testRepeatingTheMigrationKeepsDraftsMadeSince(): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $definition = static fn (string $id): WorkflowDefinition => DefinitionParser::fromArray(['id' => $id, 'startStep' => 'a', 'steps' => ['a' => ['type' => 'interactive']]]);
        $histories = [
            'neu' => [DefinitionStatus::Active, DefinitionStatus::Draft, DefinitionStatus::Draft],
            'wieder-ein' => [DefinitionStatus::Active, DefinitionStatus::Draft, DefinitionStatus::Inactive, DefinitionStatus::Draft, DefinitionStatus::Active, DefinitionStatus::Draft],
            'erst-entwurf' => [DefinitionStatus::Draft, DefinitionStatus::Active, DefinitionStatus::Draft],
        ];
        foreach ($histories as $id => $statuses) {
            foreach ($statuses as $status) {
                $repo->save($definition($id), $status);
            }
            self::assertSame(1, $this->connection()->table('wf_definition')->where('id', $id)->where('active', 1)->count(), $id);
        }
        $before = $this->rows();
        $logger = new ArrayLogger();

        for ($run = 0; $run < 2; ++$run) {
            $this->connection()->table('wf_schema_version')->where('name', '4.1.0-001-draft-off')->delete();
            (new SchemaMigrator($this->connection(), logger: $logger))->migrate();
        }

        self::assertEquals($before, $this->rows());
        self::assertSame([], $logger->records);
        foreach (array_keys($histories) as $id) {
            $repo->findDefinition($id);
        }
    }

    /** Stand 3.0 bis 3.2: Bremse, Veröffentlichungen und Endpunkte fehlen noch. */
    public function testAnEarly3xDatabaseGetsOnlyTheMissingMigrations(): void
    {
        $fresh = $this->columns();
        $this->dropAll();
        $this->load3x();
        foreach (['wf_otp_throttle', 'wf_publication', 'wf_rest_endpoint'] as $table) {
            $this->schema()->drop($table);
        }
        $this->connection()->table('wf_schema_version')->where('name', '>=', '3.3')->delete();
        $before = $this->rows();

        self::assertSame(
            ['3.3.0-001-otp-throttle', '3.3.0-002-publication', '3.4.0-001-otp-requester', '3.4.0-001-rest-endpoint', '4.0.0-001-approval', '4.1.0-001-draft-off', '4.1.0-002-definition-deleted', '4.1.0-003-task'],
            $this->migrator()->migrate(),
        );
        self::assertSame($fresh, $this->columns());
        $this->assertRowsKept($before);
        $this->assertRunsContinue();
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function startingPoints(): iterable
    {
        yield 'leere Datenbank' => ['leer'];
        yield '2.x' => ['2.x'];
        yield '3.0' => ['3.0'];
    }

    /**
     * DDL ist auf MariaDB und MySQL nicht transaktional: Bricht ein Lauf vor irgendeiner
     * schreibenden Anweisung ab, macht der nächste fertig. Schema und Daten sind danach
     * dieselben wie ohne Abbruch.
     */
    #[DataProvider('startingPoints')]
    public function testARunInterruptedBeforeAnyStatementIsCompletedByTheNext(string $from): void
    {
        $this->prepare($from);
        $this->migrator()->migrate();
        $expected = $this->structure();

        for ($n = 1; ; ++$n) {
            $this->prepare($from);
            $before = $from === 'leer' ? [] : $this->rows();
            if (!$this->migrateInterruptedBefore($n)) {
                break;
            }
            $this->migrator()->migrate();

            self::assertSame([], $this->migrator()->pending(), "Abbruch vor Anweisung {$n}");
            self::assertSame($expected, $this->structure(), "Abbruch vor Anweisung {$n}");
            if ($before !== []) {
                $this->assertRowsKept($before);
                self::assertSame('2026-01-15 10:00:00', $this->connection()->table('wf_definition')->value('updated_at'), "Abbruch vor Anweisung {$n}");
            }
        }
        self::assertGreaterThan(10, $n, 'Abbruchpunkte geprüft');
    }

    private function prepare(string $from): void
    {
        $this->dropAll();
        if ($from === '2.x') {
            $this->load2x(false);
        }
        if ($from === '3.0') {
            $this->load3x();
            foreach (['wf_otp_throttle', 'wf_publication', 'wf_rest_endpoint'] as $table) {
                $this->schema()->drop($table);
            }
            $this->connection()->table('wf_schema_version')->where('name', '>=', '3.3')->delete();
            $this->connection()->table('wf_definition')->update(['updated_at' => '2026-01-15 10:00:00']);
        }
    }

    /** @return bool ob der Lauf abgebrochen wurde (sonst hatte er weniger als `$n` Anweisungen) */
    private function migrateInterruptedBefore(int $n): bool
    {
        $connection = $this->newConnection();
        $count = 0;
        $connection->beforeExecuting(static function (string $query) use (&$count, $n): void {
            if (preg_match('/^\s*(create|alter|insert|update|drop)\b/i', $query) === 1 && ++$count === $n) {
                throw new \DomainException('Abbruch');
            }
        });
        try {
            (new SchemaMigrator($connection))->migrate();

            return false;
        } catch (\DomainException) {
            return true;
        } finally {
            $connection->disconnect();
        }
    }

    /**
     * Spalten, Indizes und Fremdschlüssel aller Tabellen, und welche Tabellen es gibt.
     *
     * @return array<string, mixed>
     */
    private function structure(): array
    {
        $out = ['columns' => $this->columns()];
        foreach (Tables::ALL as $table) {
            $indexes = $this->schema()->getIndexes($table);
            usort($indexes, static fn (array $a, array $b): int => $a['name'] <=> $b['name']);
            $out[$table] = [$indexes, $this->schema()->getForeignKeys($table)];
        }
        $out['tables'] = $this->schema()->getTableListing($this->schema()->getCurrentSchemaName(), false);

        return $out;
    }

    /** Abbruch in 3.0.0-001, nachdem die Spalte da ist, aber bevor sie gefüllt wurde. */
    public function testAnInterruptedUpgradeStillFillsUpdatedAt(): void
    {
        $fresh = $this->columns();
        $this->dropAll();
        $this->load2x(true);
        $this->schema()->table('wf_definition', static function (Blueprint $t): void {
            $t->dateTime('updated_at')->nullable();
        });

        self::assertSame(Migrations::names(), $this->migrator()->migrate());
        self::assertSame($fresh, $this->columns());
        self::assertSame('2026-01-15 10:00:00', $this->connection()->table('wf_definition')->value('updated_at'));
    }

    /** So reiht ein Host die Migrationen einzeln in seinen Ablauf ein (Laravel: eine Datei je Name). */
    public function testMigrationsCanBeAppliedOneByOne(): void
    {
        $fresh = $this->columns();
        $this->dropAll();
        $this->load2x(false);

        self::assertSame(['001_wf_template_type', '002_wf_definition_status'], $this->migrator()->migrate('002_wf_definition_status'));
        self::assertSame([], $this->migrator()->migrate('001_wf_template_type'), 'schon angewendet');
        foreach (Migrations::names() as $name) {
            $this->migrator()->migrate($name);
            self::assertContains($name, $this->migrator()->appliedMigrations());
        }
        self::assertSame([], $this->migrator()->pending());
        self::assertSame($fresh, $this->columns());
        $this->assertRunsContinue();
    }

    public function testApplyingOneMigrationToAnEmptyDatabaseInstallsEverything(): void
    {
        $this->dropAll();
        self::assertSame(Migrations::names(), $this->migrator()->pending());

        self::assertSame([SchemaMigrator::FRESH], $this->migrator()->migrate(Migrations::names()[0]));
        foreach (Migrations::names() as $name) {
            self::assertSame([], $this->migrator()->migrate($name));
        }
    }

    public function testAnUnknownMigrationIsRejected(): void
    {
        $this->expectException(WorkflowException::class);
        $this->migrator()->migrate('9.9.9-999-gibt-es-nicht');
    }

    public function testSchemaPathsFrom3xAreIgnored(): void
    {
        self::assertSame([], (new SchemaMigrator($this->pdo(), '/app/backend/schema.sql'))->migrate());
    }

    /**
     * Alle Zeilen aller vorhandenen Tabellen (ohne Buchführung).
     *
     * @return array<string, list<array<string, mixed>>>
     */
    private function rows(): array
    {
        $out = [];
        foreach (Tables::ALL as $table) {
            if ($table !== 'wf_schema_version' && $this->schema()->hasTable($table)) {
                $out[$table] = Rows::all($this->connection()->table($table)->get());
            }
        }
        self::assertNotSame([], array_filter($out));

        return $out;
    }

    /**
     * Jeder Wert von vorher ist noch da; neue Spalten dürfen dazukommen.
     *
     * @param array<string, list<array<string, mixed>>> $before
     */
    private function assertRowsKept(array $before): void
    {
        $after = $this->rows();
        foreach ($before as $table => $rows) {
            self::assertCount(count($rows), $after[$table], $table);
            foreach ($rows as $i => $row) {
                self::assertEquals($row, array_intersect_key($after[$table][$i], $row), $table);
            }
        }
    }

    private function assertRunsContinue(): void
    {
        $clock = new FrozenClock('2026-10-31 09:00:00');
        $repo = new DatabaseWorkflowRepository($this->connection(), $clock);
        $engine = new WorkflowEngine($repo, new ActionRegistry(), new SymfonyExpressionEvaluator($clock), $clock);

        $continued = $engine->handleEvent(self::WAITING, 'submit', ['ok' => true]);
        self::assertSame(InstanceStatus::Completed, $continued->status);
        self::assertSame('fertig', $continued->currentStep);
        self::assertSame('A-7', $continued->context['antrag_id']);
        self::assertNotEmpty($repo->findHistory(self::WAITING));

        $started = $engine->start('onboarding', ['person' => 'P-1']);
        self::assertSame(InstanceStatus::WaitingEvent, $started->status);
        self::assertSame(1, $started->definitionVersion);

        self::assertSame('Willkommen', $repo->listDefinitions()[0]->name);
    }

    private function load2x(bool $withLateColumns): void
    {
        $this->loadSql(dirname(__DIR__, 2) . '/Fixtures/schema-2x.sql');
        if (!$withLateColumns) {
            $this->schema()->table('wf_template', static fn (Blueprint $t) => $t->dropColumn('type'));
            $this->schema()->table('wf_definition', static fn (Blueprint $t) => $t->dropColumn('status'));
        }
        $this->insertData();
    }

    private function load3x(): void
    {
        $this->loadSql(dirname(__DIR__, 2) . '/Fixtures/schema-3x.sql');
        foreach (self::NAMES_3X as $name) {
            $this->connection()->table('wf_schema_version')->insert(['name' => $name]);
        }
        $this->insertData();
    }

    /** Daten wie in einer bestehenden Installation (Spalten, die es seit 2.x gibt). */
    private function insertData(): void
    {
        $definition = json_encode([
            'id' => 'onboarding',
            'name' => 'Willkommen',
            'startStep' => 'angaben',
            'steps' => [
                'angaben' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'ok']]], 'transitions' => [['to' => 'fertig', 'event' => 'submit']]],
                'fertig' => ['type' => 'automatic', 'transitions' => []],
            ],
        ], JSON_THROW_ON_ERROR);
        $db = $this->connection();
        $db->table('wf_definition')->insert(['id' => 'onboarding', 'version' => 1, 'name' => 'Willkommen', 'definition' => $definition, 'active' => 1, 'created_at' => '2026-01-15 10:00:00']);
        $db->table('wf_instance')->insert([
            'id' => self::WAITING,
            'definition_id' => 'onboarding',
            'definition_ver' => 1,
            'current_step' => 'angaben',
            'status' => 'waiting_event',
            'context' => json_encode(['antrag_id' => 'A-7', '__appliedEventIds' => ['x']], JSON_THROW_ON_ERROR),
            'attempts' => 0,
        ]);
        $db->table('wf_history')->insert(['instance_id' => self::WAITING, 'kind' => 'start', 'step' => 'angaben', 'detail' => '{}']);
        $db->table('wf_history')->insert(['instance_id' => self::WAITING, 'kind' => 'enter_step', 'step' => null, 'detail' => null, 'created_at' => '2026-03-29 02:30:00']);
        $db->table('wf_instance')->insert([
            'id' => '22222222-2222-4222-8222-222222222222',
            'definition_id' => 'geloescht',
            'definition_ver' => 7,
            'current_step' => 'warten',
            'status' => 'failed',
            'context' => json_encode(['name' => 'Zoë 🎉', 'gross' => 9007199254740993, 'tief' => ['a' => [null, true, 1.5]]], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            'wake_at' => '2026-02-01 08:00:00',
            'attempts' => 3,
            'subject_type' => 'order',
            'subject_id' => '123',
            'last_error' => str_repeat('Fehler ', 2000),
            'created_at' => '2025-12-31 23:59:59',
            'updated_at' => '2026-01-01 00:00:00',
        ]);
        $db->table('wf_template')->insert(['id' => 'alt', 'name' => 'Alte Vorlage', 'subject' => 'Betreff', 'body' => 'Inhalt']);
    }

    /**
     * Spielt eine SQL-Datei aus tests/Fixtures ein (Bestand aus 2.x/3.x). Beide liefen nur auf
     * MariaDB/MySQL; für SQLite wird die Datei übersetzt ({@see self::toSqlite()}).
     */
    private function loadSql(string $path): void
    {
        $sql = (string) preg_replace('/--.*$/m', '', (string) file_get_contents($path));
        foreach (array_map('trim', explode(';', $sql)) as $statement) {
            if ($statement !== '') {
                foreach ($this->isSqlite() ? self::toSqlite($statement) : [$statement] as $one) {
                    $this->pdo()->exec($one);
                }
            }
        }
    }

    /**
     * Ein CREATE TABLE für MariaDB als CREATE TABLE und CREATE INDEX für SQLite: gleiche
     * Tabellen und Spalten, Typen wie sie der Schema-Builder dort verwendet.
     *
     * @return list<string>
     */
    private static function toSqlite(string $statement): array
    {
        self::assertSame(1, preg_match('/^CREATE TABLE IF NOT EXISTS (\w+)/', $statement, $m));
        $table = $m[1];
        $indexes = [];
        $statement = (string) preg_replace_callback(
            '/,\s*KEY (\w+)\s*(\([^)]*\))/',
            static function (array $k) use ($table, &$indexes): string {
                $indexes[] = "CREATE INDEX {$table}_{$k[1]} ON {$table} {$k[2]}";

                return '';
            },
            $statement,
        );
        if (str_contains($statement, 'AUTO_INCREMENT')) {
            $statement = (string) preg_replace('/,\s*PRIMARY KEY \(id\)/', '', $statement);
        }

        return [(string) preg_replace(
            ['/\) ENGINE=.*$/s', '/\s+ON UPDATE CURRENT_TIMESTAMP/', '/BIGINT\s+NOT NULL AUTO_INCREMENT/', '/\bINT\b/', '/\b(VAR)?CHAR\(\d+\)/', '/\b(JSON|MEDIUMTEXT)\b/'],
            [')', '', 'INTEGER PRIMARY KEY AUTOINCREMENT NOT NULL', 'INTEGER', 'VARCHAR', 'TEXT'],
            $statement,
        ), ...$indexes];
    }
}
