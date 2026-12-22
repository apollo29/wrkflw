<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/**
 * Host-App und Hintergrundlauf starten denselben angelegten Durchlauf zugleich, in echten
 * Prozessen (#46): wenn die Lease beim Commit schon abgelaufen ist. Die Aktion läuft einmal.
 */
final class PrepareStartConcurrencyTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const int INSTANCES = 30;

    /**
     * @return iterable<string, array{list<string>}>
     */
    public static function races(): iterable
    {
        yield 'Host und Hintergrundlauf' => [['continue', 'advance']];
        yield 'je zweimal' => [['continue', 'advance', 'continue', 'advance']];
        yield 'ohne Freigaben' => [['continue-ohne-freigaben', 'advance-ohne-freigaben']];
    }

    /**
     * @param list<string> $processes
     */
    #[DataProvider('races')]
    public function testTheActionRunsOnce(array $processes): void
    {
        $h = new DatabaseApprovalEngine($this->connection());
        $h->workflows->save(DefinitionParser::fromArray([
            'id' => 'mail',
            'startStep' => 'senden',
            'steps' => [
                'senden' => ['type' => 'automatic', 'action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => ['type' => 'automatic'],
            ],
        ]), DefinitionStatus::Active);
        $ids = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $ids[] = $h->engine->prepareStart('mail')->id;
        }

        $results = $this->workers(array_map(static fn (string $p): array => [$p, '-', $ids], $processes));

        foreach ($results as $result) {
            self::assertSame(array_fill(0, self::INSTANCES, 'ok'), $result);
        }
        foreach ($ids as $id) {
            self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($id)?->status);
            self::assertSame(
                1,
                $this->connection()->table('wf_history')->where('instance_id', $id)->where('kind', 'action')->count(),
            );
        }
    }
}
