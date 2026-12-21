<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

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
