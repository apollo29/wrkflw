<?php

declare(strict_types=1);

/*
 * Hilfsprozess für DatabaseWorkflowRepositoryTest: legt dieselben Abläufe an (`create`) oder ändert
 * denselben Stand (`replace`) oder verwirft denselben Entwurf (`discard`) wie die anderen Prozesse, je Ablauf zu einem gemeinsamen Zeitpunkt,
 * und gibt die IDs aus, bei denen es geklappt hat.
 *
 * Aufruf: php definition-worker.php <create|replace|discard> <Name> <Startzeitpunkt (microtime)> <id,id,…>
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
    $json = DefinitionRevision::json($definition($id, 'Alt'));
    $revision = match ($arg(1)) {
        'create' => null,
        'discard' => DefinitionRevision::of(2, DefinitionStatus::Draft, $json),
        default => DefinitionRevision::of(1, DefinitionStatus::Active, $json),
    };
    while (microtime(true) < (float) $arg(3) + $index * 0.02) {
        usleep(100);
    }
    // Beim Verwerfen speichert jeder zweite Prozess stattdessen: Auch dann gewinnt nur einer.
    $done = $arg(1) === 'discard' && (int) substr($arg(2), 1) % 2 === 0
        ? $repo->discardDraft($id, (string) $revision) === null
        : $repo->saveIf($definition($id, $arg(2)), DefinitionStatus::Active, $revision) !== null;
    if ($done) {
        $won[] = $id;
    }
}

echo implode(',', $won);
