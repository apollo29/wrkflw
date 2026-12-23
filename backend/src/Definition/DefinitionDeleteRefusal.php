<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\AdminTrigger;

/** Warum ein Ablauf nicht gelöscht wurde, mit allem, was noch auf ihn zeigt. */
final readonly class DefinitionDeleteRefusal
{
    /**
     * @param int                   $running      laufende und wartende Durchläufe
     * @param int                   $failed       fehlgeschlagene Durchläufe
     * @param list<DefinitionUsage> $workflows
     * @param list<AdminTrigger>    $triggers
     * @param list<Publication>     $publications
     */
    public function __construct(
        public DefinitionDeleteBlock $reason,
        public int $running = 0,
        public int $failed = 0,
        public array $workflows = [],
        public array $triggers = [],
        public array $publications = [],
    ) {
    }

    public function message(): string
    {
        return match ($this->reason) {
            DefinitionDeleteBlock::NotFound => 'Diesen Workflow gibt es nicht.',
            DefinitionDeleteBlock::Stale => 'Der Workflow wurde inzwischen geändert.',
            DefinitionDeleteBlock::Active => 'Der Workflow ist aktiv. Bitte zuerst als «Inaktiv» speichern.',
            DefinitionDeleteBlock::OpenInstances => 'Es gibt noch offene Durchläufe: ' . implode(', ', array_filter([
                $this->running > 0 ? "{$this->running} laufend oder wartend" : null,
                $this->failed > 0 ? "{$this->failed} fehlgeschlagen (fortsetzen oder abbrechen)" : null,
            ])) . '.',
            DefinitionDeleteBlock::NotReady => 'Löschen geht erst nach der Datenbank-Migration 4.1.0-002 (bin/migrate.php, in Laravel php artisan migrate).',
            DefinitionDeleteBlock::Used => 'Der Workflow wird noch verwendet: ' . implode(', ', [
                ...array_map(static fn (DefinitionUsage $u): string => "Workflow {$u->definitionId} v{$u->version} ({$u->step})", $this->workflows),
                ...array_map(static fn (AdminTrigger $t): string => "Trigger {$t->id}", $this->triggers),
                ...array_map(static fn (Publication $p): string => "Veröffentlichung {$p->name}", $this->publications),
            ]) . '.',
        };
    }

    /**
     * @return array{reason: string, running: int, failed: int, workflows: list<array{definitionId: string, version: int, step: string}>, triggers: list<array{id: string, name: string}>, publications: list<string>}
     */
    public function details(): array
    {
        return [
            'reason' => $this->reason->value,
            'running' => $this->running,
            'failed' => $this->failed,
            'workflows' => array_map(static fn (DefinitionUsage $u): array => ['definitionId' => $u->definitionId, 'version' => $u->version, 'step' => $u->step], $this->workflows),
            'triggers' => array_map(static fn (AdminTrigger $t): array => ['id' => $t->id, 'name' => $t->name], $this->triggers),
            'publications' => array_map(static fn (Publication $p): string => $p->name, $this->publications),
        ];
    }
}
