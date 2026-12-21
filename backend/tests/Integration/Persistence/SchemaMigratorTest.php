<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Persistence\Schema\Migrations;
use WorkflowEngine\Persistence\Schema\Tables;
use WorkflowEngine\Persistence\SchemaMigrator;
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
                    var_export($c['default'], true),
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

    public function testA2xDatabaseIsMigratedAndItsRunsContinue(): void
    {
        $this->requireMySqlFamily('2.x lief nur auf MariaDB/MySQL');
        $fresh = $this->columns();
        $this->dropAll();
        $this->load2x();

        self::assertSame(Migrations::names(), $this->migrator()->migrate());
        self::assertSame([], $this->migrator()->migrate());
        self::assertSame($fresh, $this->columns(), 'gleiche Spalten wie eine frische Datenbank');
        foreach (['idx_definition', 'idx_list'] as $index) {
            self::assertTrue($this->schema()->hasIndex('wf_instance', $index), $index);
        }
        self::assertSame('Willkommen', $this->connection()->table('wf_definition')->value('name'));
        self::assertSame('2026-01-15 10:00:00', $this->connection()->table('wf_definition')->value('updated_at'), 'updated_at = created_at');

        $this->assertRunsContinue();
        $template = (new DatabaseTemplateRepository($this->connection()))->findTemplate('alt');
        self::assertSame(TemplateType::Email, $template?->type, 'bestehende Vorlagen bekommen den Typ email');
    }

    public function testA3xDatabaseKeepsItsBookkeepingAndData(): void
    {
        $this->requireMySqlFamily('3.x lief nur auf MariaDB/MySQL');
        $fresh = $this->columns();
        $this->dropAll();
        $this->loadSql(dirname(__DIR__, 2) . '/Fixtures/schema-3x.sql');
        foreach (self::NAMES_3X as $name) {
            $this->connection()->table('wf_schema_version')->insert(['name' => $name]);
        }
        $this->insertData();

        self::assertSame(['4.0.0-001-approval'], $this->migrator()->migrate(), 'nur, was seit 4.0 dazukam');
        self::assertSame([], $this->migrator()->migrate());
        self::assertSame(Migrations::names(), $this->migrator()->appliedMigrations());
        self::assertSame($fresh, $this->columns());
        $this->assertRunsContinue();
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

    private function load2x(): void
    {
        $this->loadSql(dirname(__DIR__, 2) . '/Fixtures/schema-2x.sql');

        // 2.x-Bestand: wf_template ohne type, wf_definition ohne status, wie vor den Migrationen 001/002.
        $this->pdo()->exec('ALTER TABLE wf_template DROP COLUMN type');
        $this->pdo()->exec('ALTER TABLE wf_definition DROP COLUMN status');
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
        $db->table('wf_template')->insert(['id' => 'alt', 'name' => 'Alte Vorlage', 'subject' => 'Betreff', 'body' => 'Inhalt']);
    }

    /** Spielt eine SQL-Datei aus tests/Fixtures ein (Bestand aus 2.x/3.x, nur MariaDB/MySQL). */
    private function loadSql(string $path): void
    {
        $lines = array_filter(preg_split('/\r?\n/', (string) file_get_contents($path)) ?: [], static fn (string $l): bool => !str_starts_with(ltrim($l), '--'));
        foreach (array_map('trim', explode(';', implode("\n", $lines))) as $statement) {
            if ($statement !== '') {
                $this->pdo()->exec($statement);
            }
        }
    }
}
