<?php

declare(strict_types=1);

/*
 * Hilfsprozess für DatabaseWorkflowRepositoryTest: legt dieselben Abläufe an (`create`) oder ändert
 * denselben Stand (`replace`) wie die anderen Prozesse, je Ablauf zu einem gemeinsamen Zeitpunkt,
 * und gibt die IDs aus, bei denen es geklappt hat.
 *
 * Aufruf: php definition-worker.php <create|replace> <Name> <Startzeitpunkt (microtime)> <id,id,…>
 * Verbindung aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS.
 */

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;

require dirname(__DIR__, 2) . '/vendor/autoload.php';

$args = $_SERVER['argv'] ?? [];
$arg = static fn (int $i): string => is_array($args) && is_string($args[$i] ?? null) ? $args[$i] : '';
$env = static fn (string $name, string $default): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$db = DatabaseConnection::fromDsn($env('WF_DB_DSN', ''), $env('WF_DB_USER', 'root'), $env('WF_DB_PASS', ''));
$db->getPdo();
$repo = new DatabaseWorkflowRepository($db);

$definition = static fn (string $id, string $name): WorkflowDefinition => DefinitionParser::fromArray([
    'id' => $id,
    'name' => $name,
    'startStep' => 'a',
    'steps' => ['a' => ['type' => 'interactive']],
]);

$won = [];
foreach (explode(',', $arg(4)) as $index => $id) {
    $revision = $arg(1) === 'create'
        ? null
        : DefinitionRevision::of(1, DefinitionStatus::Active, DefinitionRevision::json($definition($id, 'Alt')));
    while (microtime(true) < (float) $arg(3) + $index * 0.02) {
        usleep(100);
    }
    if ($repo->saveIf($definition($id, $arg(2)), DefinitionStatus::Active, $revision) !== null) {
        $won[] = $id;
    }
}

echo implode(',', $won);
