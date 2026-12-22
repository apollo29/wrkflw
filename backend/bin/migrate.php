<?php

declare(strict_types=1);

/*
 * Bringt die Datenbank auf den Stand von 4.0 (Schema-Builder, ADR 17): legt sie neu an oder
 * hebt eine 2.x- oder 3.x-Datenbank an (siehe docs/migration-v4.md). Mehrfach ausführbar.
 *
 * Verbindung über WF_DB_DSN (+ WF_DB_USER, WF_DB_PASS) oder DB_HOST, DB_PORT, DB_NAME,
 * DB_USER, DB_PASS. MariaDB, MySQL oder SQLite (`WF_DB_DSN=sqlite:/pfad/datei.db`).
 * WF_TABLE_PREFIX: Präfix der Tabellen (Standard `wf_`), dasselbe wie in der Host-App.
 */

use Psr\Log\AbstractLogger;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Persistence\SchemaMigrator;

foreach ([dirname(__DIR__) . '/vendor/autoload.php', dirname(__DIR__, 4) . '/autoload.php'] as $file) {
    if (is_file($file)) {
        require $file;
        break;
    }
}

$env = static fn (string $name, string $default = ''): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$dsn = $env('WF_DB_DSN') !== ''
    ? $env('WF_DB_DSN')
    : sprintf('mysql:host=%s;port=%s;dbname=%s;charset=utf8mb4', $env('DB_HOST', '127.0.0.1'), $env('DB_PORT', '3306'), $env('DB_NAME', 'workflow'));
$user = $env('WF_DB_USER', $env('DB_USER', 'root'));
$pass = $env('WF_DB_PASS', $env('DB_PASS'));

try {
    $migrator = new SchemaMigrator(DatabaseConnection::fromDsn($dsn, $user, $pass), new TableNames($env('WF_TABLE_PREFIX', TableNames::DEFAULT_PREFIX)), new class () extends AbstractLogger {
        /** @param array<mixed> $context */
        public function log($level, string|Stringable $message, array $context = []): void
        {
            echo "Umgestellt: {$message} " . json_encode($context, JSON_UNESCAPED_UNICODE | JSON_PARTIAL_OUTPUT_ON_ERROR) . PHP_EOL;
        }
    });
    $applied = $migrator->migrate();
} catch (Throwable $e) {
    fwrite(STDERR, 'Migration fehlgeschlagen: ' . $e->getMessage() . PHP_EOL);
    exit(1);
}

if ($applied === []) {
    echo 'Datenbank ist bereits auf dem neuesten Stand.' . PHP_EOL;
} else {
    foreach ($applied as $name) {
        echo "Angewendet: {$name}" . PHP_EOL;
    }
}
