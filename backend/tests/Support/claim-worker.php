<?php

declare(strict_types=1);

/*
 * Hilfsprozess für ClaimDueInstancesTest: ein Hintergrundlauf, der belegt, bis nichts
 * mehr fällig ist, und die belegten ids als JSON ausgibt.
 *
 * Aufruf: php claim-worker.php <SkipLocked|CompareAndSet> <Uhrzeit> <Startzeitpunkt (microtime)>
 * Verbindung aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS.
 */

use WorkflowEngine\Persistence\ClaimStrategy;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Tests\Support\FrozenClock;

require dirname(__DIR__, 2) . '/vendor/autoload.php';

$args = $_SERVER['argv'] ?? [];
$arg = static fn (int $i, string $default): string => is_array($args) && is_string($args[$i] ?? null) ? $args[$i] : $default;
[$strategy, $time, $start] = [$arg(1, ''), $arg(2, ''), $arg(3, '0')];
$env = static fn (string $name, string $default): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$clock = new FrozenClock($time);
$repo = new DatabaseWorkflowRepository(
    DatabaseConnection::fromDsn($env('WF_DB_DSN', ''), $env('WF_DB_USER', 'root'), $env('WF_DB_PASS', '')),
    $clock,
    $strategy === 'SkipLocked' ? ClaimStrategy::SkipLocked : ClaimStrategy::CompareAndSet,
);

// Alle Läufe beginnen gleichzeitig.
while (microtime(true) < (float) $start) {
    usleep(1000);
}

$claimed = [];
$empty = 0;
while ($empty < 3) {
    $batch = $repo->claimDue($clock->now(), 5, 300);
    $empty = $batch === [] ? $empty + 1 : 0;
    foreach ($batch as $instance) {
        $claimed[] = $instance->id;
    }
}

echo json_encode($claimed, JSON_THROW_ON_ERROR);
