<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Contracts\PermanentFailureInterface;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryEntry;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceFilter;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\InstanceSummary;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Persistence\ClaimStrategy;
use WorkflowEngine\Persistence\DatabasePublicationRepository;
use WorkflowEngine\Persistence\DatabaseWorkflowRepository;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Privacy\ActorEraser;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\DatabaseApprovalEngine;
use WorkflowEngine\Tests\Support\FlakyContentCipher;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;
use WorkflowEngine\Tests\Support\SodiumContentCipher;
use WorkflowEngine\Tests\Support\TaskDefinitions;
use WorkflowEngine\Trigger\TriggerStart;

/** Verschlüsselte Inhalte (ADR 22). Jeder heikle Wert der Tests enthält «GEHEIM». */
final class ContentCipherTest extends IntegrationTestCase
{
    private const array TABLES = ['wf_approval', 'wf_audit', 'wf_history', 'wf_instance', 'wf_publication', 'wf_task'];

    /**
     * Geht jeden Weg, der schreibt, und sucht nach jedem Schritt in ALLEN Tabellen, auch in
     * solchen, die später dazukommen. Schlägt der Test an, fehlt dort {@see \WorkflowEngine\Persistence\SealedContent}.
     */
    public function testNoTableHoldsAReadableValue(): void
    {
        $visited = $this->walkEveryPath(new SodiumContentCipher(), function (string $path): void {
            self::assertSame([], $this->tablesWith('GEHEIM'), "Nach «{$path}» steht ein Wert lesbar in der Datenbank.");
        });

        self::assertCount(16, $visited);
    }

    /** Gegenprobe: Ohne Port legt derselbe Weg an jedem dieser Orte etwas ab. */
    public function testWithoutThePortTheSamePathsLeaveValuesEverywhere(): void
    {
        $this->walkEveryPath(null, static fn () => null);

        self::assertSame(self::TABLES, $this->tablesWith('GEHEIM'));
        foreach (['GEHEIM-start', 'GEHEIM-eingabe', 'GEHEIM-ahv', 'GEHEIM-schluessel'] as $value) {
            self::assertContains('wf_instance', $this->tablesWith($value), $value);
        }
        self::assertSame(['wf_approval', 'wf_audit'], $this->tablesWith('GEHEIM-ja'));
        self::assertSame(['wf_approval', 'wf_audit'], $this->tablesWith('GEHEIM-nein'));
        self::assertSame(['wf_history', 'wf_instance'], $this->tablesWith('fehlgeschlagen: Ungültig: GEHEIM-eingabe'));
        self::assertSame(['wf_publication'], $this->tablesWith('GEHEIM-fest'));
        self::assertSame(['wf_task'], $this->tablesWith('GEHEIM-aufgabe'), 'nicht im Verlauf und nicht im Protokoll');
        foreach (Rows::all($this->connection()->table('wf_history')->get(['detail'])) as $row) {
            self::assertStringNotContainsString('sealed', Rows::text($row, 'detail'));
        }
    }

    public function testValuesAreReadBackUnchanged(): void
    {
        $h = $this->engine(new SodiumContentCipher());
        $context = ['text' => "Zoë \"名\"\n\\ wf-sealed:1:x", 'zahl' => 5, 'komma' => 1.5, 'leer' => [], 'null' => null, 'liste' => [['a' => 1]], '__startedBy' => 'sam', '__submittedBy' => ['kim']];
        $h->workflows->saveInstance($this->instance($context, 'Fehler: GEHEIM'));

        $loaded = $h->workflows->findInstance(self::ID) ?? self::fail('Durchlauf fehlt.');
        self::assertEqualsCanonicalizing($context, $loaded->context);
        self::assertSame($context['liste'], $loaded->context['liste']);
        self::assertSame('Fehler: GEHEIM', $loaded->lastError);
        self::assertSame('Fehler: GEHEIM', $h->workflows->listInstances(new InstanceFilter())[0]->lastError);

        // Die Engine sucht danach; das muss ohne Entschlüsseln gehen.
        self::assertSame(1, $this->connection()->table('wf_instance')->where('context->__startedBy', 'sam')->count());
        self::assertSame(1, $this->connection()->table('wf_instance')->whereJsonContains('context->__submittedBy', 'kim')->count());
    }

    public function testOldRowsStayReadableAndAreSealedWithTheNextSave(): void
    {
        $old = $this->engine(null);
        $old->workflows->save(DefinitionParser::fromArray(self::form()), DefinitionStatus::Active);
        $id = $old->engine->start('formular', ['vorgabe' => 'GEHEIM-start'], startedBy: new Actor('sam', 'Sam'))->id;
        $instance = $old->workflows->findInstance($id) ?? self::fail('Durchlauf fehlt.');
        $instance->lastError = 'GEHEIM-fehler';
        $old->workflows->saveInstance($instance);
        $old->workflows->logHistory($id, HistoryKind::Error, 'eins', ['message' => 'GEHEIM-verlauf']);

        $h = $this->engine(new SodiumContentCipher());
        $loaded = $h->workflows->findInstance($id) ?? self::fail('Durchlauf fehlt.');
        self::assertSame(['vorgabe' => 'GEHEIM-start'], $loaded->publicContext());
        self::assertSame('GEHEIM-fehler', $loaded->lastError);
        self::assertSame(['message' => 'GEHEIM-verlauf'], $h->workflows->findHistory($id)[2]->detail);

        $h->engine->handleEvent($id, 'weiter', ['name' => 'GEHEIM-eingabe']);

        self::assertSame(['wf_history'], $this->tablesWith('GEHEIM'), 'Alte Einträge im Verlauf bleiben, wie sie sind.');
        self::assertSame(['vorgabe' => 'GEHEIM-start', 'name' => 'GEHEIM-eingabe'], $h->workflows->findInstance($id)->publicContext());
    }

    /** Auch `forget` verschlüsselt einen alten Durchlauf samt Fehlertext. */
    public function testForgetSealsAnOldRow(): void
    {
        $this->engine(null)->workflows->saveInstance($this->instance(['a' => 'GEHEIM-a', '__startedBy' => 'sam'], 'GEHEIM-fehler'));
        $h = $this->engine(new SodiumContentCipher());

        self::assertSame(1, (new ActorEraser($h->workflows, $h->approvals, $h->audit))->forget('sam')->started);

        self::assertSame([], $this->tablesWith('GEHEIM'));
        self::assertSame([], $this->tablesWith('"sam"'));
        $loaded = $h->workflows->findInstance(self::ID) ?? self::fail('Durchlauf fehlt.');
        self::assertSame(['a' => 'GEHEIM-a'], $loaded->context);
        self::assertSame('GEHEIM-fehler', $loaded->lastError);
    }

    /**
     * @return iterable<string, array{?ContentCipherInterface}>
     */
    public static function wrongKeys(): iterable
    {
        yield 'anderer Schlüssel' => [new SodiumContentCipher('anderer')];
        yield 'Port wieder ausgeschaltet' => [null];
    }

    #[DataProvider('wrongKeys')]
    public function testAnUnreadableInstanceIsNeverOverwritten(?ContentCipherInterface $wrong): void
    {
        $right = $this->engine(new SodiumContentCipher());
        foreach ([self::form(), ApprovalDefinitions::spesen()] as $definition) {
            $right->workflows->save(DefinitionParser::fromArray($definition), DefinitionStatus::Active);
        }
        $form = $right->engine->start('formular', ['vorgabe' => 'GEHEIM-start'], startedBy: new Actor('sam', 'Sam'))->id;
        $right->engine->handleEvent($form, 'weiter', ['name' => 'GEHEIM-eingabe']);
        $spesen = $right->engine->start('spesen')->id;
        $right->engine->handleEvent($spesen, 'einreichen', ['betrag' => 5]);
        $approval = $right->approvals->approvalsOf($spesen)[0]->id;
        $before = $this->dump();

        $h = $this->engine($wrong);
        $calls = [
            'lesen' => fn () => $h->workflows->findInstance($form),
            'Ereignis' => fn () => $h->engine->handleEvent($form, 'weiter'),
            'Zurück' => fn () => $h->engine->goBack($form),
            'Abbruch' => fn () => $h->engine->cancel($form),
            'Freigabe' => fn () => $h->engine->approve($approval, new Actor('lea', 'Lea'), 'gut'),
        ];
        foreach ($calls as $name => $call) {
            try {
                $call();
                self::fail("«{$name}»: Ausnahme erwartet.");
            } catch (ContentCipherException $e) {
                self::assertStringNotContainsString('GEHEIM', (string) $e, $name);
                self::assertStringContainsString('schlüssel', $e->getMessage(), $name);
            }
            self::assertSame($before, $this->dump(), "«{$name}» hat etwas geändert.");
        }
    }

    /** Ein unlesbarer Durchlauf hält den Hintergrundlauf nicht auf und bleibt, wie er ist. */
    #[DataProvider('wrongKeys')]
    public function testTheBackgroundRunSkipsAnUnreadableInstance(?ContentCipherInterface $wrong): void
    {
        foreach ([ClaimStrategy::for($this->connection()), ClaimStrategy::CompareAndSet] as $strategy) {
            $this->connection()->table('wf_instance')->delete();
            $right = $this->engine(new SodiumContentCipher());
            $right->workflows->save(DefinitionParser::fromArray(self::timer()), DefinitionStatus::Active);
            $broken = $right->engine->start('timer', ['a' => 'GEHEIM'])->id;
            $h = $this->engine($wrong);
            $fine = $h->engine->start('timer', ['a' => 'b'])->id;
            $context = $this->connection()->table('wf_instance')->where('id', $broken)->value('context');
            $h->clock->advance('+2 days');
            $logger = new ArrayLogger();
            $repo = new DatabaseWorkflowRepository($this->connection(), $h->clock, $strategy, cipher: $wrong);

            $stats = (new WorkflowRunner($h->engine, $repo, new InMemoryTriggerLock(), $h->clock, $logger))->tick();

            self::assertSame([1, 1], [$stats->woken, $stats->errors]);
            self::assertStringNotContainsString('GEHEIM', serialize($logger->records));
            self::assertSame([$broken], $logger->records[0]['context']['instanceIds'] ?? null);
            self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($fine)?->status);
            $marked = Rows::json($this->row($broken), 'context');
            self::assertIsString($marked[ContextKeys::BLOCKED] ?? null);
            unset($marked[ContextKeys::BLOCKED]);
            self::assertEquals(json_decode((string) (is_string($context) ? $context : ''), true), $marked);
            $marked = $this->row($broken)['context'];

            // Auch viele Läufe mit dem falschen Schlüssel verbrauchen keinen Versuch.
            for ($i = 0; $i < 5; ++$i) {
                $h->clock->advance('+1 hour');
                self::assertSame(1, (new WorkflowRunner($h->engine, $repo, new InMemoryTriggerLock(), $h->clock))->tick()->errors);
            }
            self::assertSame($marked, $this->row($broken)['context'], 'Das Zeichen steht seit dem ersten Mal.');
            self::assertSame(0, Rows::int($this->row($broken), 'attempts'));
            self::assertNotSame('failed', Rows::text($this->row($broken), 'status'));

            // Mit dem richtigen Schlüssel holt ihn der Lauf nach Ablauf der Lease nach. Der Verlauf ist
            // lesbar: Der Lauf hat nichts mit dem falschen Schlüssel dazugeschrieben.
            $right->clock->advance('+3 days');
            self::assertSame([HistoryKind::Start, HistoryKind::WaitTimer], array_column($right->workflows->findHistory($broken), 'kind'));
            (new WorkflowRunner($right->engine, $right->workflows, new InMemoryTriggerLock(), $right->clock))->tick();
            self::assertSame(InstanceStatus::Completed, $right->workflows->findInstance($broken)?->status);
        }
    }

    /** Eine Aktion liest etwas, das sich nicht entschlüsseln lässt: warten statt Versuche verbrauchen. */
    public function testAnUnreadableContentInsideAnActionUsesNoAttempt(): void
    {
        $repaired = new \ArrayObject();
        $h = $this->engine(new SodiumContentCipher(), static function () use ($repaired): void {
            if (count($repaired) === 0) {
                throw ContentCipherException::unreadable('Durchlauf x');
            }
        });
        $h->workflows->save(DefinitionParser::fromArray(['id' => 'mail', 'startStep' => 'mail', 'steps' => [
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $runner = new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock);

        $thrown = null;
        try {
            $h->engine->start('mail', ['a' => 'b']);
        } catch (\Throwable $e) {
            $thrown = $e;
        }
        self::assertInstanceOf(ContentCipherException::class, $thrown);
        $id = $h->workflows->listInstances(new InstanceFilter())[0]->id;
        for ($i = 0; $i < 5; ++$i) {
            $h->clock->advance('+1 hour');
            self::assertSame(1, $runner->tick()->errors);
        }
        $waiting = $h->workflows->findInstance($id) ?? self::fail('Durchlauf fehlt.');
        self::assertSame([0, null, ['a' => 'b']], [$waiting->attempts, $waiting->lastError, $waiting->publicContext()]);
        self::assertNotSame(InstanceStatus::Failed, $waiting->status);

        $repaired->append(true);
        $h->clock->advance('+1 hour');
        $runner->tick();
        self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($id)->status);
    }

    /**
     * Ein Schlüsseldienst fällt beim Belegen kurz aus. Die Aktion darf danach nur mit dem echten
     * Kontext laufen, ein Unter-Ablauf nur einmal entstehen.
     */
    public function testAShortOutageWhileClaimingNeverRunsAnActionWithoutTheContext(): void
    {
        foreach ([ClaimStrategy::for($this->connection()), ClaimStrategy::CompareAndSet] as $strategy) {
            $this->connection()->table('wf_instance')->delete();
            $cipher = new FlakyContentCipher();
            $seen = new \ArrayObject();
            $h = $this->engine($cipher, static function (WorkflowInstance $instance) use ($seen): void {
                $seen->append($instance->publicContext()['name'] ?? null);
            });
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'kind', 'startStep' => 'mail', 'steps' => [
                'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ]]), DefinitionStatus::Active);
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'ausfall', 'startStep' => 'warten', 'steps' => [
                'warten' => ['type' => 'timer', 'delaySeconds' => 60, 'transitions' => [['to' => 'mail']]],
                'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'kind']]],
                'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind'], 'transitions' => [['to' => 'ende', 'when' => "context['name'] == 'Berta'"], ['to' => 'falsch']]],
                'ende' => [],
                'falsch' => [],
            ]]), DefinitionStatus::Active);
            $id = $h->engine->start('ausfall', ['name' => 'Berta'])->id;
            $pending = $h->engine->prepareStart('kind', ['name' => 'Cleo'])->id;
            $h->clock->advance('+1 hour');
            $repo = new DatabaseWorkflowRepository($this->connection(), $h->clock, $strategy, cipher: $cipher);

            $cipher->failures = 2; // beide beim Belegen
            (new WorkflowRunner($h->engine, $repo, new InMemoryTriggerLock(), $h->clock))->tick();

            self::assertEqualsCanonicalizing(['Berta', 'Berta', 'Cleo'], $seen->getArrayCopy());
            self::assertSame(3, $this->connection()->table('wf_instance')->count());
            $saved = $h->workflows->findInstance($id);
            self::assertSame([InstanceStatus::Completed, 'ende'], [$saved?->status, $saved?->currentStep]);
            self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($pending)?->status);
        }
    }

    /** Scheitert eine Aktion an der Datenbank, nennen Durchlauf und Verlauf weder Abfrage noch Werte. */
    public function testADatabaseErrorInAnActionLeavesNoValues(): void
    {
        $h = $this->engine(null, function (): void {
            $this->connection()->table('fehlt')->insert(['mail' => 'GEHEIM@x']);
        });
        $h->workflows->save(DefinitionParser::fromArray(['id' => 'mail', 'startStep' => 'mail', 'steps' => [
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $id = $h->engine->start('mail')->id;
        for ($i = 0; $i < 3; ++$i) {
            $h->clock->advance('+1 hour');
            (new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock))->tick();
        }

        $failed = $h->workflows->findInstance($id);
        self::assertSame(InstanceStatus::Failed, $failed?->status);
        self::assertStringContainsString('Datenbankfehler (Illuminate\\Database\\QueryException, SQLSTATE ', (string) $failed->lastError);
        self::assertSame([], $this->tablesWith('GEHEIM'));
        self::assertSame([], $this->tablesWith('insert into'));
    }

    /** Auch Hunderte unlesbare halten einen gesunden Durchlauf nicht auf. */
    public function testManyUnreadableInstancesDoNotStarveTheOthers(): void
    {
        $right = $this->engine(new SodiumContentCipher());
        for ($i = 0; $i < 25; ++$i) {
            $right->workflows->saveInstance(new WorkflowInstance(sprintf('00000000-0000-4000-8000-%012d', $i), 'timer', 1, 'warten', InstanceStatus::WaitingTimer, ['a' => 'b'], new \DateTimeImmutable('2026-10-01')));
        }
        $h = $this->engine(new SodiumContentCipher('anderer'));
        $h->workflows->save(DefinitionParser::fromArray(self::timer()), DefinitionStatus::Active);
        $fine = $h->engine->start('timer', ['a' => 'b'])->id;
        $h->clock->advance('+2 days');
        $logger = new ArrayLogger();

        $stats = (new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock, $logger, batchSize: 5))->tick();

        self::assertSame([1, 25], [$stats->woken, $stats->errors]);
        self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($fine)?->status);
        self::assertSame(['workflow.unreadable', 'workflow.tick'], array_column($logger->records, 'message'));
        self::assertSame(25, $logger->records[0]['context']['count'] ?? null);
    }

    /** Scheitert der Unter-Ablauf an Unlesbarem, wartet der Eltern-Ablauf auf ihn und startet keinen zweiten. */
    public function testAnUnreadableContentInAChildStartsNoSecondChild(): void
    {
        foreach ([true, false] as $wait) {
            $this->connection()->table('wf_instance')->delete();
            $repaired = new \ArrayObject();
            $h = $this->engine(new SodiumContentCipher(), static function () use ($repaired): void {
                if (count($repaired) === 0) {
                    throw ContentCipherException::unreadable('Durchlauf x');
                }
            });
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'kind', 'startStep' => 'mail', 'steps' => [
                'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ]]), DefinitionStatus::Active);
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
                'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => $wait], 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ]]), DefinitionStatus::Active);
            $parent = $h->engine->start('eltern')->id;
            $runner = new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock);
            for ($i = 0; $i < 4; ++$i) {
                $h->clock->advance('+1 hour');
                $runner->tick();
            }
            self::assertSame(2, $this->connection()->table('wf_instance')->count());

            $repaired->append(true);
            $h->clock->advance('+1 hour');
            $runner->tick();
            self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($parent)?->status);
            self::assertSame(2, $this->connection()->table('wf_instance')->where('status', 'completed')->count());
        }
    }

    /**
     * Jeder einzelne Aufruf des Ports fällt einmal aus. Der Eltern-Ablauf darf danach nie auf ein
     * Ergebnis des Unter-Ablaufs gebaut haben, das nicht gespeichert ist.
     */
    public function testAnOutageAtAnyMomentNeverHandsOverAnUnsavedResult(): void
    {
        $finished = 0;
        for ($failAt = 1, $reached = true; $reached; ++$failAt) {
            $this->connection()->table('wf_instance')->delete();
            $cipher = new FlakyContentCipher();
            $runs = new \ArrayObject();
            $h = $this->engine($cipher, static function () use ($runs): void {
                $runs->append(true);
                if (count($runs) === 1) {
                    throw new class ('Endgültig.') extends \RuntimeException implements PermanentFailureInterface {};
                }
            });
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'kind', 'startStep' => 'mail', 'steps' => [
                'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ]]), DefinitionStatus::Active);
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
                'kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'kind', 'waitForCompletion' => true], 'transitions' => [
                    ['to' => 'completed', 'when' => "context['subWorkflow']['status'] == 'completed'"],
                    ['to' => 'failed'],
                ]],
                'completed' => [],
                'failed' => [],
            ]]), DefinitionStatus::Active);
            $cipher->failAt = $failAt;
            try {
                $h->engine->start('eltern', ['a' => 'b']);
            } catch (\Throwable $e) {
                self::assertInstanceOf(ContentCipherException::class, $e);
            }
            for ($i = 0; $i < 4; ++$i) {
                $h->clock->advance('+1 hour');
                (new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock))->tick();
            }
            $reached = $cipher->calls >= $failAt;
            $cipher->failAt = 0;

            foreach ($h->workflows->listInstances(new InstanceFilter(definitionId: 'eltern', status: InstanceStatus::Completed)) as $parent) {
                $result = $h->workflows->findInstance($parent->id)?->publicContext()['subWorkflow'] ?? null;
                self::assertIsArray($result);
                self::assertIsString($result['id']);
                self::assertSame($parent->currentStep, $result['status']);
                self::assertSame($result['status'], $h->workflows->findInstance($result['id'])?->status->value, "Ausfall beim Aufruf {$failAt}");
                ++$finished;
            }
        }
        self::assertGreaterThan(10, $finished);
    }

    /** Lässt sich nichts verschlüsseln, liesse sich kein Ergebnis speichern: Die Aktion liefe bei jedem Lauf nochmals. */
    public function testNoActionRunsWhileNothingCanBeSealed(): void
    {
        foreach ([ClaimStrategy::for($this->connection()), ClaimStrategy::CompareAndSet] as $strategy) {
            $this->connection()->table('wf_instance')->delete();
            $cipher = new FlakyContentCipher();
            $runs = new \ArrayObject();
            $h = $this->engine($cipher, static function () use ($runs): void {
                $runs->append(true);
            });
            $h->workflows->save(DefinitionParser::fromArray(['id' => 'mail', 'startStep' => 'mail', 'steps' => [
                'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ]]), DefinitionStatus::Active);
            $h->workflows->saveInstance(new WorkflowInstance(self::ID, 'mail', 1, 'mail', InstanceStatus::Running, ['a' => 'b']));
            $repo = new DatabaseWorkflowRepository($this->connection(), $h->clock, $strategy, cipher: $cipher);
            $runner = new WorkflowRunner($h->engine, $repo, new InMemoryTriggerLock(), $h->clock);

            $cipher->readOnly = true;
            for ($i = 0; $i < 5; ++$i) {
                $h->clock->advance('+1 hour');
                self::assertSame(1, $runner->tick()->errors);
            }
            self::assertCount(0, $runs);

            $cipher->readOnly = false;
            $h->clock->advance('+1 hour');
            $runner->tick();
            self::assertCount(1, $runs);
            self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance(self::ID)?->status);
        }
    }

    /** Lässt sich ein Fehler nicht in den Verlauf schreiben, arbeitet der Lauf die übrigen trotzdem ab. */
    public function testAFailureToLogAnErrorDoesNotStopTheRun(): void
    {
        $cipher = new FlakyContentCipher();
        $h = $this->engine($cipher);
        $h->workflows->save(DefinitionParser::fromArray(self::timer()), DefinitionStatus::Active);
        // Diese Definition gibt es nicht; das Weiterschalten scheitert.
        $h->workflows->saveInstance(new WorkflowInstance(self::ID, 'fehlt', 1, 'a', InstanceStatus::WaitingTimer, [], new \DateTimeImmutable('2026-10-01')));
        $fine = $h->engine->start('timer')->id;
        $h->clock->advance('+2 days');
        $logger = new ArrayLogger();
        $cipher->calls = 0;
        $cipher->failAt = 1;

        $stats = (new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock, $logger))->tick();

        self::assertSame([1, 1], [$stats->woken, $stats->errors]);
        self::assertSame('workflow.advance_failed', $logger->records[0]['message']);
        self::assertSame(InstanceStatus::Completed, $h->workflows->findInstance($fine)?->status);
    }

    /** Ist der Durchlauf angelegt, bleibt die Sperre des Triggers: sonst entstünde bei jedem Lauf ein weiterer. */
    public function testATriggerDoesNotStartAgainWhenTheInstanceExists(): void
    {
        $cipher = new FlakyContentCipher();
        $h = $this->engine($cipher, static fn () => throw ContentCipherException::unreadable('Durchlauf x'));
        $h->workflows->save(DefinitionParser::fromArray(['id' => 'mail', 'startStep' => 'mail', 'steps' => [
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $runner = new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock);
        $runner->addTrigger(new readonly class () implements TriggerInterface {
            public function poll(): array
            {
                return [new TriggerStart('mail', ['a' => 'b'], 'person', '7')];
            }
        }, 'taeglich', 86_400);

        // Schon das Anlegen scheitert: Der nächste Lauf darf es wieder versuchen.
        $cipher->failAt = 1;
        $runner->tick();
        self::assertSame(0, $this->connection()->table('wf_instance')->count());
        for ($i = 0; $i < 5; ++$i) {
            $h->clock->advance('+1 hour');
            $runner->tick();
        }
        self::assertSame(1, $this->connection()->table('wf_instance')->count());
    }

    /**
     * Entwurf neben der aktiven Version (#108): Auch verschlüsselt nehmen Start, Trigger und Unter-Ablauf die
     * aktive Version, und ein laufender Durchlauf bleibt auf seiner, selbst wenn der Ablauf ausgeschaltet wird.
     */
    public function testSealedInstancesKeepTheActiveVersionBesideADraft(): void
    {
        /** @var \ArrayObject<int, array{int, string, mixed}> $seen */
        $seen = new \ArrayObject();
        $h = $this->engine(new SodiumContentCipher(), static function (WorkflowInstance $instance) use ($seen): void {
            $seen->append([$instance->definitionVersion, $instance->currentStep, $instance->context['name'] ?? null]);
        });
        $definition = static fn (string $step): WorkflowDefinition => DefinitionParser::fromArray([
            'id' => 'mail', 'startStep' => 'warten', 'steps' => [
                'warten' => ['type' => 'timer', 'delaySeconds' => 86_400, 'transitions' => [['to' => $step]]],
                $step => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
                'ende' => [],
            ],
        ]);
        $h->workflows->save($definition('alt'), DefinitionStatus::Active);
        $h->workflows->save($definition('neu'), DefinitionStatus::Draft);
        $h->workflows->save(DefinitionParser::fromArray(['id' => 'eltern', 'startStep' => 'kind', 'steps' => [
            'kind' => [
                'action' => 'start_workflow',
                'config' => ['workflowId' => 'mail', 'waitForCompletion' => true, 'inputs' => ['name' => '{{name}}']],
                'transitions' => [['to' => 'ende']],
            ],
            'ende' => [],
        ]]), DefinitionStatus::Active);
        $runner = new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock);
        $runner->addTrigger(new readonly class () implements TriggerInterface {
            public function poll(): array
            {
                return [new TriggerStart('mail', ['name' => 'GEHEIM-trigger'], 'person', '7')];
            }
        }, 'einmal', 864_000);

        $h->engine->start('mail', ['name' => 'GEHEIM-start']);
        $h->engine->start('eltern', ['name' => 'GEHEIM-eltern']);
        self::assertSame(1, $runner->tick()->started);
        self::assertSame([1, 1, 1], array_map(
            static fn (InstanceSummary $i): int => $i->definitionVersion,
            $h->workflows->listInstances(new InstanceFilter(definitionId: 'mail')),
        ));
        self::assertSame([], $this->tablesWith('GEHEIM'));

        $h->workflows->save($definition('neu'), DefinitionStatus::Inactive);
        $h->clock->advance('+2 days');
        $runner->tick();

        $actual = $seen->getArrayCopy();
        sort($actual);
        self::assertSame([[1, 'alt', 'GEHEIM-eltern'], [1, 'alt', 'GEHEIM-start'], [1, 'alt', 'GEHEIM-trigger']], $actual);
        self::assertSame([], $this->tablesWith('GEHEIM'));
        self::assertCount(4, $h->workflows->listInstances(new InstanceFilter(status: InstanceStatus::Completed)));
    }

    /** Ein Inhalt gilt nur an seiner Stelle: in einem anderen Durchlauf, Feld oder Eintrag fällt er auf. */
    public function testACopiedContentIsNoticed(): void
    {
        $h = $this->engine(new SodiumContentCipher());
        $other = '00000000-0000-4000-8000-000000000002';
        $h->workflows->saveInstance($this->instance(['a' => 'Anna'], 'Fehler'));
        $h->workflows->saveInstance(new WorkflowInstance($other, 'x', 1, 'a', InstanceStatus::WaitingEvent, ['a' => 'Berta'], lastError: 'Anderer'));
        $h->workflows->logHistory(self::ID, HistoryKind::Error, 'a', ['message' => 'Anna']);
        $db = $this->connection();
        $row = $this->row(self::ID);

        $db->table('wf_history')->update(['instance_id' => $other]);
        self::assertArrayHasKey('unreadable', $h->workflows->findHistory($other)[0]->detail);
        foreach (['context', 'last_error'] as $column) {
            $before = $this->row($other)[$column];
            $db->table('wf_instance')->where('id', $other)->update([$column => $row[$column]]);
            try {
                $h->workflows->findInstance($other);
                self::fail("«{$column}»: Ausnahme erwartet.");
            } catch (ContentCipherException) {
            }
            $db->table('wf_instance')->where('id', $other)->update([$column => $before]);
        }
        self::assertSame(['a' => 'Berta'], $h->workflows->findInstance($other)?->context);
    }

    /** Ein beschädigter Eintrag sperrt die übrigen einer Liste nicht. */
    public function testListsShowTheOtherEntries(): void
    {
        $h = $this->engine(new SodiumContentCipher());
        $wrong = $this->engine(new SodiumContentCipher('anderer'));
        $publications = new DatabasePublicationRepository($this->connection(), $h->clock, cipher: new SodiumContentCipher());
        $broken = new DatabasePublicationRepository($this->connection(), $h->clock, cipher: new SodiumContentCipher('anderer'));
        $broken->savePublication(new Publication('a', 'x', 'A', '', true, null, ['k' => 'v'], []));
        $publications->savePublication(new Publication('b', 'x', 'B', '', true, null, ['k' => 'v'], []));
        foreach ([$wrong, $h] as $engine) {
            $engine->workflows->saveInstance($this->instance([]));
            $engine->workflows->logHistory(self::ID, HistoryKind::Error, 'a', ['message' => 'm']);
            $engine->audit->record(new AuditEntry($h->clock->now(), new Actor('sam', 'Sam'), 'x', 'y', '1', ['z' => 1]));
        }

        [$a, $b] = $publications->allPublications();
        self::assertSame([true, [], false, ['k' => 'v']], [$a->unreadable, $a->fixedInputs, $b->unreadable, $b->fixedInputs]);
        self::assertTrue($a->toArray('')['unreadable'] ?? null);
        self::assertArrayNotHasKey('unreadable', $b->toArray(''));
        self::assertSame([['z'], ['unreadable']], array_map(static fn (AuditEntry $e): array => array_keys($e->detail), $h->audit->entries()));
        self::assertSame([['unreadable'], ['message']], array_map(static fn (HistoryEntry $e): array => array_keys($e->detail), $h->workflows->findHistory(self::ID)));

        // Aus der Liste gespeichert gingen die festen Eingaben verloren.
        $this->expectException(ContentCipherException::class);
        $publications->savePublication($a);
    }

    /** Die IDs stehen lesbar daneben; ein unlesbarer Durchlauf hält `forget` darum nicht auf. */
    #[DataProvider('wrongKeys')]
    public function testForgetNeedsNoKeyUnlessItClearsComments(?ContentCipherInterface $wrong): void
    {
        $right = $this->engine(new SodiumContentCipher());
        $right->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::spesen()), DefinitionStatus::Active);
        $lea = new Actor('lea', 'Lea');
        $right->engine->start('spesen', startedBy: $lea);
        $id = $right->engine->start('spesen', ['a' => 'b'], startedBy: new Actor('sam', 'Sam'))->id;
        $right->engine->handleEvent($id, 'einreichen', ['betrag' => 5], actor: new Actor('sam', 'Sam'));
        $right->engine->approve($right->approvals->approvalsOf($id)[0]->id, $lea, 'gut');
        $before = $this->dump();
        $h = $this->engine($wrong);
        $eraser = new ActorEraser($h->workflows, $h->approvals, $h->audit);

        try {
            $eraser->forget('lea', clearComments: true);
            self::fail('Ausnahme erwartet.');
        } catch (ContentCipherException $e) {
            self::assertStringContainsString("'approval:" . $right->approvals->approvalsOf($id)[0]->id . "'", $e->getMessage());
        }
        self::assertSame($before, $this->dump(), 'Keine halbe Arbeit.');

        $report = $eraser->forget('lea');
        self::assertSame([1, 1, 1, 1], [$report->started, $report->approvals, $report->history, $report->audit]);
        self::assertSame(1, $eraser->forget('sam')->submitted);
        self::assertSame([], $this->tablesWith('"lea"'));
        self::assertSame([], $this->tablesWith('"sam"'));
        self::assertSame(['a' => 'b', 'betrag' => 5], $right->workflows->findInstance($id)?->publicContext());
        self::assertSame('gut', $right->approvals->approvalsOf($id)[0]->comment);
    }

    /** Der Grund einer Ablehnung steht auch im Durchlauf (#116): Unlesbar lässt er sich nicht leeren. */
    #[DataProvider('wrongKeys')]
    public function testAnUnreadableReasonStopsClearingComments(?ContentCipherInterface $wrong): void
    {
        $right = $this->engine(new SodiumContentCipher());
        $right->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::mitAbsage()), DefinitionStatus::Active);
        $id = $right->engine->start('spesen')->id;
        $right->engine->handleEvent($id, 'einreichen', ['betrag' => 5]);
        $right->engine->reject($right->approvals->approvalsOf($id)[0]->id, new Actor('lea', 'Lea'), 'nein');
        $before = $this->dump();
        $h = $this->engine($wrong);
        $eraser = new ActorEraser($h->workflows, $h->approvals, $h->audit);

        try {
            $eraser->forget('lea', clearComments: true);
            self::fail('Ausnahme erwartet.');
        } catch (ContentCipherException $e) {
            self::assertStringContainsString($id, $e->getMessage());
        }
        self::assertSame($before, $this->dump(), 'Keine halbe Arbeit.');

        $eraser->forget('lea');
        self::assertSame([], $this->tablesWith('"lea"'), 'ohne die Kommentare geht es auch ohne Schlüssel');
        $saved = $right->workflows->findInstance($id);
        self::assertSame('nein', ((array) ($saved->context['rejection'] ?? null))['comment'] ?? null);
    }

    public function testAnUnreadableClaimedInstanceCannotBeSaved(): void
    {
        $right = $this->engine(new SodiumContentCipher());
        $right->workflows->saveInstance(new WorkflowInstance(self::ID, 'x', 1, 'a', InstanceStatus::WaitingTimer, ['a' => 'GEHEIM'], new \DateTimeImmutable('2026-10-01')));
        $wrong = $this->engine(new SodiumContentCipher('anderer'));
        [$claimed] = $wrong->workflows->claimDue($wrong->clock->now(), 10, 300);
        self::assertSame([], $claimed->publicContext());

        $this->expectException(ContentCipherException::class);
        $wrong->workflows->saveInstance($claimed);
    }

    public function testTheListStillShowsTheOthers(): void
    {
        $this->engine(new SodiumContentCipher())->workflows->saveInstance($this->instance(['a' => 'b'], 'GEHEIM'));

        $list = $this->engine(new SodiumContentCipher('anderer'))->workflows->listInstances(new InstanceFilter());

        self::assertCount(1, $list);
        self::assertStringContainsString('nicht entschlüsseln', (string) $list[0]->lastError);
    }

    /** Die Spalte fasst 64 KB, und Verschlüsseln verlängert den Text. */
    public function testALongErrorIsShortenedInTheInstanceOnly(): void
    {
        $long = str_repeat('Zoë ', 15_000);
        $h = $this->engine(new SodiumContentCipher());
        $h->workflows->saveInstance($this->instance([], $long));
        $h->workflows->logHistory(self::ID, HistoryKind::Error, 'a', ['message' => $long]);

        $error = (string) $h->workflows->findInstance(self::ID)?->lastError;
        self::assertStringStartsWith('Zoë Zoë', $error);
        self::assertTrue(mb_check_encoding($error, 'UTF-8'));
        self::assertLessThan(17_000, strlen($error));
        self::assertSame($long, $h->workflows->findHistory(self::ID)[0]->detail['message']);
    }

    /** Ohne Port darf ein Kommentar nicht als verschlüsselt gelten, nur weil jemand ihn so eintippt. */
    public function testATextThatLooksSealedStaysAText(): void
    {
        foreach ([null, new SodiumContentCipher()] as $cipher) {
            $h = $this->engine($cipher);
            foreach (['wf-sealed:1:abc', 'wf-plain:wf-sealed:1:abc', 'wf-plain:'] as $text) {
                $h->workflows->saveInstance($this->instance([], $text));
                self::assertSame($text, $h->workflows->findInstance(self::ID)?->lastError);
            }
        }
    }

    /**
     * @return array<string, mixed>
     */
    private function row(string $id): array
    {
        return Rows::all($this->connection()->table('wf_instance')->where('id', $id)->get())[0] ?? self::fail('Durchlauf fehlt.');
    }

    private const string ID = '00000000-0000-4000-8000-000000000001';

    /**
     * @param array<string, mixed> $context
     */
    private function instance(array $context, ?string $error = null): WorkflowInstance
    {
        return new WorkflowInstance(self::ID, 'x', 1, 'a', InstanceStatus::WaitingEvent, $context, lastError: $error);
    }

    /**
     * @param \Closure(string): mixed $after
     *
     * @return list<string>
     */
    private function walkEveryPath(?ContentCipherInterface $cipher, \Closure $after): array
    {
        $visited = [];
        $step = static function (string $path) use ($after, &$visited): void {
            $visited[] = $path;
            $after($path);
        };
        $h = $this->engine($cipher, static function (WorkflowInstance $instance): void {
            if (isset($instance->context['name']) && is_string($instance->context['name'])) {
                throw new \RuntimeException('Ungültig: ' . $instance->context['name']);
            }
        });
        foreach ([self::form(), self::timer(), ApprovalDefinitions::spesen(), TaskDefinitions::eintritt()] as $definition) {
            $h->workflows->save(DefinitionParser::fromArray($definition), DefinitionStatus::Active);
        }
        $sam = new Actor('sam', 'Sam');
        $open = static function (string $instanceId) use ($h): int {
            foreach ($h->approvals->approvalsOf($instanceId) as $approval) {
                if ($approval->state === ApprovalState::Open) {
                    return $approval->id;
                }
            }
            self::fail('Keine offene Freigabe.');
        };

        (new DatabasePublicationRepository($this->connection(), $h->clock, cipher: $cipher))
            ->savePublication(new Publication('anmeldung', 'formular', 'Anmeldung', '', true, null, ['vorgabe' => 'GEHEIM-fest'], []));
        $step('Veröffentlichung');

        $parent = $h->engine->start('formular', ['vorgabe' => 'GEHEIM-start'], startedBy: $sam)->id;
        $step('Start');
        $h->engine->handleEvent($parent, 'weiter', ['name' => 'GEHEIM-eingabe', 'fremd' => 'GEHEIM-fremd'], 'GEHEIM-schluessel', $sam);
        $step('Ereignis');
        $h->engine->goBack($parent);
        $step('Zurück');
        try {
            $h->engine->handleEvent($parent, 'weiter', ['name' => ''], actor: $sam);
            self::fail('Ausnahme erwartet.');
        } catch (InputRejectedException) {
            $step('Ablehnung der Eingaben');
        }
        $h->engine->handleEvent($parent, 'weiter', ['name' => 'GEHEIM-eingabe'], actor: $sam);
        $h->engine->handleEvent($parent, 'weiter', actor: $sam);
        $step('Start des Unter-Ablaufs');

        $child = (string) $h->workflows->findInstance($parent)?->awaitedChildId();
        $h->engine->handleEvent($child, 'einreichen', ['betrag' => 5, 'ahv' => 'GEHEIM-ahv'], actor: $sam);
        $step('Einreichen');
        $h->engine->approve($open($child), new Actor('lea', 'Lea'), 'GEHEIM-ja');
        $step('Freigabe');
        // Das Kind endet, der Eltern-Ablauf übernimmt dessen Kontext und scheitert an der Mail.
        $h->engine->reject($open($child), new Actor('fin', 'Fin'), 'GEHEIM-nein');
        $step('Ablehnung, Rückgabe an den Eltern-Ablauf, Fehler');
        self::assertSame(InstanceStatus::WaitingTimer, $h->workflows->findInstance($parent)?->status);

        $runner = new WorkflowRunner($h->engine, $h->workflows, new InMemoryTriggerLock(), $h->clock);
        for ($i = 0; $i < 2; ++$i) {
            $h->clock->advance('+1 hour');
            $runner->tick();
            $step('Hintergrundlauf ' . $i);
        }
        $failed = $h->workflows->findInstance($parent);
        self::assertSame(InstanceStatus::Failed, $failed->status);
        self::assertStringContainsString('GEHEIM-eingabe', (string) $failed->lastError);
        self::assertIsArray($failed->context['subWorkflow'] ?? null);

        $second = $h->engine->start('formular', ['vorgabe' => 'GEHEIM-start'], startedBy: $sam)->id;
        $h->engine->handleEvent($second, 'weiter', ['name' => 'GEHEIM-eingabe']);
        $h->engine->handleEvent($second, 'weiter');
        $h->engine->cancel($second);
        $step('Abbruch samt Unter-Ablauf');

        $task = $h->tasks->tasksOf($h->engine->start('eintritt')->id)[0];
        $h->engine->completeTask($task->id, new Actor('ida', 'Ida'), 'GEHEIM-aufgabe');
        self::assertSame('GEHEIM-aufgabe', $h->tasks->findTask($task->id)?->comment);
        $step('Aufgabe');

        $h->workflows->save(DefinitionParser::fromArray(ApprovalDefinitions::mitAbsage('absage')), DefinitionStatus::Active);
        $rejected = $h->engine->start('absage')->id;
        $h->engine->handleEvent($rejected, 'einreichen', ['betrag' => 5]);
        $rejected = $h->engine->reject($open($rejected), new Actor('leo', 'Leo'), 'GEHEIM-grund');
        self::assertSame('GEHEIM-grund', ((array) $rejected->context['rejection'])['comment']);
        $step('Eigener Weg nach der Ablehnung');

        $eraser = new ActorEraser($h->workflows, $h->approvals, $h->audit);
        self::assertSame(2, $eraser->forget('sam')->started);
        $step('forget');
        self::assertSame([], $this->tablesWith('"sam"'));
        $report = $eraser->forget('fin', clearComments: true);
        self::assertSame([1, 1, 1, 2], [$report->approvals, $report->history, $report->audit, $report->comments]);
        self::assertSame('GEHEIM-ja', $h->approvals->approvalsOf($child)[0]->comment);
        self::assertNull($h->approvals->approvalsOf($child)[1]->comment);
        self::assertArrayNotHasKey('comment', $h->audit->entries('approval')[1]->detail);
        self::assertSame('GEHEIM-ja', $h->audit->entries('approval')[2]->detail['comment'] ?? null);
        self::assertSame([], $this->tablesWith('"fin"'));
        // Für die Gegenprobe wieder einer mit diesem Text.
        $third = $h->engine->start('spesen')->id;
        $h->engine->handleEvent($third, 'einreichen', ['betrag' => 5]);
        $h->engine->reject($open($third), new Actor('leo', 'Leo'), 'GEHEIM-nein');
        $step('forget mit Kommentaren');

        return $visited;
    }

    private function engine(?ContentCipherInterface $cipher, ?\Closure $duringAction = null): DatabaseApprovalEngine
    {
        return new DatabaseApprovalEngine($this->connection(), duringAction: $duringAction, cipher: $cipher);
    }

    /**
     * @return array<string, mixed>
     */
    private static function form(): array
    {
        return ['id' => 'formular', 'startStep' => 'eins', 'steps' => [
            'eins' => [
                'type' => 'interactive',
                'ui' => ['fields' => [['name' => 'name', 'label' => 'Name', 'type' => 'text', 'required' => true]]],
                'transitions' => [['to' => 'zwei', 'event' => 'weiter']],
            ],
            'zwei' => ['type' => 'interactive', 'ui' => ['back' => true], 'transitions' => [['to' => 'kind', 'event' => 'weiter']]],
            'kind' => [
                'action' => 'start_workflow',
                'config' => ['workflowId' => 'spesen', 'waitForCompletion' => true, 'inputs' => ['kopie' => '{{name}}']],
                'transitions' => [['to' => 'mail']],
            ],
            'mail' => ['action' => 'send_email', 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]];
    }

    /**
     * @return array<string, mixed>
     */
    private static function timer(): array
    {
        return ['id' => 'timer', 'startStep' => 'warten', 'steps' => [
            'warten' => ['type' => 'timer', 'delaySeconds' => 86_400, 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]];
    }

    /**
     * Tabellen, in denen der Text roh steht (JSON ohne Escapes, damit Umlaute zählen).
     *
     * @return list<string>
     */
    private function tablesWith(string $needle): array
    {
        return array_keys(array_filter($this->dump(), static fn (array $rows): bool => str_contains(
            json_encode($rows, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE),
            $needle,
        )));
    }

    /**
     * @return array<string, list<array<string, mixed>>>
     */
    private function dump(): array
    {
        $dump = [];
        $schema = $this->connection()->getSchemaBuilder();
        foreach ($schema->getTableListing($schema->getCurrentSchemaName(), schemaQualified: false) as $table) {
            $dump[$table] = array_map(static fn (array $row): array => array_map(static function (mixed $value): mixed {
                $decoded = is_string($value) ? json_decode($value, true) : null;

                return is_array($decoded) ? $decoded : $value;
            }, $row), Rows::all($this->connection()->table($table)->get()));
        }
        ksort($dump);

        return $dump;
    }
}
