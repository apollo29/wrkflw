<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Action;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Action\EmailAddresses;

/** Dieselben Fälle prüft der Editor im Quelltext-Modus (`email-addresses.spec.ts`). */
final class EmailAddressesTest extends TestCase
{
    /**
     * @return iterable<string, array{string, string}>
     */
    public static function examples(): iterable
    {
        $json = (string) file_get_contents(dirname(__DIR__, 4) . '/docs/schema/email-addresses.examples.json');
        /** @var list<array{name: string, html: string, expected: string}> $examples */
        $examples = json_decode($json, true, 512, \JSON_THROW_ON_ERROR);
        foreach ($examples as $example) {
            yield $example['name'] => [$example['html'], $example['expected']];
        }
    }

    #[DataProvider('examples')]
    public function testExamples(string $html, string $expected): void
    {
        self::assertSame($expected, EmailAddresses::check($html));
        self::assertSame($expected, EmailAddresses::check($expected));
    }

    public function testInvalidUtf8IsKept(): void
    {
        self::assertSame("\xFF<a href=\"#\">\xFE</a>", EmailAddresses::check("\xFF<a href=\"javascript:\xFD\">\xFE</a>"));
    }

    public function testALongTextStaysFast(): void
    {
        $start = hrtime(true);
        EmailAddresses::check('<a title="' . str_repeat('/href=', 40_000) . '" href="x:y">' . str_repeat('<a b="', 40_000));

        self::assertLessThan(1.0, (hrtime(true) - $start) / 1e9);
    }
}
