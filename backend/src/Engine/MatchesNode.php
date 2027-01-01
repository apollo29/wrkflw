<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Symfony\Component\ExpressionLanguage\Node\Node;

/**
 * `matches` mit festem, schon geprüftem Muster. Kommt PHP beim Vergleichen an seine Grenze, ist das ein
 * Fehler und nicht «trifft nicht zu».
 *
 * @internal
 */
final class MatchesNode extends Node
{
    private const array LIMITS = [PREG_BACKTRACK_LIMIT_ERROR, PREG_RECURSION_LIMIT_ERROR, PREG_JIT_STACKLIMIT_ERROR];

    public function __construct(Node $left, private readonly string $pattern)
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

        $found = preg_match($this->pattern, (string) $text);
        if ($found === false && in_array(preg_last_error(), self::LIMITS, true)) {
            throw new \RuntimeException("'matches' ist für diesen Text zu aufwendig.");
        }

        return (int) $found;
    }
}
