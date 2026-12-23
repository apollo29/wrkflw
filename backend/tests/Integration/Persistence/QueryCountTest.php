<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Der Hintergrundlauf soll auch auf kleinem Webhosting schnell sein. */
final class QueryCountTest extends IntegrationTestCase
{
    /**
     * Timer, Mail, Unter-Ablauf und Formular. Vor dem Löschen über das Subjekt (ADR 23) waren es 60. Dazu kommt
     * eine je Eintrag im Verlauf, vor dem noch niemand unter der Sperre nachsah (auf SQLite meist zwei), und zwei
     * bei der Rückgabe des Unter-Ablaufs, ausserdem je Start die Sperre auf der Definition (#113) und je Hintergrundlauf
     * eine für verlorene Rückgaben (ADR 25). Steigt die Zahl, zuerst prüfen, ob die neue Abfrage nötig ist.
     */
    public function testAWholeRunNeedsFewQueries(): void
    {
        $h = new DatabaseApprovalEngine($this->connection());
        $define = static fn (string $id, string $start, array $steps) => $h->workflows->save(
            DefinitionParser::fromArray(['id' => $id, 'startStep' => $start, 'steps' => $steps]),
            DefinitionStatus::Active,
        );
        $define('kind', 'a', ['a' => ['transitions' => [['to' => 'b']]], 'b' => []]);
        $define('ablauf', 'timer', [
            'timer' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'mail']]],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'kind']]],
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [['to' => 'formular']]],
            'formular' => ['type' => 'interactive', 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]);
        $db = $this->connection();
        $db->enableQueryLog();

        $id = $h->engine->start('ablauf')->id;
        $h->clock->advance('+1 hour');
        (new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock, new ArrayLogger()))->tick();
        $h->engine->handleEvent($id, 'weiter');

        self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($id)?->status);
        self::assertLessThanOrEqual($db->getDriverName() === 'sqlite' ? 74 : 70, count($db->getQueryLog()));
    }
}
