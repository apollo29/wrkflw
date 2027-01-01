<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Symfony\Component\ExpressionLanguage\Node\Node;
use WorkflowEngine\Exception\ExpressionException;

/**
 * `matches` mit festem, schon geprüftem Muster. Kommt PHP beim Vergleichen an seine Grenze, ist das ein
 * Fehler und nicht «trifft nicht zu».
 *
 * @internal
 */
final class MatchesNode extends Node
{
    private const array LIMITS = [PREG_BACKTRACK_LIMIT_ERROR, PREG_RECURSION_LIMIT_ERROR, PREG_JIT_STACKLIMIT_ERROR];

    public function __construct(Node $left, private readonly string $pattern, private readonly int $maxTextLength)
    {
        parent::__construct(['left' => $left]);
    }

    /**
     * @param array<mixed> $functions
     * @param array<mixed> $values
     */
    public function evaluate(array $functions, array $values): int
    {
        $left = $this->nodes['left'];
        $text = $left instanceof Node ? $left->evaluate($functions, $values) : null;
        if ($text !== null && !is_scalar($text) && !$text instanceof \Stringable) {
            throw new \TypeError("'matches' vergleicht nur Text.");
        }

        $text = (string) $text;
        if (mb_strlen($text) > $this->maxTextLength) {
            throw ExpressionException::invalid("Der Text für 'matches' ist länger als {$this->maxTextLength} Zeichen.");
        }

        $found = preg_match($this->pattern, $text);
        if ($found === false && in_array(preg_last_error(), self::LIMITS, true)) {
            throw ExpressionException::invalid("'matches' ist für diesen Text zu aufwendig.");
        }

        return (int) $found;
    }
}
