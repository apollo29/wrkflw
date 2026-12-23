<?php

declare(strict_types=1);

/*
 * Hilfsprozess für StartRaceTest: startet Durchläufe oder ändert oder löscht denselben Ablauf wie
 * die anderen Prozesse. Der Test gibt jede Runde frei, sobald alle bereit sind: Er schreibt den Zeitpunkt
 * (microtime) auf die Standardeingabe, der Prozess meldet sich vor jeder Runde mit «bereit» und schreibt
 * danach, was herauskam.
 *
 * Aufruf: php start-worker.php <start|off|delete> <id,id,…>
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

foreach (explode(',', $arg(2)) as $index => $id) {
    echo "bereit\n";
    $at = (float) fgets(STDIN);
    while (microtime(true) < $at) {
        usleep(50);
    }
    usleep(random_int(0, 4000));
    // Drei Starts gegen eine Änderung: Auf langsamen Maschinen gewänne sonst kaum je die Änderung. In jeder dritten
    // Runde hat sie darum Vorsprung.
    if ($arg(1) === 'start' && $index % 3 === 0) {
        usleep(20_000);
    }
    if ($arg(1) === 'delete') {
        $saved = $repo->save($off = $aus($id), DefinitionStatus::Inactive);
        $block = $repo->deleteDefinition($id, DefinitionRevision::of($saved->version, $saved->status, DefinitionRevision::json($off)));
        echo $block === null ? 'deleted' : $block->value, "\n";
        continue;
    }
    if ($arg(1) === 'off') {
        echo 'version ', $repo->save($aus($id), DefinitionStatus::Inactive)->version, "\n";
        continue;
    }
    try {
        $engine->start($id);
        echo "started\n";
    } catch (NotFoundException) {
        echo "not_found\n"; // schon ausgeschaltet
    }
}
