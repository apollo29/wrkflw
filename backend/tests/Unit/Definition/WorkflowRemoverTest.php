<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Definition;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Engine\WorkflowRunner;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\ArrayLogger;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryDataSourceStore;
use WorkflowEngine\Tests\Support\InMemoryPublicationRepository;
use WorkflowEngine\Tests\Support\InMemoryTriggerLock;
use WorkflowEngine\Trigger\TriggerStart;

final class WorkflowRemoverTest extends TestCase
{
    private EngineHarness $h;
    private string $revision;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $definition = DefinitionParser::fromArray(ApiDefinitions::antrag());
        $saved = $this->h->repo->save($definition, DefinitionStatus::Inactive);
        $this->revision = DefinitionRevision::of($saved->version, $saved->status, DefinitionRevision::json($definition));
    }

    /** Auch ausgeschaltete zählen: Eingeschaltet zeigten sie ins Leere. */
    public function testTriggersAndPublicationsPreventTheDeletion(): void
    {
        $triggers = new InMemoryDataSourceStore();
        $triggers->saveTrigger(new AdminTrigger('t1', 'Neue Anträge', 'antrag', [], 'antrag', [], active: false));
        $triggers->saveTrigger(new AdminTrigger('t2', 'Anderes', 'antrag', [], 'anderer', [], active: true));
        $publications = new InMemoryPublicationRepository();
        $publications->savePublication(new Publication('anmeldung', 'antrag', '', '', false, null, [], []));

        $refusal = (new WorkflowRemover($this->h->repo, $this->h->repo, $triggers, $publications))->delete('antrag', $this->revision);

        self::assertSame(DefinitionDeleteBlock::Used, $refusal?->reason);
        self::assertSame('Der Workflow wird noch verwendet: Trigger t1, Veröffentlichung anmeldung.', $refusal->message());
        self::assertSame([[['id' => 't1', 'name' => 'Neue Anträge']], ['anmeldung']], [$refusal->details()['triggers'], $refusal->details()['publications']]);
        self::assertCount(1, $this->h->repo->listDefinitions());
    }

    /** Ein Trigger aus dem Code der Host-App: sein Fehler steht im Log, die anderen laufen weiter. */
    public function testATriggerForADeletedWorkflowIsLoggedAndHoldsNothingUp(): void
    {
        $definition = ['id' => 'anderer'] + ApiDefinitions::antrag();
        $this->h->repo->save(DefinitionParser::fromArray($definition), DefinitionStatus::Active);
        self::assertNull((new WorkflowRemover($this->h->repo, $this->h->repo))->delete('antrag', $this->revision));

        $log = new ArrayLogger();
        $runner = new WorkflowRunner($this->h->engine, $this->h->repo, new InMemoryTriggerLock(), $this->h->clock, $log);
        foreach (['antrag', 'anderer'] as $id) {
            $runner->addTrigger(self::trigger($id), $id);
        }
        $stats = $runner->tick();

        self::assertSame([1, 1], [$stats->started, $stats->errors]);
        self::assertSame(['workflow.trigger_start_failed'], array_values(array_diff(array_column($log->records, 'message'), ['workflow.tick'])));
        self::assertSame("Workflow 'antrag' nicht gefunden.", $log->records[0]['context']['error'] ?? null);
    }

    private static function trigger(string $definitionId): TriggerInterface
    {
        return new readonly class ($definitionId) implements TriggerInterface {
            public function __construct(private string $definitionId)
            {
            }

            public function poll(): array
            {
                return [new TriggerStart($this->definitionId, ['antragId' => 'A-1'])];
            }
        };
    }
}
