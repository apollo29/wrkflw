<?php

declare(strict_types=1);

/*
 * Hilfsprozess für ApprovalConcurrencyTest, CancelConcurrencyTest und PrepareStartConcurrencyTest: eine Person entscheidet dieselben Freigaben wie
 * ein anderer Prozess, je Freigabe zu einem gemeinsamen Zeitpunkt, und gibt je Freigabe das
 * Ergebnis (`ok` oder den Namen der Ausnahme) als JSON aus.
 *
 * Aufruf: php approval-worker.php <approve|reject|complete|cancel|event|submit|forget|erase|move|back|continue|advance|resume|wake>[-im-host][-ohne-freigaben] <Person> <Startzeitpunkt (microtime)> <id,id,…>
 * Ausser bei `approve`, `reject` und `complete` (Aufgabe) sind es IDs von Durchläufen. `submit` reicht als diese Person ein, `forget` entfernt sie. `erase` leert das Subjekt des Durchlaufs, `move` hängt es um und setzt dabei die Person vor seine ID. `wake` holt eine verlorene Rückgabe nach. Statt der Person steht bei `event` das
 * Ereignis und bei `back` der Schlüssel; `back` nennt Durchlauf und Schritt, an dem es weitergeht.
 * Mit `-im-host` ruft der Prozess die Engine in einer eigenen Transaktion auf, wie es ein Host tun darf.
 * Verbindung aus WF_DB_DSN / WF_DB_USER / WF_DB_PASS; mit WF_TEST_SEALED=1 verschlüsselt die Ablage (ADR 22), mit WF_TEST_SLOW dauert jede Mail so viele Millisekunden.
 */

use WorkflowEngine\Instance\SubjectMover;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseConnection;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Privacy\SubjectEraser;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\SodiumContentCipher;

require dirname(__DIR__, 2) . '/vendor/autoload.php';

$args = $_SERVER['argv'] ?? [];
$arg = static fn (int $i): string => is_array($args) && is_string($args[$i] ?? null) ? $args[$i] : '';
[$decision, $person, $start, $ids] = [$arg(1), $arg(2), (float) $arg(3), explode(',', $arg(4))];
$withApprovals = !str_ends_with($decision, '-ohne-freigaben');
$inHost = str_contains($decision, '-im-host');
$decision = str_replace(['-im-host', '-ohne-freigaben'], '', $decision);
$env = static fn (string $name, string $default): string => is_string($v = getenv($name)) && $v !== '' ? $v : $default;

$db = DatabaseConnection::fromDsn($env('WF_DB_DSN', ''), $env('WF_DB_USER', 'root'), $env('WF_DB_PASS', ''));
$db->getPdo();
$slow = (int) $env('WF_TEST_SLOW', '0') * 1000;
$harness = new DatabaseApprovalEngine($db, $withApprovals, static fn () => usleep($slow), cipher: $env('WF_TEST_SEALED', '') === '1' ? new SodiumContentCipher() : null);
$engine = $harness->engine;
// Wie der Hintergrundlauf: Er hat die Durchläufe schon vor dem Weiterschalten gelesen.
$claimed = $decision === 'advance' ? array_map($harness->workflows->findInstance(...), $ids) : [];

$advance = static function (WorkflowInstance $instance) use ($engine): WorkflowInstance {
    $engine->advance($instance);

    return $instance;
};

$forget = static function (string $id) use ($harness, $person): WorkflowInstance {
    (new ActorEraser($harness->workflows, $harness->approvals, $harness->audit, $harness->tasks))->forget($person);

    return $harness->workflows->findInstance($id) ?? throw new LogicException('Durchlauf fehlt.');
};

$erase = static function (string $id) use ($harness): WorkflowInstance {
    $instance = $harness->workflows->findInstance($id) ?? throw new LogicException('Durchlauf fehlt.');
    (new SubjectEraser($harness->workflows, $harness->approvals, $harness->audit, $harness->tasks))->erase($instance->subjectType, (string) $instance->subjectId, 'gelöscht');

    return $instance;
};

$move = static function (string $id) use ($harness, $person): WorkflowInstance {
    $instance = $harness->workflows->findInstance($id) ?? throw new LogicException('Durchlauf fehlt.');
    (new SubjectMover($harness->workflows))->move($instance->subjectType, (string) $instance->subjectId, $instance->subjectType, $person . $instance->subjectId);

    return $instance;
};

$wake = static function (string $id) use ($harness, $engine): WorkflowInstance {
    if (!$engine->wakeParent($id)) {
        throw new LogicException('Nicht geweckt.');
    }

    return $harness->workflows->findInstance($id) ?? throw new LogicException('Durchlauf fehlt.');
};

$out = [];
foreach ($ids as $index => $id) {
    while (microtime(true) < $start + $index * 0.02) {
        usleep(100);
    }
    try {
        $call = static fn (): WorkflowInstance => match ($decision) {
            'approve' => $engine->approve((int) $id, new Actor($person, $person)),
            'reject' => $engine->reject((int) $id, new Actor($person, $person)),
            'complete' => $engine->completeTask((int) $id, new Actor($person, $person), 'von ' . $person),
            'back' => $engine->goBack($id, $person),
            'event' => $engine->handleEvent($id, $person),
            'submit' => $engine->handleEvent($id, 'weiter', [], null, new Actor($person, $person)),
            'forget' => $forget($id),
            'erase' => $erase($id),
            'resume' => $engine->resume($id, new Actor($person, $person)),
            'wake' => $wake($id),
            'move' => $move($id),
            'cancel' => $engine->cancel($id),
            'continue' => $engine->continueStart($id),
            'advance' => $advance($claimed[$index] ?? throw new LogicException('Durchlauf fehlt.')),
            default => throw new LogicException("Unbekannter Befehl '{$decision}'."),
        };
        // SQLite weist eine Transaktion ab, die nach dem Lesen schreibt, während eine andere schreibt; dort wiederholt der Host.
        $instance = $inHost ? $db->transaction($call, $db->getDriverName() === 'sqlite' ? 1000 : 1) : $call();
        $out[] = $decision === 'back' ? "{$instance->id} {$instance->currentStep}" : 'ok';
    } catch (\Throwable $e) {
        $out[] = (new \ReflectionClass($e))->getShortName();
    }
}

echo json_encode($out, JSON_THROW_ON_ERROR);
