<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Contracts\ContentCipherInterface;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Persistence\SealedContent;
use WorkflowEngine\Tests\Support\SodiumContentCipher;

/** Format der verschlüsselten Spalten und Umgang mit einem fehlerhaften Port (ADR 22). */
final class SealedContentTest extends TestCase
{
    public function testOnlySearchableKeysStayReadable(): void
    {
        $content = new SealedContent(new SodiumContentCipher());
        $json = $content->json(['actorId' => 'lea', 'message' => 'geheim'], ['actorId'], 'Test');

        self::assertMatchesRegularExpression('~^\{"__sealed":"wf-sealed:1:[^"]+","actorId":"lea"\}$~', $json);
        self::assertSame(['message' => 'geheim', 'actorId' => 'lea'], $content->openJson(['c' => $json], 'c', 'Test'));
    }

    public function testNothingToHideStaysAsItIs(): void
    {
        $content = new SealedContent(new SodiumContentCipher());

        self::assertSame('{}', $content->json([], ['actorId'], 'Test'));
        self::assertSame('{"actorId":"lea"}', $content->json(['actorId' => 'lea'], ['actorId'], 'Test'));
        self::assertNull($content->text(null, 'Test'));
        self::assertSame('', $content->text('', 'Test'));
        self::assertSame([], $content->openJson(['c' => null], 'c', 'Test'));
        self::assertNull($content->openText(['c' => null], 'c', 'Test'));
    }

    public function testWithoutThePortNothingChanges(): void
    {
        $content = new SealedContent(null);

        self::assertSame('{"a":"ä","b":[]}', $content->json(['a' => 'ä', 'b' => []], [], 'Test'));
        self::assertSame(str_repeat('x', 50), $content->text(str_repeat('x', 50), 'Test', 10));
    }

    /**
     * @return iterable<string, array{\Closure(string): string}>
     */
    public static function brokenCiphers(): iterable
    {
        yield 'wirft und nennt den Wert' => [static fn (string $text): string => throw new \RuntimeException("Kaputt: {$text}")];
        yield 'liefert Binärdaten' => [static fn (string $text): string => "\xff\x00{$text}"];
    }

    /**
     * @param \Closure(string): string $broken
     */
    #[DataProvider('brokenCiphers')]
    public function testAFailureNamesThePlaceNotTheValue(\Closure $broken): void
    {
        $content = new SealedContent(new readonly class ($broken) implements ContentCipherInterface {
            /** @param \Closure(string): string $work */
            public function __construct(private \Closure $work)
            {
            }

            public function seal(string $plaintext): string
            {
                return ($this->work)($plaintext);
            }

            public function open(string $sealed): string
            {
                return ($this->work)($sealed);
            }
        });
        $calls = [
            static fn () => $content->text('geheim', 'Freigabe 7'),
            static fn () => $content->json(['a' => 'geheim'], [], 'Freigabe 7'),
            static fn () => $content->openJson(['c' => '{"__sealed":"wf-sealed:1:geheim"}'], 'c', 'Freigabe 7'),
        ];
        foreach ($calls as $call) {
            try {
                $call();
                self::fail('Ausnahme erwartet.');
            } catch (ContentCipherException $e) {
                self::assertStringContainsString('Freigabe 7', $e->getMessage());
                self::assertStringNotContainsString('geheim', $e->getMessage());
                self::assertNull($e->getPrevious());
            }
        }
    }

    public function testAFormatOfALaterVersionIsNotTakenForText(): void
    {
        $this->expectException(ContentCipherException::class);
        (new SealedContent(new SodiumContentCipher()))->openText(['c' => 'wf-sealed:2:abc'], 'c', 'Test');
    }
}
