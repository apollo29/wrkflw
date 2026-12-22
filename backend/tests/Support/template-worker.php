<?php

declare(strict_types=1);

/*
 * Hilfsprozess für DatabaseTemplateAndLockTest: legt dieselben Vorlagen an (`create`) oder ändert
 * denselben Stand (`replace`) wie die anderen Prozesse, je Vorlage zu einem gemeinsamen Zeitpunkt,
 * und gibt die IDs aus, bei denen es geklappt hat.
 *
 * Aufruf: php template-worker.php <create|replace> <Name> <Startzeitpunkt (microtime)> <id,id,…>
 * Verbindung aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS.
 */

use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseTemplateRepository;

require dirname(__DIR__, 2) . '/vendor/autoload.php';

$args = $_SERVER['argv'] ?? [];
$arg = static fn (int $i): string => is_array($args) && is_string($args[$i] ?? null) ? $args[$i] : '';
$env = static fn (string $name, string $default): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$db = DatabaseConnection::fromDsn($env('WF_DB_DSN', ''), $env('WF_DB_USER', 'root'), $env('WF_DB_PASS', ''));
$db->getPdo();
$repo = new DatabaseTemplateRepository($db);

$won = [];
foreach (explode(',', $arg(4)) as $index => $id) {
    $new = new Template($id, $arg(2), TemplateType::Email, '', '');
    $old = new Template($id, 'Alt', TemplateType::Email, '', '');
    while (microtime(true) < (float) $arg(3) + $index * 0.02) {
        usleep(100);
    }
    if ($arg(1) === 'create' ? $repo->createTemplate($new) : $repo->replaceTemplate($new, $old->revision())) {
        $won[] = $id;
    }
}

echo implode(',', $won);
