<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Action;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\Attributes\RunInSeparateProcess;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Action\EmailAddresses;
use WorkflowEngine\Exception\WorkflowException;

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

    // Eigener Prozess: Schon mit JIT übersetzte Ausdrücke stossen nicht an die Grenze.
    #[RunInSeparateProcess]
    public function testAFailingSearchNeverLetsTheMailThrough(): void
    {
        $jit = ini_set('pcre.jit', '0');
        $limit = ini_set('pcre.backtrack_limit', '1');
        try {
            $this->expectException(WorkflowException::class);
            EmailAddresses::check('<a title="t" href="javascript:x">x</a>');
        } finally {
            ini_set('pcre.jit', (string) $jit);
            ini_set('pcre.backtrack_limit', (string) $limit);
        }
    }

    public function testInvalidUtf8IsKept(): void
    {
        self::assertSame("\xFF<a href=\"#\">\xFE</a>", EmailAddresses::check("\xFF<a href=\"javascript:\xFD\">\xFE</a>"));
    }

    /** Werte aus Platzhaltern: Nur echte Adress-Attribute ändern sich, der Rest bleibt byteweise gleich. */
    public function testOnlyRealAddressAttributesChange(): void
    {
        $parts = ['"', "'", ' ', '=', '>', '<', '/', '<a ', '-->', 'href=', 'src=a:b', ' onerror=x', 'javascript:', '&quot;', '&#58;', "\n", "\xFF", 'ä', 'x'];
        mt_srand(20261222);
        $value = static function () use ($parts): string {
            $text = '';
            for ($i = mt_rand(1, 12); $i > 0; $i--) {
                $text .= $parts[array_rand($parts)];
            }

            return htmlspecialchars($text, \ENT_QUOTES | \ENT_SUBSTITUTE | \ENT_HTML5, 'UTF-8');
        };
        for ($n = 0; $n < 5_000; $n++) {
            [$a, $b, $c, $d] = [$value(), $value(), $value(), $value()];
            $mail = static fn (string $address): string => "<p title='{$a}'>{$b}</p><img alt=\"{$c}\" src=\"https://a.example/{$d}\">"
                . "<a title=\"{$d}\" href=\"{$address}\" class='{$a}'>{$c}</a>";

            self::assertSame($mail('https://a.example/' . $b), EmailAddresses::check($mail('https://a.example/' . $b)));
            self::assertSame($mail('#'), EmailAddresses::check($mail('javascript:x')));
        }
    }

    public function testALongTextStaysFast(): void
    {
        $start = hrtime(true);
        EmailAddresses::check('<a title="' . str_repeat('/href=', 40_000) . '" href="x:y">' . str_repeat('<a b="', 40_000));

        self::assertLessThan(1.0, (hrtime(true) - $start) / 1e9);
    }
}
