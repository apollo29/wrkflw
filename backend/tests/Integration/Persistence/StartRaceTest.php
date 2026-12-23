<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\TestWith;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Start und Änderung desselben Ablaufs im selben Moment, mit echten Prozessen (#113, #115). */
final class StartRaceTest extends IntegrationTestCase
{
    /** «Inaktiv» überschreibt eine Version ohne Durchlauf. Ein Start davor hält sie fest, einer danach scheitert. */
    public function testARunNeverStartsOnAnOverwrittenVersion(): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $ids = $this->workflows($repo);

        $this->race(['off', 'start', 'start', 'start'], $ids);

        $runs = Rows::all($this->connection()->table('wf_instance')->get(['definition_id', 'definition_ver', 'current_step']));
        foreach ($runs as $run) {
            self::assertSame('alt', Rows::str($run, 'current_step'));
            self::assertTrue($repo->findDefinition(Rows::str($run, 'definition_id'), Rows::int($run, 'definition_ver'))->hasStep('alt'), Rows::str($run, 'definition_id'));
        }
        foreach ($repo->listDefinitions() as $definition) {
            self::assertNull($definition->activeVersion);
        }
    }

    /**
     * Ausschalten und löschen gegen Starts: Entweder läuft etwas und der Ablauf bleibt, oder er ist weg und nichts läuft.
     * Wer gewinnt, ist hier Zufall; beide Reihenfolgen führen die Tests darunter gezielt herbei.
     */
    public function testEitherTheStartOrTheDeletionWins(): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $ids = $this->workflows($repo);

        $this->race(['delete', 'start', 'start', 'start'], $ids);

        $kept = array_map(static fn (DefinitionSummary $d): string => $d->id, $repo->listDefinitions());
        $running = $this->connection()->table('wf_instance')->distinct()->pluck('definition_id')->all();
        self::assertEqualsCanonicalizing($running, $kept);
    }

    /** Der Start ist zuerst: Die Änderung wartet auf ihn und sieht danach seinen Durchlauf. */
    #[TestWith(['delete', 'open_instances'])]
    #[TestWith(['off', 'version 2'])]
    public function testAChangeWaitsForAStartInProgress(string $change, string $expected): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $this->workflows($repo, 1);
        $engine = new WorkflowEngine($repo, new ActionRegistry(), new SymfonyExpressionEvaluator());

        $result = $this->meanwhile($change, static function () use ($engine): void {
            $engine->start('r1');
        });

        self::assertSame($expected, $result);
        $run = Rows::all($this->connection()->table('wf_instance')->get(['definition_ver', 'current_step']))[0] ?? [];
        self::assertSame([1, 'alt'], [Rows::int($run, 'definition_ver'), Rows::str($run, 'current_step')]);
        self::assertTrue($repo->findDefinition('r1', 1)->hasStep('alt'));
        self::assertCount(1, $repo->listDefinitions(), 'Der Ablauf bleibt.');
    }

    /** Die Änderung ist zuerst: Der Start wartet auf sie und scheitert, statt mit der alten Version zu laufen. */
    #[TestWith(['delete', 0])]
    #[TestWith(['off', 1])]
    public function testAStartWaitsForAChangeInProgress(string $change, int $kept): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $this->workflows($repo, 1);

        $result = $this->meanwhile('start', static function () use ($repo, $change): void {
            $off = DefinitionParser::fromArray(['id' => 'r1', 'startStep' => 'neu', 'steps' => ['neu' => ['type' => 'interactive']]]);
            $saved = $repo->save($off, DefinitionStatus::Inactive);
            if ($change === 'delete') {
                self::assertNull($repo->deleteDefinition('r1', DefinitionRevision::of($saved->version, $saved->status, DefinitionRevision::json($off))));
            }
        });

        self::assertSame('not_found', $result);
        self::assertSame(0, $this->connection()->table('wf_instance')->count());
        self::assertCount($kept, $repo->listDefinitions());
    }

    /**
     * Macht `$first`, hält die Transaktion offen und startet unterdessen einen zweiten Prozess. Er muss warten,
     * bis sie zu Ende ist.
     *
     * @param \Closure(): void $first
     *
     * @return string was beim zweiten herauskam
     */
    private function meanwhile(string $command, \Closure $first): string
    {
        [$process, , $stdout, $stderr] = $this->connection()->transaction(function () use ($command, $first): array {
            $first();
            $worker = $this->worker($command, ['r1']);
            $this->ready($worker);
            fwrite($worker[1], "0\n");
            usleep(400_000); // ohne Sperre ist er längst fertig
            self::assertTrue(proc_get_status($worker[0])['running'], "«{$command}» hat nicht gewartet.");

            return $worker;
        });
        $output = (string) stream_get_contents($stdout);
        $errors = (string) stream_get_contents($stderr);
        self::assertSame(0, proc_close($process), $output . $errors);

        return trim($output);
    }

    /** @return list<string> */
    private function workflows(DatabaseWorkflowRepository $repo, int $count = 60): array
    {
        $ids = array_map(static fn (int $i): string => "r{$i}", range(1, $count));
        foreach ($ids as $id) {
            $repo->save(DefinitionParser::fromArray(['id' => $id, 'startStep' => 'alt', 'steps' => ['alt' => ['type' => 'interactive']]]), DefinitionStatus::Active);
        }

        return $ids;
    }

    /**
     * @param list<string> $commands
     * @param list<string> $ids
     */
    private function race(array $commands, array $ids): void
    {
        $workers = array_map(fn (string $command): array => $this->worker($command, $ids), $commands);
        // Jede Runde beginnt für alle zugleich, sonst hinkt ein langsamer Prozess hinterher und tritt nie an.
        foreach ($ids as $ignored) {
            foreach ($workers as $worker) {
                $this->ready($worker);
            }
            $at = (microtime(true) + 0.002) . "\n";
            foreach ($workers as [, $stdin]) {
                fwrite($stdin, $at);
            }
        }
        foreach ($workers as [$process, , $stdout, $stderr]) {
            $output = stream_get_contents($stdout) . stream_get_contents($stderr);
            self::assertSame(0, proc_close($process), $output);
        }
    }

    /**
     * Liest, bis der Prozess auf die nächste Runde wartet.
     *
     * @param array{resource, resource, resource, resource} $worker
     */
    private function ready(array $worker): void
    {
        do {
            $line = fgets($worker[2]);
            self::assertIsString($line, 'Der Prozess ist vorzeitig zu Ende: ' . ($line === false ? stream_get_contents($worker[3]) : ''));
        } while ($line !== "bereit\n");
    }

    /**
     * @param list<string> $ids
     *
     * @return array{resource, resource, resource, resource} Prozess, Eingabe, Ausgabe, Fehler
     */
    private function worker(string $command, array $ids): array
    {
        $process = proc_open(
            [PHP_BINARY, dirname(__DIR__, 2) . '/Support/start-worker.php', $command, implode(',', $ids)],
            [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
            $pipes,
        );
        self::assertIsResource($process);

        return [$process, $pipes[0], $pipes[1], $pipes[2]];
    }
}
