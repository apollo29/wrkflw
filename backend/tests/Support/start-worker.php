<?php

declare(strict_types=1);

/*
 * Hilfsprozess für StartRaceTest: startet Durchläufe oder ändert oder löscht denselben Ablauf wie
 * die anderen Prozesse, je Ablauf zu einem gemeinsamen Zeitpunkt.
 *
 * Aufruf: php start-worker.php <start|off|delete> <Startzeitpunkt (microtime)> <id,id,…>
 * Verbindung aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS.
 */

use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;

require dirname(__DIR__, 2) . '/vendor/autoload.php';

$args = $_SERVER['argv'] ?? [];
$arg = static fn (int $i): string => is_array($args) && is_string($args[$i] ?? null) ? $args[$i] : '';
$env = static fn (string $name, string $default): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$db = DatabaseConnection::fromDsn($env('WF_DB_DSN', ''), $env('WF_DB_USER', 'root'), $env('WF_DB_PASS', ''));
$db->getPdo();
$repo = new DatabaseWorkflowRepository($db);
$engine = new WorkflowEngine($repo, new ActionRegistry(), new SymfonyExpressionEvaluator());

$aus = static fn (string $id): WorkflowDefinition => DefinitionParser::fromArray(['id' => $id, 'name' => 'Aus', 'startStep' => 'neu', 'steps' => ['neu' => ['type' => 'interactive']]]);

foreach (explode(',', $arg(3)) as $index => $id) {
    $at = (float) $arg(2) + $index * 0.03;
    while (microtime(true) < $at) {
        usleep(50);
    }
    usleep(random_int(0, 4000));
    if ($arg(1) === 'delete') {
        $saved = $repo->save($off = $aus($id), DefinitionStatus::Inactive);
        $repo->deleteDefinition($id, DefinitionRevision::of($saved->version, $saved->status, DefinitionRevision::json($off)));
        continue;
    }
    if ($arg(1) === 'off') {
        $repo->save($aus($id), DefinitionStatus::Inactive);
        continue;
    }
    try {
        $engine->start($id);
    } catch (NotFoundException) {
        // schon ausgeschaltet
    }
}
