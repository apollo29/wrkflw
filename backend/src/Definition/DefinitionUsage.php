<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Ein Schritt «Workflow», der einen anderen Ablauf startet. */
final readonly class DefinitionUsage
{
    public function __construct(
        public string $definitionId,
        public int $version,
        public string $step,
    ) {
    }

    /**
     * @param array<mixed> $steps die `steps` einer Definition, roh
     *
     * @return list<self>
     */
    public static function scan(string $target, string $definitionId, int $version, array $steps): array
    {
        $usage = [];
        foreach ($steps as $name => $step) {
            if (is_array($step) && ($step['action'] ?? null) === 'start_workflow'
                && is_array($step['config'] ?? null) && ($step['config']['workflowId'] ?? null) === $target) {
                $usage[] = new self($definitionId, $version, (string) $name);
            }
        }

        return $usage;
    }
}
