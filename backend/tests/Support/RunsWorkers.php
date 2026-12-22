<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

/**
 * Startet mehrere `approval-worker.php` gleichzeitig, für Tests mit echten Prozessen.
 *
 * @phpstan-require-extends IntegrationTestCase
 */
trait RunsWorkers
{
    /**
     * @param list<array{string, string, list<string>}> $calls Befehl, Person, IDs je Prozess
     *
     * @return list<list<string>>
     */
    private function workers(array $calls): array
    {
        $start = (string) (microtime(true) + 0.5);
        $workers = [];
        foreach ($calls as [$decision, $person, $ids]) {
            $process = proc_open(
                [PHP_BINARY, __DIR__ . '/approval-worker.php', $decision, $person, $start, implode(',', $ids)],
                [1 => ['pipe', 'w'], 2 => ['pipe', 'w']],
                $pipes,
            );
            self::assertIsResource($process);
            $workers[] = [$process, $pipes[1], $pipes[2]];
        }

        $results = [];
        foreach ($workers as [$process, $stdout, $stderr]) {
            $output = (string) stream_get_contents($stdout);
            $errors = (string) stream_get_contents($stderr);
            self::assertSame(0, proc_close($process), $output . $errors);
            $decoded = json_decode($output, true, flags: JSON_THROW_ON_ERROR);
            self::assertIsArray($decoded);
            $results[] = array_values(array_filter($decoded, is_string(...)));
        }

        return $results;
    }
}
