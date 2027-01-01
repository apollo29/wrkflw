<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\ExpressionAudit;
use WorkflowEngine\Definition\ExpressionFinding;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Prüfung gespeicherter Ausdrücke, als Klasse und über `bin/check-definitions.php`. */
final class ExpressionAuditTest extends IntegrationTestCase
{
    private DatabaseWorkflowRepository $repo;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repo = new DatabaseWorkflowRepository($this->connection(), new FrozenClock());
    }

    public function testListsActiveVersionsAndThoseWithRunningInstances(): void
    {
        $this->save('gut', "context['a'] in 1..5");
        $this->save('aktiv', 'context.a == 1');
        $this->save('laufend', '1 in 1..5000');
        $this->start('laufend', 1, InstanceStatus::WaitingEvent);
        $this->save('laufend', 'true');
        $this->save('alt', 'context.a == 1');
        $this->start('alt', 1, InstanceStatus::Completed);
        $this->save('alt', 'true');
        $this->save('entwurf', 'context.a == 1', DefinitionStatus::Draft);
        $this->save('feld', 'true', DefinitionStatus::Active, 'context.a == 1');
        $before = $this->connection()->table('wf_definition')->orderBy('id')->orderBy('version')->get()->toArray();

        $findings = (new ExpressionAudit($this->repo, new SymfonyExpressionEvaluator()))->run();

        $short = array_map(static fn (ExpressionFinding $f): array => [$f->definitionId, $f->version, $f->active, $f->running], $findings);
        sort($short);
        self::assertSame([['aktiv', 1, true, 0], ['feld', 1, true, 0], ['laufend', 1, false, 1]], $short);
        self::assertEquals($before, $this->connection()->table('wf_definition')->orderBy('id')->orderBy('version')->get()->toArray());

        [$exit, $output] = $this->command();
        self::assertSame(1, $exit, $output);
        self::assertStringContainsString("laufend, Version 1 (1 laufend): Schritt 'a', Übergang nach 'b': Ungültiger Ausdruck: mehr als 1000 Werte", $output);
        self::assertStringContainsString('aktiv, Version 1 (aktiv, 0 laufend)', $output);
        self::assertStringContainsString("Bedingung für das Feld 'titel'", $output);
        self::assertStringNotContainsString('vertraulich', $output);
    }

    /** Fortsetzbare Durchläufe stehen für sich da; abgebrochene und gelöschte zählen nicht. */
    public function testListsVersionsWithInstancesThatCanBeResumed(): void
    {
        foreach (['fehler', 'weg', 'abbruch'] as $id) {
            $this->save($id, 'context.a == 1');
        }
        $this->start('fehler', 1, InstanceStatus::Failed);
        $this->start('weg', 1, InstanceStatus::Failed, [ContextKeys::ERASED => ['children' => []]]);
        $this->start('abbruch', 1, InstanceStatus::Cancelled);
        foreach (['fehler', 'weg', 'abbruch'] as $id) {
            $this->save($id, 'true');
        }

        $findings = (new ExpressionAudit($this->repo, new SymfonyExpressionEvaluator()))->run();

        self::assertSame([['fehler', 1, false, 0, 1]], array_map(static fn (ExpressionFinding $f): array => [$f->definitionId, $f->version, $f->active, $f->running, $f->resumable], $findings));
        [$exit, $output] = $this->command();
        self::assertSame(1, $exit, $output);
        self::assertStringContainsString('fehler, Version 1 (0 laufend, 1 fehlgeschlagen und fortsetzbar): ', $output);
    }

    public function testTheCommandSaysWhenAllIsWellAndWhenItCouldNotCheck(): void
    {
        $this->save('gut', "context['a'] == 1");

        self::assertSame([0, 'Alle Ausdrücke sind zulässig.'], $this->command());
        self::assertSame(2, $this->command(['WF_TABLE_PREFIX' => 'fehlt_'])[0]);
        self::assertSame(2, $this->command(['WF_EXPRESSIONS' => '/gibt/es/nicht.php'])[0]);
    }

    public function testTheCommandTakesTheEvaluatorOfTheHostApp(): void
    {
        $this->save('weit', '1 in 1..5000');
        $file = (string) tempnam(sys_get_temp_dir(), 'wf');
        file_put_contents($file, '<?php return new WorkflowEngine\Engine\SymfonyExpressionEvaluator(limits: new WorkflowEngine\Engine\ExpressionLimits(maxValues: 5000));');
        try {
            self::assertSame(0, $this->command(['WF_EXPRESSIONS' => $file])[0]);
        } finally {
            unlink($file);
        }
    }

    /**
     * @param array<string, string> $env
     *
     * @return array{int, string}
     */
    private function command(array $env = []): array
    {
        $process = proc_open([PHP_BINARY, dirname(__DIR__, 3) . '/bin/check-definitions.php'], [1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, null, $env + getenv());
        self::assertIsResource($process);
        $output = stream_get_contents($pipes[1]) . stream_get_contents($pipes[2]);

        return [proc_close($process), trim($output)];
    }

    private function save(string $id, string $when, DefinitionStatus $status = DefinitionStatus::Active, string $field = 'true'): void
    {
        $this->repo->save(DefinitionParser::fromArray(['id' => $id, 'startStep' => 'a', 'steps' => [
            'a' => [
                'action' => 'write_data',
                'config' => ['entity' => 'antrag', 'id' => '1', 'values' => ['titel' => ['wert' => 'x', 'wenn' => $field]]],
                'transitions' => [['to' => 'b', 'when' => $when]],
            ],
            'b' => [],
        ]]), $status);
    }

    /** @param array<string, mixed> $context */
    private function start(string $id, int $version, InstanceStatus $status, array $context = ['a' => 'vertraulich']): void
    {
        $this->repo->saveInstance(new WorkflowInstance(sprintf('00000000-0000-4000-8000-%012d', crc32($id)), $id, $version, 'a', $status, $context));
    }
}
