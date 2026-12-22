<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;
use WorkflowEngine\Persistence\DatabaseTriggerLock;
use WorkflowEngine\Persistence\PdoDataSourceStore;
use WorkflowEngine\Persistence\PdoOtpThrottle;
use WorkflowEngine\Persistence\PdoPublicationRepository;
use WorkflowEngine\Persistence\PdoTablePersistence;
use WorkflowEngine\Persistence\PdoTemplateRepository;
use WorkflowEngine\Persistence\PdoTriggerLock;
use WorkflowEngine\Persistence\PdoWorkflowRepository;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

final class DatabaseTemplateAndLockTest extends IntegrationTestCase
{
    public function testTemplatesRoundTripByType(): void
    {
        $repo = new DatabaseTemplateRepository($this->connection());
        $mail = new Template('antrag-ok', 'Antrag bestätigt', TemplateType::Email, 'Ihr Antrag {{antrag_id}}', '<p>Hallo</p>');
        $page = new Template('antrag-info', 'Hinweise zum Antrag', TemplateType::Page, '', '<p>Info</p>');
        $repo->saveTemplate($mail);
        $repo->saveTemplate($page);

        self::assertEquals($mail, $repo->findTemplate('antrag-ok'));
        self::assertEquals([$page], $repo->listTemplates(TemplateType::Page));
        self::assertCount(2, $repo->listTemplates());

        $repo->saveTemplate(new Template('antrag-ok', 'Neu', TemplateType::Email, 'B', 'I'));
        self::assertSame('Neu', $repo->findTemplate('antrag-ok')?->name);

        $repo->deleteTemplate('antrag-ok');
        self::assertNull($repo->findTemplate('antrag-ok'));
    }

    public function testCreateAndReplaceRespectWhatIsStored(): void
    {
        $repo = new DatabaseTemplateRepository($this->connection());
        $a = new Template('t', 'Ä', TemplateType::Email, 'Betreff', "<p>A</p>\n");
        self::assertFalse($repo->replaceTemplate($a, $a->revision()), 'gibt es noch nicht');
        self::assertTrue($repo->createTemplate($a));
        self::assertSame($a->revision(), $repo->findTemplate('t')?->revision());
        self::assertFalse($repo->createTemplate(new Template('t', 'B', TemplateType::Page, '', 'B')));
        self::assertEquals($a, $repo->findTemplate('t'));

        // Nur die Gross-/Kleinschreibung ist anders: auch das ist ein anderer Stand.
        $b = new Template('t', 'ä', TemplateType::Email, 'Betreff', "<p>A</p>\n");
        self::assertTrue($repo->replaceTemplate($b, $a->revision()));
        self::assertFalse($repo->replaceTemplate($a, $a->revision()));
        self::assertEquals($b, $repo->findTemplate('t'));
        self::assertTrue($repo->replaceTemplate($b, $b->revision()), 'unverändert speichern geht');
    }

    /**
     * @return iterable<string, array{string}>
     */
    public static function races(): iterable
    {
        yield 'neu anlegen' => ['create'];
        yield 'denselben Stand ändern' => ['replace'];
    }

    /** Fünf Prozesse zugleich: je Vorlage gewinnt genau einer, und seine Fassung steht da. */
    #[DataProvider('races')]
    public function testOnlyOneOfSeveralWritersWins(string $command): void
    {
        $repo = new DatabaseTemplateRepository($this->connection());
        $ids = array_map(static fn (int $i): string => "t{$i}", range(1, 25));
        if ($command === 'replace') {
            foreach ($ids as $id) {
                $repo->saveTemplate(new Template($id, 'Alt', TemplateType::Email, '', ''));
            }
        }
        $winners = $this->finish($this->startWorkers($command, $ids, microtime(true) + 0.5));
        foreach ($ids as $id) {
            self::assertCount(1, $winners[$id] ?? [], $id);
            self::assertSame($winners[$id][0], $repo->findTemplate($id)?->name);
        }
    }

    /** Wartende Einfügungen auf dieselbe gelöschte Zeile sperren sich gegenseitig aus (1213). */
    public function testCreatingWhileTheSameTemplateIsBeingDeletedHasOneWinner(): void
    {
        $this->requireMySqlFamily('SQLite sperrt die ganze Datei');
        $db = $this->connection();
        $repo = new DatabaseTemplateRepository($db);
        $repo->saveTemplate(new Template('t', 'Alt', TemplateType::Email, '', ''));

        $db->beginTransaction();
        $repo->deleteTemplate('t');
        $workers = $this->startWorkers('create', ['t'], microtime(true) + 0.3);
        usleep(1_000_000);
        $db->commit();

        $winners = $this->finish($workers);
        self::assertCount(1, $winners['t'] ?? []);
        self::assertSame($winners['t'][0], $repo->findTemplate('t')?->name);
    }

    /** Die Transaktion des Hosts hat die Vorlage schon gelesen; ihr Schnappschuss ist veraltet. */
    public function testReplaceSeesForeignChangesInsideAHostTransaction(): void
    {
        $this->requireMySqlFamily('SQLite lässt nach fremden Änderungen gar nicht mehr schreiben');
        $db = $this->connection();
        $repo = new DatabaseTemplateRepository($db);
        $old = new Template('t', 'Alt', TemplateType::Email, '', '');
        $repo->saveTemplate($old);

        $db->beginTransaction();
        self::assertSame('Alt', $repo->findTemplate('t')?->name);
        self::assertSame(['t' => ['P0']], $this->finish($this->startWorkers('replace', ['t'], 0.0, 1)));
        self::assertFalse($repo->replaceTemplate(new Template('t', 'Host', TemplateType::Email, '', ''), $old->revision()));
        $db->commit();
        self::assertSame('P0', $repo->findTemplate('t')->name);
    }

    /**
     * @param list<string> $ids
     *
     * @return array<string, array{resource, resource, resource}>
     */
    private function startWorkers(string $command, array $ids, float $start, int $count = 5): array
    {
        $workers = [];
        for ($n = 0; $n < $count; ++$n) {
            $process = proc_open(
                [PHP_BINARY, dirname(__DIR__, 2) . '/Support/template-worker.php', $command, "P{$n}", (string) $start, implode(',', $ids)],
                [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
                $pipes,
            );
            self::assertIsResource($process);
            $workers["P{$n}"] = [$process, $pipes[1], $pipes[2]];
        }

        return $workers;
    }

    /**
     * @param array<string, array{resource, resource, resource}> $workers
     *
     * @return array<string, list<string>> Gewinner je Vorlage
     */
    private function finish(array $workers): array
    {
        $winners = [];
        foreach ($workers as $name => [$process, $stdout, $stderr]) {
            $output = (string) stream_get_contents($stdout);
            $errors = (string) stream_get_contents($stderr);
            self::assertSame(0, proc_close($process), $output . $errors);
            foreach (array_filter(explode(',', trim($output))) as $id) {
                $winners[$id][] = $name;
            }
        }

        return $winners;
    }

    public function testTriggerLockAllowsOneStartPerSubjectUntilItExpires(): void
    {
        $clock = new FrozenClock('2026-10-31 09:00:00');
        $lock = new DatabaseTriggerLock($this->connection());
        $until = $clock->now()->modify('+7 days');

        self::assertTrue($lock->acquire('frist', 'antrag:A-1', $clock->now(), $until));
        self::assertFalse($lock->acquire('frist', 'antrag:A-1', $clock->now(), $until));
        self::assertTrue($lock->acquire('frist', 'antrag:A-2', $clock->now(), $until));
        self::assertTrue($lock->acquire('anderer', 'antrag:A-1', $clock->now(), $until));

        $clock->advance('+7 days +1 second');
        self::assertTrue($lock->acquire('frist', 'antrag:A-1', $clock->now(), $clock->now()->modify('+7 days')));

        $lock->release('frist', 'antrag:A-2');
        self::assertTrue($lock->acquire('frist', 'antrag:A-2', $clock->now(), $until));
    }

    /** Übergang aus 3.x: die veralteten `Pdo*`-Klassen nehmen weiter ein `\PDO` (ADR 17). */
    public function testDeprecatedPdoClassesStillAcceptAPdo(): void
    {
        $clock = new FrozenClock('2026-10-31 09:00:00');
        $pdo = $this->pdo();

        $templates = new PdoTemplateRepository($pdo);
        $templates->saveTemplate(new Template('t', 'T', TemplateType::Page, '', 'I'));
        self::assertSame('T', (new DatabaseTemplateRepository($this->connection()))->findTemplate('t')?->name);

        self::assertTrue((new PdoTriggerLock($pdo))->acquire('frist', 'a', $clock->now(), $clock->now()->modify('+1 day')));
        self::assertTrue((new PdoOtpThrottle($pdo))->acquire(str_repeat('a', 64), str_repeat('b', 64), $clock->now(), 60, 5));
        self::assertSame([], (new PdoWorkflowRepository($pdo, $clock))->listDefinitions());
        self::assertSame([], (new PdoDataSourceStore($pdo, $clock))->allConnections());
        self::assertSame([], (new PdoPublicationRepository($pdo, $clock))->allPublications());
        $model = DataModel::define('vorlage', 'Vorlagen')->source('wf_template')->text('name', 'Name')->build();
        self::assertSame('T', (new PdoTablePersistence($pdo))->load($model, 't')['name'] ?? null);
    }
}
