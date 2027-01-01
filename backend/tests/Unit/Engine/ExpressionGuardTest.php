<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ExpressionFunctionProviderInterface;
use WorkflowEngine\Engine\ExpressionLimits;
use WorkflowEngine\Engine\SymfonyExpressionEvaluator;
use WorkflowEngine\Exception\ExpressionException;

/** Was Ausdrücke dürfen: beim Prüfen und beim Auswerten dieselbe Regel. */
final class ExpressionGuardTest extends TestCase
{
    private const array CONTEXT = ['a' => 5, 'name' => 'Ina Muster', 'leer' => null, 'liste' => ['x', 'y'], 'tief' => ['b' => ['c' => 'ja']]];

    /**
     * @return iterable<string, array{string, mixed}>
     */
    public static function allowed(): iterable
    {
        $cases = [
            // Assistent im Editor
            "context['name'] == 'Ina Muster'" => true, "context['a'] != 5" => false, "context['a'] > 1" => true,
            "context['a'] < 1" => false, "context['a'] >= 5" => true, "context['a'] <= 4" => false,
            "context['a'] === 5" => true, "context['a'] !== 5" => false,
            'true' => true, 'null' => null,
            // Logik
            "context['a'] > 1 and not (context['a'] > 9)" => true, "!(context['a'] == 5) or false" => false,
            "context['a'] > 1 && true" => true, 'false || true' => true, 'true xor true' => false,
            // Rechnen
            '1 + 2 * 3 - 4 / 2' => 5, '7 % 4' => 3, '2 ** 3' => 8, '-5 + +3' => -2, 'days(1) + hours(1) + minutes(1)' => 90_060,
            '6 | 1' => 7, '6 & 2' => 2, '6 ^ 2' => 4, '1 << 3' => 8, '8 >> 2' => 2, '~1' => -2,
            // Text
            "'a' ~ 'b'" => 'ab', "context['name'] contains 'Mus'" => true, "context['name'] starts with 'Ina'" => true, "context['name'] ends with 'x'" => false,
            // Zugriff und Auswahl
            "context['tief']['b']['c']" => 'ja', "context['fehlt'] ?? 'nichts'" => 'nichts', "context['a'] > 1 ? 'ja' : 'nein'" => 'ja', "context['leer'] ?: 3" => 3,
            // Listen und Bereiche
            "context['a'] in [1, 5]" => true, "context['a'] not in [1, 5]" => false, "'x' in context['liste']" => true, "{'k': 7}['k']" => 7,
            "context['a'] in 1..5" => true, "context['a'] in 5..1" => true, '-1 in -3..-1' => true, '1000 in 1..1000' => true,
            // Muster
            "context['name'] matches '/^ina/i'" => 1, "context['name'] matches '/^x/'" => 0, "context['leer'] matches '/x/'" => 0,
            "context['a'] matches '/^[0-9]\$/'" => 1, "not (context['name'] matches '/x/') and context['a'] in 1..9" => true,
        ];
        foreach ($cases as $expression => $expected) {
            yield $expression => [$expression, $expected];
        }
    }

    #[DataProvider('allowed')]
    public function testAllowed(string $expression, mixed $expected): void
    {
        $e = new SymfonyExpressionEvaluator();

        $e->check($expression);

        self::assertSame($expected, $e->evaluateValue($expression, ['context' => self::CONTEXT]));
        self::assertSame($expected, $e->evaluateValue($expression, ['context' => self::CONTEXT]), 'auch beim zweiten Mal');
        self::assertSame((bool) $expected, (new SymfonyExpressionEvaluator())->evaluate($expression, ['context' => self::CONTEXT]), 'auch ohne Prüfung davor');
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function refused(): iterable
    {
        $fixed = 'feste ganze Zahl';
        $many = 'mehr als 1000 Werte';
        yield 'Bereich aus Daten' => ["1 in 1..context['a']", $fixed];
        yield 'Bereich aus Rechnung' => ['1 in 1..(2 * 3)', $fixed];
        yield 'Bereich mit Kommazahl' => ['1 in 1..2.5', $fixed];
        yield 'Bereich mit Text' => ["'b' in 'a'..'z'", $fixed];
        yield 'zu viele Werte' => ['1 in 1..1001', $many];
        yield 'zu viele Werte, rückwärts' => ['1 in 1000..0', $many];
        yield 'grösste Zahlen' => ['1 in -9223372036854775807..9223372036854775807', $many];
        yield 'mehrere Bereiche zusammen' => ['1 in 1..600 or 1 in 1..600', $many];
        yield 'verschachtelt' => ['1 in [1..400, [1..400, [1..400]]]', $many];
        yield 'im Hash' => ["{'a': 1..600, 'b': {'c': 1..600}}['a'] == 1", $many];
        yield 'in einer Funktion' => ['days(1..1001) > 1', $many];
        yield 'im Zugriff' => ['context[1..1001] == 1', $many];
        yield 'im Text eines Musters' => ["(1 in 1..1001) matches '/x/'", $many];
        yield 'im Zweig, der nicht gilt' => ['false ? 1..1001 : 1', $many];
        yield 'nach ??' => ["context['x'] ?? 1..1001", $many];
        yield 'lange Liste' => ['1 in [' . implode(',', array_fill(0, 1001, '1')) . ']', $many];
        yield 'Liste und Bereich zusammen' => ['1 in [' . implode(',', array_fill(0, 600, '1')) . '] or 1 in 1..600', $many];
        yield 'Muster aus Daten' => ["context['name'] matches context['a']", 'festes Muster'];
        yield 'zusammengesetztes Muster' => ["context['name'] matches '/a' ~ 'b/'", 'festes Muster'];
        yield 'zu langes Muster' => ["context['name'] matches '/" . str_repeat('a', 499) . "/'", 'länger als 500 Zeichen'];
        yield 'ungültiges Muster' => ["context['name'] matches '/(/'", "Muster von 'matches' ist ungültig"];
        yield 'Eigenschaft' => ['context.a == 1', 'Zugriff mit Punkt'];
        yield 'Methode' => ["context['a'].format('Y') == 1", 'Zugriff mit Punkt'];
        yield 'Methode mit ?.' => ["context['a']?.format('Y') == 1", 'Zugriff mit Punkt'];
        yield 'zu lang' => [str_repeat('ä', 4000) . '1', 'länger als 4000 Zeichen'];
    }

    #[DataProvider('refused')]
    public function testRefusedWhenCheckingAndWhenEvaluating(string $expression, string $reason): void
    {
        $e = new SymfonyExpressionEvaluator();
        foreach ([static fn () => $e->check($expression), static fn () => $e->evaluateValue($expression, ['context' => self::CONTEXT])] as $use) {
            try {
                $use();
                self::fail('Zugelassen.');
            } catch (ExpressionException $failure) {
                self::assertStringStartsWith('Ungültiger Ausdruck: ', $failure->getMessage());
                self::assertStringContainsString($reason, $failure->getMessage());
            }
        }
    }

    /** Neuere Versionen von Symfony begrenzen die Tiefe, ältere rechnen es aus; beides ist recht. */
    public function testDeepNestingIsRefusedOrEvaluated(): void
    {
        foreach ([str_repeat('(', 1999) . '1' . str_repeat(')', 1999), str_repeat('- ', 1999) . '1', str_repeat('1+', 1999) . '1', str_repeat('[', 999) . str_repeat(']', 999)] as $expression) {
            try {
                self::assertNotNull((new SymfonyExpressionEvaluator())->evaluateValue($expression, []));
            } catch (ExpressionException $e) {
                self::assertStringStartsWith('Ungültiger Ausdruck: ', $e->getMessage());
            }
        }
    }

    public function testTheLimitsCanBeSet(): void
    {
        $wide = new SymfonyExpressionEvaluator(limits: new ExpressionLimits(maxLength: 9000, maxValues: 3000, maxPatternLength: 900));
        $tight = new SymfonyExpressionEvaluator(limits: new ExpressionLimits(maxLength: 20, maxValues: 2, maxPatternLength: 3));

        self::assertTrue($wide->evaluate('2500 in 1..3000', []));
        self::assertFalse($wide->evaluate("'x' matches '/" . str_repeat('a', 600) . "/'", []));
        $wide->check(str_pad('1', 8999));
        foreach (['1 in 1..3', "'a' matches '/a/i'", str_pad('1', 21)] as $expression) {
            try {
                $tight->check($expression);
                self::fail($expression);
            } catch (ExpressionException) {
                self::addToAssertionCount(1);
            }
        }
    }

    public function testALimitMustBePositive(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        new ExpressionLimits(maxValues: 0);
    }

    public function testTheLimitOfPhpIsAnError(): void
    {
        $limit = ini_set('pcre.backtrack_limit', '10');
        try {
            (new SymfonyExpressionEvaluator())->evaluate("context['a'] matches '/a.*b .*[0-9]/'", ['context' => ['a' => 'ab und noch etwas mehr Text ohne Zahl']]);
            self::fail('Kein Fehler.');
        } catch (ExpressionException $e) {
            self::assertStringContainsString('zu aufwendig', $e->getMessage());
        } finally {
            ini_set('pcre.backtrack_limit', (string) $limit);
        }
    }

    public function testTheTextOfMatchesHasAMaximumLength(): void
    {
        $evaluate = static fn (int $length, ExpressionLimits $limits = new ExpressionLimits()): bool => (new SymfonyExpressionEvaluator(limits: $limits))
            ->evaluate("context['a'] matches '/^x/'", ['context' => ['a' => str_repeat('ä', $length)]]);

        self::assertFalse($evaluate(10_000));
        self::assertFalse($evaluate(10_001, new ExpressionLimits(maxTextLength: 10_001)));
        $this->expectExceptionObject(new ExpressionException("Der Text für 'matches' ist länger als 10000 Zeichen."));
        $evaluate(10_001);
    }

    public function testReleasedFunctionsTakeListsAndRanges(): void
    {
        $e = new SymfonyExpressionEvaluator(providers: [new class () implements ExpressionFunctionProviderInterface {
            public function functions(): array
            {
                return ['anzahl' => static fn (mixed $list): int => count((array) $list)];
            }
        }]);

        $e->check('anzahl(1..10) == 10');
        self::assertSame(10, $e->evaluateValue('anzahl(1..10)', []));
        self::assertSame(2, $e->evaluateValue("anzahl(context['liste'])", ['context' => self::CONTEXT]));
    }

    public function testManyDifferentExpressionsStayCorrect(): void
    {
        $e = new SymfonyExpressionEvaluator();
        for ($i = 0; $i < 450; ++$i) {
            self::assertSame($i + 1, $e->evaluateValue("{$i} + 1", []));
        }
        self::assertSame(1, $e->evaluateValue('0 + 1', []));
    }
}
