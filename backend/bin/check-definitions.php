<?php

declare(strict_types=1);

/*
 * Prüft, ob die Ausdrücke gespeicherter Abläufe zulässig sind: aktive Versionen und solche mit
 * laufenden oder fehlgeschlagenen, fortsetzbaren Durchläufen. Ändert nichts und zeigt keine Daten aus Durchläufen.
 *
 *   php bin/check-definitions.php
 *
 * Exit-Code: 0 alles zulässig, 1 Treffer, 2 nicht geprüft (etwa keine Datenbank).
 *
 * Datenbank wie bin/migrate.php (WF_DB_DSN oder DB_*, WF_TABLE_PREFIX). Gibt die Host-App eigene Funktionen
 * frei oder setzt sie andere Grenzen, zeigt WF_EXPRESSIONS auf eine PHP-Datei, die ihren
 * WorkflowEngine\Engine\SymfonyExpressionEvaluator zurückgibt.
 */

use WorkflowEngine\Contracts\ExpressionCheckerInterface;
use WorkflowEngine\Definition\ExpressionAudit;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Schema\TableNames;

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

try {
    $file = $env('WF_EXPRESSIONS');
    $checker = $file === '' ? new SymfonyExpressionEvaluator() : (is_file($file) ? require $file : null);
    if (!$checker instanceof ExpressionCheckerInterface) {
        throw new RuntimeException('WF_EXPRESSIONS muss auf eine PHP-Datei zeigen, die einen ExpressionCheckerInterface zurückgibt.');
    }
    $db = DatabaseConnection::fromDsn($dsn, $env('WF_DB_USER', $env('DB_USER', 'root')), $env('WF_DB_PASS', $env('DB_PASS')));
    $findings = (new ExpressionAudit(new DatabaseWorkflowRepository($db, names: new TableNames($env('WF_TABLE_PREFIX', TableNames::DEFAULT_PREFIX))), $checker))->run();
} catch (Throwable $e) {
    fwrite(STDERR, 'Prüfung fehlgeschlagen: ' . DatabaseFailure::messageOf($e) . PHP_EOL);
    exit(2);
}

foreach ($findings as $finding) {
    echo $finding->toLine() . PHP_EOL;
}
echo $findings === [] ? 'Alle Ausdrücke sind zulässig.' . PHP_EOL : count($findings) . ' Ausdruck/Ausdrücke anpassen.' . PHP_EOL;
exit($findings === [] ? 0 : 1);
