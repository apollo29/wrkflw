<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Rest;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Rest\PayloadSchema;
use WorkflowEngine\Rest\RestSpecException;

/** Welche JSON Schemas ein Endpunkt annimmt (ADR 14). */
final class PayloadSchemaTest extends TestCase
{
    public function testAcceptsSupportedSchemaAndKeepsItsText(): void
    {
        $schema = PayloadSchema::fromJson('{"type":"object","properties":{"a":{"type":"string","maxLength":5},"b":{"$ref":"#/$defs/b"}},"$defs":{"b":{"type":"array","items":{"type":"integer"}}}}');

        self::assertSame('object', $schema->root()['type']);
        self::assertSame(['type' => 'array', 'items' => ['type' => 'integer']], $schema->resolve(['$ref' => '#/$defs/b']));
        self::assertJson($schema->json);
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function invalid(): iterable
    {
        yield 'kein JSON' => ['{type:', 'kein gültiges JSON'];
        yield 'Wurzel kein Objekt' => ['{"type":"array","items":{"type":"string"}}', 'Objekt'];
        yield 'oneOf' => ['{"type":"object","properties":{"a":{"oneOf":[{"type":"string"},{"type":"integer"}]}}}', 'oneOf'];
        yield 'externe Referenz' => ['{"type":"object","properties":{"a":{"$ref":"https://example.org/s.json"}}}', 'Referenz'];
        yield 'unbekannte Referenz' => ['{"type":"object","properties":{"a":{"$ref":"#/$defs/fehlt"}}}', 'Referenz'];
        yield 'ungültiges Schema' => ['{"type":"object","properties":{"a":{"type":"zahl"}}}', 'Schema'];
    }

    #[DataProvider('invalid')]
    public function testRejectsUnsupportedSchemas(string $json, string $hint): void
    {
        $this->expectException(RestSpecException::class);
        $this->expectExceptionMessage($hint);

        PayloadSchema::fromJson($json);
    }

    public function testListsRequiredFieldsWithoutMapping(): void
    {
        $schema = PayloadSchema::fromJson('{"type":"object","required":["a","b","c","d"],"properties":{"a":{"type":"string"},"b":{"type":"object","required":["x"],"properties":{"x":{"type":"string"}}},"c":{"type":"array","items":{"type":"string"}},"d":{"$ref":"#/$defs/d"},"e":{"type":"object","required":["y"],"properties":{"y":{"type":"string"}}}},"$defs":{"d":{"type":"object","required":["z"],"properties":{"z":{"type":"integer"}}}}}');

        self::assertSame(['a', 'b.x', 'c', 'd.z'], $schema->unmappedRequired(['a' => ' ', 'b' => ['x' => ''], 'c' => ['items' => []], 'd' => [], 'e' => []]));
        self::assertSame([], $schema->unmappedRequired(['a' => '{{a}}', 'b' => '{{objekt}}', 'c' => ['each' => '{{liste}}', 'item' => '{{item}}'], 'd' => ['z' => 3]]));
    }
}
