<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Symfony\Component\ExpressionLanguage\Node\ArgumentsNode;
use Symfony\Component\ExpressionLanguage\Node\ArrayNode;
use Symfony\Component\ExpressionLanguage\Node\BinaryNode;
use Symfony\Component\ExpressionLanguage\Node\ConditionalNode;
use Symfony\Component\ExpressionLanguage\Node\ConstantNode;
use Symfony\Component\ExpressionLanguage\Node\FunctionNode;
use Symfony\Component\ExpressionLanguage\Node\GetAttrNode;
use Symfony\Component\ExpressionLanguage\Node\NameNode;
use Symfony\Component\ExpressionLanguage\Node\Node;
use Symfony\Component\ExpressionLanguage\Node\NullCoalescedNameNode;
use Symfony\Component\ExpressionLanguage\Node\NullCoalesceNode;
use Symfony\Component\ExpressionLanguage\Node\UnaryNode;
use WorkflowEngine\Exception\ExpressionException;

/**
 * Lässt in Ausdrücken nur zu, was hier steht, beim Prüfen und beim Auswerten gleich. Was eine neue Version
 * von Symfony dazubringt, gilt erst, wenn es hier ergänzt ist. Freigegebene Funktionen verantwortet die Host-App.
 *
 * @internal
 */
final class ExpressionGuard
{
    private const array BINARY = [
        '==', '===', '!=', '!==', '<', '>', '<=', '>=',
        'and', '&&', 'or', '||', 'xor',
        '+', '-', '*', '/', '%', '**', '~',
        'in', 'not in', 'contains', 'starts with', 'ends with',
        '|', '^', '&', '<<', '>>',
    ];

    private const array UNARY = ['not', '!', '-', '+', '~'];

    /** `Node` selbst fasst nur die Angaben einer Funktion zusammen. */
    private const array NODES = [
        Node::class,
        ArgumentsNode::class, ArrayNode::class, ConditionalNode::class, ConstantNode::class, FunctionNode::class,
        NameNode::class, NullCoalesceNode::class, NullCoalescedNameNode::class, MatchesNode::class,
    ];

    private float $values = 0;

    private function __construct(private readonly ExpressionLimits $limits)
    {
    }

    /** @throws ExpressionException */
    public static function length(string $expression, ExpressionLimits $limits): void
    {
        if (mb_strlen($expression) > $limits->maxLength) {
            throw self::refused("länger als {$limits->maxLength} Zeichen");
        }
    }

    /**
     * Prüft den Baum und setzt für `matches` einen {@see MatchesNode} ein.
     *
     * @throws ExpressionException
     */
    public static function nodes(Node $root, ExpressionLimits $limits): Node
    {
        return (new self($limits))->visit($root);
    }

    private function visit(Node $node): Node
    {
        if ($node instanceof BinaryNode) {
            $operator = $node->attributes['operator'] ?? null;
            if ($operator === '..') {
                $this->count($this->rangeSize($node));
            } elseif ($operator === 'matches') {
                $node = new MatchesNode(self::child($node, 'left'), $this->pattern(self::child($node, 'right')), $this->limits->maxTextLength);
            } elseif (!in_array($operator, self::BINARY, true)) {
                throw self::unknown($operator);
            }
        } elseif ($node instanceof UnaryNode) {
            if (!in_array($node->attributes['operator'] ?? null, self::UNARY, true)) {
                throw self::unknown($node->attributes['operator'] ?? null);
            }
        } elseif ($node instanceof GetAttrNode) {
            if (($node->attributes['type'] ?? null) !== GetAttrNode::ARRAY_CALL) {
                throw self::refused("der Zugriff mit Punkt ist nicht erlaubt, nur mit Klammern wie context['feld']");
            }
        } elseif (!in_array($node::class, self::NODES, true)) {
            throw self::refused('er enthält etwas, das hier nicht erlaubt ist');
        } elseif ($node::class === ArrayNode::class) {
            $this->count(intdiv(count($node->nodes), 2)); // je Eintrag Schlüssel und Wert
        }

        foreach ($node->nodes as $name => $child) {
            if ($child instanceof Node) {
                $node->nodes[$name] = $this->visit($child);
            }
        }

        return $node;
    }

    private function count(float $more): void
    {
        $this->values += $more;
        if ($this->values > $this->limits->maxValues) {
            throw self::refused("mehr als {$this->limits->maxValues} Werte in Listen und Bereichen");
        }
    }

    private function rangeSize(Node $node): float
    {
        $from = self::integer(self::child($node, 'left'));
        $to = self::integer(self::child($node, 'right'));
        if ($from === null || $to === null) {
            throw self::refused("'..' braucht auf beiden Seiten eine feste ganze Zahl, etwa 1..5");
        }

        return abs((float) $to - (float) $from) + 1;
    }

    private static function integer(Node $node): ?int
    {
        $sign = 1;
        if ($node instanceof UnaryNode && ($node->attributes['operator'] ?? null) === '-') {
            $sign = -1;
            $node = self::child($node, 'node');
        }
        $value = $node instanceof ConstantNode ? $node->attributes['value'] ?? null : null;

        return is_int($value) ? $sign * $value : null;
    }

    private function pattern(Node $node): string
    {
        $pattern = $node instanceof ConstantNode ? $node->attributes['value'] ?? null : null;
        if (!is_string($pattern)) {
            throw self::refused("'matches' braucht ein festes Muster, etwa '/^[A-Z]+$/'");
        }
        if (mb_strlen($pattern) > $this->limits->maxPatternLength) {
            throw self::refused("das Muster von 'matches' ist länger als {$this->limits->maxPatternLength} Zeichen");
        }
        set_error_handler(static fn (): bool => true);
        try {
            $valid = preg_match($pattern, '') !== false;
        } finally {
            restore_error_handler();
        }

        return $valid ? $pattern : throw self::refused("das Muster von 'matches' ist ungültig");
    }

    private static function child(Node $node, string $name): Node
    {
        $child = $node->nodes[$name] ?? null;

        return $child instanceof Node ? $child : throw new \LogicException("Knoten '{$name}' fehlt.");
    }

    private static function unknown(mixed $operator): ExpressionException
    {
        return self::refused("den Operator '" . (is_string($operator) ? $operator : '?') . "' gibt es hier nicht");
    }

    private static function refused(string $reason): ExpressionException
    {
        return ExpressionException::invalid("Ungültiger Ausdruck: {$reason}.");
    }
}
