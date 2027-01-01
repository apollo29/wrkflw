<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

/** Grenzen für Ausdrücke. Die Liste der erlaubten Operatoren ist fest ({@see ExpressionGuard}). */
final readonly class ExpressionLimits
{
    /**
     * @param int $maxLength        Zeichen je Ausdruck
     * @param int $maxValues        Werte in allen Listen, Hashes und Bereichen (`1..5`) eines Ausdrucks zusammen
     * @param int $maxPatternLength Zeichen je Muster von `matches`
     * @param int $maxTextLength    Zeichen des Textes, den `matches` vergleicht
     */
    public function __construct(
        public int $maxLength = 4000,
        public int $maxValues = 1000,
        public int $maxPatternLength = 500,
        public int $maxTextLength = 10_000,
    ) {
        if ($maxLength < 1 || $maxValues < 1 || $maxPatternLength < 1 || $maxTextLength < 1) {
            throw new \InvalidArgumentException('Ungültige Grenzen für Ausdrücke: Jede muss mindestens 1 sein.');
        }
    }
}
