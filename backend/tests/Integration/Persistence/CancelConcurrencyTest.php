<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\RunsWorkers;

/**
 * Abbruch über mehrere Ebenen aus mehreren Prozessen zugleich (#62): Wer Erfolg meldet, behält
 * recht, und ein abgebrochener Ablauf läuft nie weiter.
 */
final class CancelConcurrencyTest extends IntegrationTestCase
{
    use RunsWorkers;

    private const int INSTANCES = 20;

    private DatabaseApprovalEngine $h;

    protected function setUp(): void
    {
        parent::setUp();
        $this->h = new DatabaseApprovalEngine($this->connection());

        $form = static fn (string $to): array => ['type' => 'interactive', 'transitions' => [['to' => $to, 'event' => 'weiter']]];
        $parent = static fn (string $child): array => [
            'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => $child, 'waitForCompletion' => true], 'transitions' => [['to' => 'mail']]],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'danach']]],
            'danach' => $form('ende'),
            'ende' => [],
        ];
        $this->define('unten', 'eingabe', [
            'eingabe' => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => 'ende', 'event' => 'weiter'], ['to' => 'sackgasse', 'event' => 'scheitern']]],
            'sackgasse' => ['action' => 'send_email', 'transitions' => [['to' => 'ende', 'event' => 'nie']]],
            'ende' => [],
        ]);
        $this->define('mitte', 'start', ['start' => $form('kind')] + $parent('unten'));
        $this->define('oben', 'start', ['start' => $form('kind')] + $parent('mitte'));
    }

    /**
     * Je Prozess: Befehl, Ereignis oder Schlüssel, Ebene (0 = oben, 2 = unten).
     *
     * @return iterable<string, array{list<array{string, string, int}>}>
     */
    public static function races(): iterable
    {
        foreach (['' => 'mit Freigaben', '-ohne-freigaben' => 'ohne Freigaben'] as $suffix => $label) {
            $cancel = static fn (int $level): array => ["cancel{$suffix}", '-', $level];
            yield "Eltern und Kind, {$label}" => [[$cancel(1), $cancel(2)]];
            yield "drei Ebenen, {$label}" => [[$cancel(0), $cancel(1), $cancel(2)]];
            yield "oben und unten, {$label}" => [[$cancel(0), $cancel(2)]];
            yield "Kind wird fertig, {$label}" => [[$cancel(0), $cancel(1), ["event{$suffix}", 'weiter', 2]]];
            yield "Kind scheitert, {$label}" => [[$cancel(1), ["event{$suffix}", 'scheitern', 2]]];
            yield "Kind geht zurück, {$label}" => [[$cancel(0), $cancel(1), ["back{$suffix}", 'k1', 2]]];

            $inHost = static fn (int $level): array => ["cancel-im-host{$suffix}", '-', $level];
            yield "drei Ebenen im Host, {$label}" => [[$inHost(0), $inHost(1), $inHost(2)]];
            yield "Mitte im Host, {$label}" => [[$cancel(0), $inHost(1)]];
            yield "unten im Host, {$label}" => [[$cancel(1), $inHost(2)]];
            yield "Kind wird im Host fertig, {$label}" => [[$cancel(0), ["event-im-host{$suffix}", 'weiter', 2]]];
        }
    }

    /**
     * @param list<array{string, string, int}> $processes
     */
    #[DataProvider('races')]
    public function testASuccessfulCancelHolds(array $processes): void
    {
        $lines = [];
        for ($i = 0; $i < self::INSTANCES; ++$i) {
            $lines[] = $this->startLine();
        }

        $results = $this->workers(array_map(
            static fn (array $p): array => [$p[0], $p[1], array_column($lines, $p[2])],
            $processes,
        ));

        foreach ($lines as $i => $line) {
            $status = array_map(fn (string $id): InstanceStatus => $this->reload($id)->status, $line);
            $label = "Lauf {$i}: " . implode(' / ', array_column($results, $i)) . ' → ' . implode(', ', array_column($status, 'value'));
            foreach ($processes as $n => [$command, , $level]) {
                $result = $results[$n][$i];
                if (str_contains($command, '-im-host') && in_array($result, ['DeadlockException', 'QueryException'], true)) {
                    continue; // Der Host sieht den Deadlock und wiederholt selbst; gespeichert ist nichts.
                }
                if (!str_starts_with($command, 'cancel')) {
                    self::assertMatchesRegularExpression('/^(ok|InvalidStateException|\S+ start)$/', $result, $label);
                    continue;
                }
                self::assertContains($result, ['ok', 'InvalidStateException'], $label);
                if ($result === 'ok') {
                    self::assertSame(InstanceStatus::Cancelled, $status[$level], $label);
                }
            }
            foreach ($status as $level => $state) {
                if ($state !== InstanceStatus::Cancelled) {
                    continue;
                }
                $kinds = array_map(static fn ($e): HistoryKind => $e->kind, $this->h->workflows->findHistory($line[$level]));
                self::assertCount(1, array_keys($kinds, HistoryKind::Cancelled, true), $label);
                foreach (array_slice($status, $level + 1) as $below) {
                    self::assertTrue($below->isFinished(), "{$label}: darunter läuft nichts weiter");
                }
                self::assertNotContains(HistoryKind::Transition, array_slice($kinds, (int) array_search(HistoryKind::Cancelled, $kinds, true)), $label);
            }
        }
    }

    /**
     * Der Host darf die Engine in seiner Transaktion aufrufen. Dort legt auf MySQL und MariaDB das
     * erste Lesen den Stand fest; unter der Sperre muss trotzdem der neueste gelten.
     */
    #[DataProvider('hostCalls')]
    public function testACancelHoldsAgainstACallInATransactionOfTheHost(string $command, string $argument, int $level): void
    {
        if ($this->connection()->getDriverName() === 'sqlite') {
            self::markTestSkipped('SQLite lässt nur eine schreibende Transaktion zu; dort gibt es diesen Ablauf nicht.');
        }
        $line = $this->startLine();
        $db = $this->connection();
        $db->beginTransaction();
        $this->h->engine->cancel($line[0]);

        // Der andere Prozess liest den alten Stand, wartet auf die Sperre und bekommt sie nach dem Commit.
        $results = $this->workers([[$command, $argument, [$line[$level]]]], static fn () => $db->commit());

        self::assertSame([['InvalidStateException']], $results);
        foreach ($line as $id) {
            self::assertSame(InstanceStatus::Cancelled, $this->reload($id)->status);
        }
    }

    /**
     * @return iterable<string, array{string, string, int}>
     */
    public static function hostCalls(): iterable
    {
        foreach (['' => 'mit Freigaben', '-ohne-freigaben' => 'ohne Freigaben'] as $suffix => $label) {
            yield "Abbruch der Mitte, {$label}" => ["cancel-im-host{$suffix}", '-', 1];
            yield "Abbruch unten, {$label}" => ["cancel-im-host{$suffix}", '-', 2];
            yield "Ereignis unten, {$label}" => ["event-im-host{$suffix}", 'weiter', 2];
        }
    }

    /**
     * @return array{string, string, string} oben, Mitte, unten
     */
    private function startLine(): array
    {
        $top = $this->h->engine->start('oben')->id;
        $middle = (string) $this->h->engine->handleEvent($top, 'weiter')->awaitedChildId();

        return [$top, $middle, (string) $this->h->engine->handleEvent($middle, 'weiter')->awaitedChildId()];
    }

    private function reload(string $id): WorkflowInstance
    {
        return $this->h->workflows->findInstance($id) ?? throw new \LogicException("Durchlauf {$id} fehlt.");
    }

    /**
     * @param array<string, mixed> $steps
     */
    private function define(string $id, string $start, array $steps): void
    {
        $this->h->workflows->save(DefinitionParser::fromArray(['id' => $id, 'name' => $id, 'startStep' => $start, 'steps' => $steps]), DefinitionStatus::Active);
    }
}
