<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use Slim\Psr7\Factory\ServerRequestFactory;
use Slim\Psr7\Factory\StreamFactory;
use Slim\Psr7\UploadedFile;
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
        yield 'ähnlicher Typ' => ['{"name":"Geheim"}', 'application/jsonx', 422];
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

    /** Hat der Host den Body schon gelesen, gilt sein Ergebnis, auch bei einem Format, das die Engine nicht kennt. */
    #[DataProvider('parsedBodies')]
    public function testBodyReadByTheHost(string $raw, string $type, mixed $parsed, int $status): void
    {
        $api = new ApiHarness();
        $request = (new ServerRequestFactory())->createServerRequest('POST', '/templates/info')
            ->withHeader('X-Test-User', 'admin')
            ->withHeader('Content-Type', $type)
            ->withBody((new StreamFactory())->createStream($raw));
        self::assertTrue(is_array($parsed) || is_object($parsed));
        $response = $api->app->handle($request->withParsedBody($parsed));

        self::assertSame($status, $response->getStatusCode());
        self::assertSame($status === 201 ? 'Vom Host' : null, $api->h->templates->findTemplate('info')?->name);
        if (is_object($parsed)) {
            // Am Content-Type liegt es nicht.
            self::assertSame('Der Body ist kein gültiges JSON-Objekt.', ApiHarness::at($response, 'error.message'));
        }
    }

    /**
     * @return iterable<string, array{string, string, mixed, int}>
     */
    public static function parsedBodies(): iterable
    {
        yield 'eigenes Format' => ['binär', 'application/msgpack', ['name' => 'Vom Host', 'body' => 'x'], 201];
        yield 'roher Body schon gelesen' => ['', 'application/json', ['name' => 'Vom Host', 'body' => 'x'], 201];
        yield 'Objekt statt Array' => ['', 'application/json', (object) ['name' => 'Vom Host'], 422];
        yield 'Formular' => ['name=x', 'application/x-www-form-urlencoded', ['name' => 'Vom Host'], 422];
    }

    public function testOnlyAFile(): void
    {
        $file = new UploadedFile((new StreamFactory())->createStream('x'), 'a.pdf', 'application/pdf', 1);
        $request = (new ServerRequestFactory())->createServerRequest('POST', '/templates/info')
            ->withHeader('X-Test-User', 'admin')
            ->withHeader('Content-Type', 'multipart/form-data; boundary=x')
            ->withUploadedFiles(['f' => $file]);

        self::assertSame(422, (new ApiHarness())->app->handle($request)->getStatusCode());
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
