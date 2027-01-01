<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\Transition;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Wählt den ersten Übergang, dessen Bedingung zutrifft (F-03). Mit Ereignis zählen nur
 * Übergänge mit genau diesem Ereignis, ohne Ereignis nur solche ohne.
 */
final readonly class TransitionSelector
{
    public function __construct(
        private ExpressionEvaluatorInterface $expressions,
        private ClockInterface $clock,
    ) {
    }

    /** @throws ExpressionException wenn sich eine Bedingung nicht auswerten lässt */
    public function select(Step $step, WorkflowInstance $instance, ?string $event): ?Transition
    {
        $scope = ['context' => $instance->context, 'now' => $this->clock->now()->getTimestamp()];

        foreach ($step->transitions as $transition) {
            if ($transition->event !== $event) {
                continue;
            }
            try {
                $applies = $this->expressions->evaluate($transition->when, $scope);
            } catch (\Throwable $e) {
                throw self::failure($step, $transition, $e);
            }
            if ($applies) {
                return $transition;
            }
        }

        return null;
    }

    /** Nennt nur Schritt, Ziel und Art des Fehlers, keine Daten; der Fehler selbst hängt als Ursache an. */
    private static function failure(Step $step, Transition $transition, \Throwable $e): ExpressionException
    {
        $cause = $e instanceof ExpressionException ? $e->getPrevious() : $e;
        $kind = $cause === null ? '' : ' (' . basename(str_replace('\\', '/', get_debug_type($cause))) . ')';

        return new ExpressionException("Schritt '{$step->name}': Die Bedingung für den Übergang nach '{$transition->to}' lässt sich nicht auswerten{$kind}.", 0, $e);
    }

    /**
     * Ein Schritt, den der Ablauf nicht verlassen KANN: er hat Übergänge, aber jeder
     * verlangt ein Ereignis. Keine Übergänge heisst dagegen «hier ist Schluss», und eine
     * Bedingung, die diesmal nicht zutrifft, ist eine nicht genommene Verzweigung.
     */
    public static function isDeadEnd(Step $step): bool
    {
        if ($step->transitions === [] || $step->continuesAfterRejection()) {
            return false; // eine Freigabe nur mit einem Weg für die Ablehnung schliesst beim Freigeben ab
        }
        foreach ($step->transitions as $transition) {
            if ($transition->event === null) {
                return false;
            }
        }

        return true;
    }
}
