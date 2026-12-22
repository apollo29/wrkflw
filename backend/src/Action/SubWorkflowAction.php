<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ConfigurableActionInterface;
use WorkflowEngine\Contracts\WorkflowStarterInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\PlaceholderRenderer;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Startet einen anderen Ablauf (F-39) und läuft entweder sofort weiter oder wartet auf
 * dessen Ende. Das Kind erhält den öffentlichen Kontext des Eltern-Ablaufs; `inputs`
 * ordnet seinem Startkontext zusätzlich Werte zu (Feld => `{{variable}}` oder Text), die
 * gleichnamige Eltern-Werte überschreiben.
 *
 * Ergebnis im Kontext: `startedWorkflow` (ID und Definition des Kindes) und beim
 * Warten nach dem Ende `subWorkflow` (Status und öffentlicher Kontext des Kindes).
 */
final readonly class SubWorkflowAction implements ActionInterface, ConfigurableActionInterface
{
    private const int MAX_DEPTH = 20;

    /**
     * @param \Closure(): WorkflowStarterInterface $starter verzögert, weil die Engine selbst
     *                                                     der Starter ist und erst danach entsteht
     */
    public function __construct(
        private \Closure $starter,
        private PlaceholderRenderer $renderer = new PlaceholderRenderer(),
    ) {
    }

    public function label(): string
    {
        return 'Workflow starten';
    }

    public function configSchema(): array
    {
        return [
            ['name' => 'workflowId', 'label' => 'Workflow', 'type' => 'workflow-ref'],
            ['name' => 'waitForCompletion', 'label' => 'Auf Abschluss warten', 'type' => 'boolean'],
            ['name' => 'inputs', 'label' => 'Startkontext', 'type' => 'input-map'],
        ];
    }

    public function execute(WorkflowInstance $instance, Step $step): ActionResult
    {
        $definitionId = $step->config['workflowId'] ?? null;
        if (!is_string($definitionId) || $definitionId === '') {
            throw new WorkflowException("Schritt '{$step->name}': es ist kein Workflow gewählt.");
        }

        $depth = $instance->context[ContextKeys::SUB_DEPTH] ?? 0;
        $depth = is_int($depth) ? $depth : 0;
        if ($depth >= self::MAX_DEPTH) {
            throw new WorkflowException("Schritt '{$step->name}': maximale Verschachtelungstiefe verknüpfter Abläufe erreicht.");
        }

        $wait = filter_var($step->config['waitForCompletion'] ?? false, FILTER_VALIDATE_BOOL);

        $childContext = $this->mapInputs($step, $instance->publicContext());
        $childContext[ContextKeys::SUB_DEPTH] = $depth + 1;
        $childContext[ContextKeys::STARTED_FROM] = $instance->id;
        if ($instance->submitters() !== []) {
            // Wer die übernommenen Angaben eingereicht hat, gibt auch im Kind nicht frei (ADR 18).
            $childContext[ContextKeys::SUBMITTED_BY] = $instance->submitters();
        }
        $sensitive = [...$instance->sensitiveFields(), ...$this->renamedSensitive($step, $instance->sensitiveFields())];
        if ($sensitive !== []) {
            // Heikel bleibt heikel, auch wenn die Definition des Kindes das Feld nicht kennt (ADR 18).
            $childContext[ContextKeys::SENSITIVE] = $sensitive;
        }
        if ($wait) {
            $childContext[ContextKeys::PARENT_LINK] = ['instanceId' => $instance->id];
        }

        $child = ($this->starter)()->start($definitionId, $childContext, $instance->subjectType, $instance->subjectId);
        $reference = ['startedWorkflow' => ['id' => $child->id, 'definitionId' => $child->definitionId]];

        if (!$wait) {
            return ActionResult::of($reference);
        }

        if ($child->isFinished()) {
            $instance->addSensitiveFields(...$child->sensitiveFields());

            return ActionResult::of($reference + ['subWorkflow' => [
                'id' => $child->id,
                'definitionId' => $child->definitionId,
                'status' => $child->status->value,
                'context' => $child->publicContext(),
            ]]);
        }

        return ActionResult::awaitChild($child->id, $reference);
    }

    /**
     * Startwerte, die aus einem heiklen Feld stammen, etwa `konto: "{{iban}}"`.
     *
     * @param list<string> $sensitive
     *
     * @return list<string>
     */
    private function renamedSensitive(Step $step, array $sensitive): array
    {
        $inputs = $step->config['inputs'] ?? [];
        $out = [];
        foreach (is_array($inputs) ? $inputs : [] as $name => $value) {
            foreach (PlaceholderRenderer::placeholders(is_string($value) ? $value : '') as $path) {
                if (array_intersect([$path, ...explode('.', $path)], $sensitive) !== []) {
                    $out[] = (string) $name;
                }
            }
        }

        return $out;
    }

    /**
     * Öffentlicher Eltern-Kontext plus die zugeordneten Startwerte. Genau ein Platzhalter
     * übernimmt den Wert mit seinem Typ, alles andere wird als Text gesetzt; leer heisst
     * «nicht gesetzt».
     *
     * @param array<string, mixed> $context
     *
     * @return array<string, mixed>
     */
    private function mapInputs(Step $step, array $context): array
    {
        $inputs = $step->config['inputs'] ?? [];
        if (!is_array($inputs)) {
            return $context;
        }

        $mapped = [];
        foreach ($inputs as $name => $value) {
            $name = (string) $name;
            if ($name === '' || ContextKeys::isInternal($name) || !is_scalar($value)) {
                continue;
            }
            $text = trim((string) $value);
            if ($text === '') {
                continue;
            }
            $single = PlaceholderRenderer::singlePlaceholder($text);
            $mapped[$name] = $single !== null
                ? $this->renderer->lookup($single, $context)
                : $this->renderer->render($text, $context);
        }

        return array_replace($context, $mapped);
    }
}
