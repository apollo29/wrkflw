<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Instance\WorkflowInstance;

/** Berechnet, wann ein Warteschritt weiterläuft (F-60). */
final readonly class WakeTimeCalculator
{
    public function __construct(
        private ExpressionEvaluatorInterface $expressions,
        private ClockInterface $clock,
    ) {
    }

    /**
     * Der Zeitpunkt liegt in den Jahren 1000 bis 9999, dem Bereich von DATETIME in MariaDB und MySQL.
     *
     * @throws ExpressionException
     */
    public function wakeAt(Step $step, WorkflowInstance $instance): \DateTimeImmutable
    {
        $now = $this->clock->now();

        if ($step->delaySeconds !== null) {
            self::inRange($step, $now, (float) $now->getTimestamp() + $step->delaySeconds);

            return Duration::after($now, $step->delaySeconds);
        }

        if ($step->untilExpr !== null) {
            try {
                $value = $this->expressions->evaluateValue($step->untilExpr, [
                    'context' => $instance->context,
                    'now' => $now->getTimestamp(),
                ]);
            } catch (\Throwable $e) {
                throw ExpressionException::at("Schritt '{$step->name}'", 'Der Zeitpunkt', $e);
            }
            if (!is_numeric($value)) {
                throw new ExpressionException("Der Zeitpunkt von Schritt '{$step->name}' ergab keinen Zeitstempel.");
            }

            self::inRange($step, $now, (float) $value);

            return $now->setTimestamp((int) $value);
        }

        return $now;
    }

    private static function inRange(Step $step, \DateTimeImmutable $now, float $timestamp): void
    {
        // Mit einem Tag Abstand, damit das Jahr in jeder Zeitzone stimmt; `NAN` ist auch nicht drin.
        $from = $now->setDate(1000, 1, 2)->setTime(0, 0)->getTimestamp();
        $to = $now->setDate(9999, 12, 31)->setTime(0, 0)->getTimestamp();
        if (!($timestamp >= $from && $timestamp <= $to)) {
            throw new ExpressionException("Schritt '{$step->name}': Der Zeitpunkt liegt ausserhalb der Jahre 1000 bis 9999.");
        }
    }
}
