<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Persistence\Schema\TableNames;

final class TableNamesTest extends TestCase
{
    public function testTheDefaultPrefixIsWf(): void
    {
        self::assertSame('wf_', (new TableNames())->prefix);
        self::assertSame('wf_instance', (new TableNames())->of('wf_instance'));
    }

    public function testAnotherPrefixReplacesTheDefault(): void
    {
        self::assertSame('coach_wf_instance', (new TableNames('coach_wf_'))->of('wf_instance'));
        self::assertSame('coach_instance as i', (new TableNames('coach_'))->of('wf_instance as i'));
    }

    /** @return iterable<string, array{string}> */
    public static function invalid(): iterable
    {
        yield 'leer' => [''];
        yield 'Bindestrich' => ['my-app_'];
        yield 'Ziffer am Anfang' => ['1wf_'];
        yield 'Punkt (Schema)' => ['app.wf_'];
        yield 'Anführungszeichen' => ['wf`_'];
        yield 'Zeilenende' => ["wf_\n"];
        yield 'zu lang' => [str_repeat('a', 33)];
    }

    #[DataProvider('invalid')]
    public function testAnInvalidPrefixIsRejected(string $prefix): void
    {
        $this->expectException(WorkflowException::class);
        new TableNames($prefix);
    }

    public function testOnlyTablesOfTheEngineHaveAName(): void
    {
        $this->expectException(\LogicException::class);
        (new TableNames())->of('users');
    }
}
