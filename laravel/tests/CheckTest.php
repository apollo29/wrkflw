<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Facades\Artisan;
use WorkflowEngine\Contracts\DefinitionRepositoryInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Exception\ExpressionException;

/** `php artisan wrkflw:check` und die Grenzen für Ausdrücke aus der Konfiguration. */
final class CheckTest extends TestCase
{
    public function testItListsExpressionsThatAreNotAllowed(): void
    {
        self::assertStringContainsString('Alle Ausdrücke sind zulässig.', $this->artisanOk('wrkflw:check'));

        $this->saveWith('1 in 1..2000');

        self::assertSame(1, Artisan::call('wrkflw:check'));
        self::assertStringContainsString('gross, Version 1 (aktiv, 0 laufend)', Artisan::output());
        self::assertSame(2, Artisan::call('wrkflw:check --prefix=fehlt_'));
    }

    public function testTheLimitsComeFromTheConfiguration(): void
    {
        $this->saveWith('1 in 1..2000');
        $this->app?->make(Repository::class)->set('wrkflw.expressions.max_values', 2000);
        $this->app?->forgetScopedInstances();

        self::assertStringContainsString('Alle Ausdrücke sind zulässig.', $this->artisanOk('wrkflw:check'));
    }

    public function testTheLengthOfTheTextComesFromTheConfiguration(): void
    {
        $this->app?->make(Repository::class)->set('wrkflw.expressions.max_text_length', 3);
        $this->app?->forgetScopedInstances();
        $expressions = $this->app?->make(ExpressionEvaluatorInterface::class);

        self::assertTrue($expressions?->evaluate("context['a'] matches '/a/'", ['context' => ['a' => 'abc']]));
        $this->expectException(ExpressionException::class);
        $expressions->evaluate("context['a'] matches '/a/'", ['context' => ['a' => 'abcd']]);
    }

    private function saveWith(string $when): void
    {
        $this->app?->make(DefinitionRepositoryInterface::class)->save(DefinitionParser::fromArray([
            'id' => 'gross', 'startStep' => 'a', 'steps' => ['a' => ['transitions' => [['to' => 'b', 'when' => $when]]], 'b' => []],
        ]), DefinitionStatus::Active);
    }
}
