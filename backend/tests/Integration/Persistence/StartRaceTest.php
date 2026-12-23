<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionSummary;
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

    /** Ausschalten und löschen gegen Starts: Entweder läuft etwas und der Ablauf bleibt, oder er ist weg und nichts läuft. */
    public function testEitherTheStartOrTheDeletionWins(): void
    {
        $repo = new DatabaseWorkflowRepository($this->connection());
        $ids = $this->workflows($repo);

        $this->race(['delete', 'start', 'start', 'start'], $ids);

        $kept = array_map(static fn (DefinitionSummary $d): string => $d->id, $repo->listDefinitions());
        $running = $this->connection()->table('wf_instance')->distinct()->pluck('definition_id')->all();
        self::assertEqualsCanonicalizing($running, $kept);
        self::assertLessThan(count($ids), count($kept), 'mindestens einmal war das Löschen schneller');
    }

    /** @return list<string> */
    private function workflows(DatabaseWorkflowRepository $repo): array
    {
        $ids = array_map(static fn (int $i): string => "r{$i}", range(1, 60));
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
        $workers = [];
        foreach ($commands as $command) {
            $process = proc_open(
                [PHP_BINARY, dirname(__DIR__, 2) . '/Support/start-worker.php', $command, implode(',', $ids)],
                [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
                $pipes,
            );
            self::assertIsResource($process);
            $workers[] = [$process, $pipes[0], $pipes[1], $pipes[2]];
        }
        // Jede Runde beginnt für alle zugleich, sonst hinkt ein langsamer Prozess hinterher und tritt nie an.
        foreach ($ids as $id) {
            foreach ($workers as [, , $stdout, $stderr]) {
                self::assertSame("bereit\n", $line = fgets($stdout), $id . ': ' . ($line === false ? stream_get_contents($stderr) : $line));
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
}
