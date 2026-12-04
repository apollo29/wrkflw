<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Rest;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\PayloadInvalidException;
use WorkflowEngine\Rest\PayloadBuilder;
use WorkflowEngine\Rest\PayloadSchema;

/**
 * Payload eines API-Aufrufs aus Schema und Zuordnung (ADR 14): verschachtelt, Typen,
 * leere optionale Teile weglassen, Arrays fest oder aus einer Liste, Prüfung ohne Werte.
 */
final class PayloadBuilderTest extends TestCase
{
    private const string SCHEMA = <<<'JSON'
        {
          "type": "object",
          "required": ["name", "email"],
          "properties": {
            "name": {"type": "string"},
            "email": {"type": "string", "format": "email"},
            "alter": {"type": "integer"},
            "aktiv": {"type": "boolean"},
            "betrag": {"type": "number"},
            "notiz": {"type": "string"},
            "adresse": {
              "type": "object",
              "required": ["strasse"],
              "properties": {"strasse": {"type": "string"}, "ort": {"type": "string"}, "plz": {"type": "string"}}
            },
            "telefone": {
              "type": "array",
              "items": {"type": "object", "properties": {"art": {"type": "string"}, "nummer": {"type": "string"}}}
            },
            "tags": {"type": "array", "items": {"type": "string"}},
            "kontakt": {"$ref": "#/$defs/kontakt"}
          },
          "$defs": {"kontakt": {"type": "object", "properties": {"mail": {"type": "string"}}}}
        }
        JSON;

    /** @var array<string, mixed> */
    private const array BASE = ['name' => '{{name}}', 'email' => '{{mail}}'];

    /** @var array<string, mixed> */
    private const array CONTEXT = ['name' => 'Anna', 'mail' => 'anna@example.org'];

    /**
     * @param array<string, mixed> $mapping
     * @param array<string, mixed> $context
     */
    private static function json(array $mapping, array $context = [], ?string $schema = null): string
    {
        $payload = (new PayloadBuilder())->build(PayloadSchema::fromJson($schema ?? self::SCHEMA), $mapping, $context + self::CONTEXT);

        return json_encode($payload, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }

    public function testMapsNestedFieldsAndConvertsToSchemaTypes(): void
    {
        $json = self::json(self::BASE + [
            'alter' => '{{alter}}',
            'aktiv' => '{{aktiv}}',
            'betrag' => '{{betrag}}',
            'adresse' => ['ort' => '{{ort}}', 'strasse' => '{{strasse}}'],
        ], ['alter' => '42', 'aktiv' => 'ja', 'betrag' => '12.5', 'ort' => 'Bern', 'strasse' => 'Weg 1']);

        self::assertSame('{"name":"Anna","email":"anna@example.org","alter":42,"aktiv":true,"betrag":12.5,"adresse":{"strasse":"Weg 1","ort":"Bern"}}', $json);
    }

    public function testOmitsEmptyOptionalFieldsAndEmptyOptionalObjects(): void
    {
        $json = self::json(self::BASE + [
            'notiz' => '{{fehlt}}',
            'alter' => '{{leer}}',
            'adresse' => ['strasse' => '{{fehlt}}', 'plz' => '  '],
            'kontakt' => ['mail' => '{{fehlt}}'],
        ], ['leer' => null]);

        self::assertSame('{"name":"Anna","email":"anna@example.org"}', $json);
    }

    public function testKeepsFalseAndZero(): void
    {
        $json = self::json(self::BASE + ['aktiv' => '{{f}}', 'alter' => '{{null}}', 'betrag' => '0'], ['f' => false, 'null' => 0]);

        self::assertSame('{"name":"Anna","email":"anna@example.org","alter":0,"aktiv":false,"betrag":0}', $json);
    }

    public function testTextWithPlaceholdersAndLiterals(): void
    {
        $json = self::json(['name' => 'Frau {{name}}', 'email' => '{{mail}}', 'aktiv' => true, 'alter' => 7, 'tags' => ['value' => []]]);

        self::assertSame('{"name":"Frau Anna","email":"anna@example.org","alter":7,"aktiv":true,"tags":[]}', $json);
    }

    public function testFixedArrayEntriesDropEmptyEntries(): void
    {
        $json = self::json(self::BASE + [
            'telefone' => ['items' => [
                ['art' => 'mobil', 'nummer' => '{{mobil}}'],
                ['art' => '{{fehlt}}', 'nummer' => '{{fehlt}}'],
            ]],
            'tags' => ['items' => ['a', '{{fehlt}}']],
        ], ['mobil' => '079 000 00 00']);

        self::assertSame('{"name":"Anna","email":"anna@example.org","telefone":[{"art":"mobil","nummer":"079 000 00 00"}],"tags":["a"]}', $json);
    }

    public function testArrayFromListVariable(): void
    {
        $mapping = self::BASE + ['telefone' => ['each' => '{{nummern}}', 'item' => ['art' => '{{item.typ}}', 'nummer' => '{{item.nr}}']]];

        $json = self::json($mapping, ['nummern' => [['typ' => 'mobil', 'nr' => '079'], ['typ' => '', 'nr' => null], ['typ' => 'fest', 'nr' => '031']]]);
        self::assertSame('{"name":"Anna","email":"anna@example.org","telefone":[{"art":"mobil","nummer":"079"},{"art":"fest","nummer":"031"}]}', $json);

        self::assertSame('{"name":"Anna","email":"anna@example.org"}', self::json($mapping, ['nummern' => []]));
        self::assertSame('{"name":"Anna","email":"anna@example.org"}', self::json($mapping));
    }

    public function testListOfScalarsFromListVariable(): void
    {
        $json = self::json(self::BASE + ['tags' => ['each' => '{{liste}}', 'item' => '#{{item}}']], ['liste' => ['a', 'b']]);

        self::assertSame('{"name":"Anna","email":"anna@example.org","tags":["#a","#b"]}', $json);
    }

    public function testWholeVariableForArraysAndObjects(): void
    {
        $json = self::json(self::BASE + ['tags' => '{{tags}}', 'kontakt' => '{{k}}'], ['tags' => ['x', 'y'], 'k' => ['mail' => 'k@example.org']]);

        self::assertSame('{"name":"Anna","email":"anna@example.org","tags":["x","y"],"kontakt":{"mail":"k@example.org"}}', $json);
    }

    public function testFollowsInternalReferences(): void
    {
        $json = self::json(self::BASE + ['kontakt' => ['mail' => '{{mail}}']]);

        self::assertSame('{"name":"Anna","email":"anna@example.org","kontakt":{"mail":"anna@example.org"}}', $json);
    }

    public function testIgnoresFieldsTheSchemaDoesNotKnow(): void
    {
        self::assertSame('{"name":"Anna","email":"anna@example.org"}', self::json(self::BASE + ['unbekannt' => 'x']));
    }

    public function testRequiredContainersStayEvenWhenEmpty(): void
    {
        $schema = '{"type":"object","required":["meta","liste"],"properties":{"meta":{"type":"object","properties":{"a":{"type":"string"}}},"liste":{"type":"array","items":{"type":"string"}}}}';

        self::assertSame('{"meta":{},"liste":[]}', self::json(['meta' => ['a' => '{{fehlt}}'], 'liste' => ['items' => ['{{fehlt}}']]], [], $schema));
    }

    public function testMissingRequiredValueFailsWithoutRevealingValues(): void
    {
        try {
            self::json(['name' => '{{name}}', 'email' => '{{fehlt}}', 'adresse' => ['ort' => 'Bern']], ['name' => 'Anna-Geheim']);
            self::fail('Erwartet: PayloadInvalidException');
        } catch (PayloadInvalidException $e) {
            $paths = array_column($e->errors, 'rule', 'path');
            self::assertSame('required', $paths['email'] ?? null);
            self::assertSame('required', $paths['adresse.strasse'] ?? null);
            self::assertStringNotContainsString('Anna-Geheim', $e->getMessage());
            self::assertStringNotContainsString('Bern', $e->getMessage());
        }
    }

    public function testWrongTypeFailsWithoutRevealingValues(): void
    {
        try {
            self::json(['name' => '{{name}}', 'email' => 'keine-mail', 'alter' => '{{alter}}'], ['alter' => 'zweiundvierzig']);
            self::fail('Erwartet: PayloadInvalidException');
        } catch (PayloadInvalidException $e) {
            $paths = array_column($e->errors, 'rule', 'path');
            self::assertSame('type', $paths['alter'] ?? null);
            self::assertSame('format', $paths['email'] ?? null);
            self::assertStringNotContainsString('zweiundvierzig', $e->getMessage());
            self::assertStringNotContainsString('keine-mail', $e->getMessage());
        }
    }
}
