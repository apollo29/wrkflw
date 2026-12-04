<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Rest;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Rest\RestEndpoint;
use WorkflowEngine\Rest\RestSpecException;
use WorkflowEngine\Tests\Support\RestFixtures;

/** Endpunkte für den Schritt «API-Aufruf» (ADR 14). */
final class RestEndpointTest extends TestCase
{
    public function testBuildsUrlWithEncodedPathParamsAndQuery(): void
    {
        $endpoint = RestFixtures::endpoint();

        self::assertSame(['kundeId'], $endpoint->pathParams());
        self::assertSame(
            'https://api.example.org/v1/kunden/K%2F1%3Fx%3D1/kontakte?quelle=workflow&tag=a%20b',
            $endpoint->url('https://api.example.org/v1/', ['kundeId' => 'K/1?x=1'], ['quelle' => 'workflow', 'tag' => 'a b']),
        );
    }

    public function testRoundTripKeepsSchemaTextAndResponseFields(): void
    {
        $data = RestFixtures::endpoint()->toArray();
        $copy = RestEndpoint::fromArray($data);

        self::assertSame($data, $copy->toArray());
        self::assertSame('POST', $data['method']);
        self::assertIsString($data['requestSchema']);
        self::assertSame([['name' => 'id', 'path' => 'data.id'], ['name' => 'erster', 'path' => 'data.telefone.0.nummer']], $data['responseFields']);
    }

    public function testSchemaIsOptionalAndOnlyAllowedWithABody(): void
    {
        self::assertNull(RestEndpoint::fromArray(['name' => 'kunde_laden', 'connection' => 'antrag-api', 'method' => 'get', 'path' => '/kunden/{id}', 'requestSchema' => ''])->schema);

        $this->expectException(RestSpecException::class);
        $this->expectExceptionMessage('nur bei POST, PUT und PATCH');
        RestFixtures::endpoint('GET');
    }

    public function testRejectsAbsolutePaths(): void
    {
        $this->expectException(RestSpecException::class);
        RestEndpoint::fromArray(['name' => 'x', 'connection' => 'antrag-api', 'method' => 'POST', 'path' => 'https://evil.example/x']);
    }

    public function testRejectsDuplicateOrInvalidResponseFields(): void
    {
        $this->expectException(RestSpecException::class);
        $this->expectExceptionMessage('doppelt');
        RestEndpoint::fromArray(['name' => 'x', 'connection' => 'antrag-api', 'path' => '/x', 'responseFields' => [['name' => 'id'], ['name' => 'id', 'path' => 'data.id']]]);
    }
}
