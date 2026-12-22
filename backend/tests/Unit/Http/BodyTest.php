<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Factory\StreamFactory;
use WorkflowEngine\Tests\Support\ApiHarness;

/** Der Slim-Adapter meldet einen unlesbaren Body, statt ihn als leer durchzureichen (#88). */
final class BodyTest extends TestCase
{
    /**
     * @return iterable<string, array{string, string, int}>
     */
    public static function bodies(): iterable
    {
        yield 'Objekt' => ['{"name":"Info","body":"Hallo"}', 'application/json', 201];
        yield 'leer' => ['', 'application/json', 201];
        yield 'leer ohne Typ' => ['', '', 201];
        yield 'abgeschnitten' => ['{"name":"Geheim', 'application/json', 422];
        yield 'Liste' => ['["Geheim"]', 'application/json', 422];
        yield 'Formular' => ['name=Geheim', 'application/x-www-form-urlencoded', 422];
        yield 'ohne Typ' => ['{"name":"Geheim"}', '', 422];
        yield 'XML' => ['<name>Geheim</name>', 'application/xml', 422];
    }

    #[DataProvider('bodies')]
    public function testRawBody(string $raw, string $type, int $status): void
    {
        $api = new ApiHarness();
        $request = (new ServerRequestFactory())->createServerRequest('POST', '/templates/info')
            ->withHeader('X-Test-User', 'admin')
            ->withBody((new StreamFactory())->createStream($raw));
        $response = $api->app->handle($type === '' ? $request : $request->withHeader('Content-Type', $type));

        self::assertSame($status, $response->getStatusCode());
        self::assertSame($status === 201, $api->h->templates->findTemplate('info') !== null);
        if ($status === 422) {
            self::assertSame('validation_error', ApiHarness::at($response, 'error.code'));
            self::assertStringNotContainsString('Geheim', (string) $response->getBody());
        }
    }

    /** PHP liest multipart selbst; im rohen Body steht dann nichts. */
    public function testMultipart(): void
    {
        $request = (new ServerRequestFactory())->createServerRequest('POST', '/templates/info')
            ->withHeader('X-Test-User', 'admin')
            ->withHeader('Content-Type', 'multipart/form-data; boundary=x')
            ->withParsedBody(['name' => 'Info']);

        self::assertSame(422, (new ApiHarness())->app->handle($request)->getStatusCode());
    }
}
