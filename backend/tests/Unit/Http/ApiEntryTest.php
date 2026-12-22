<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/** Einstieg `api/index.php`: Was die Bootstrap-Datei liefert, gilt; Unbekanntes scheitert laut. */
final class ApiEntryTest extends TestCase
{
    /** Lässt alles ausser dem Zugriff gleich; `%s` ist der Name des Interface. */
    private const string RESOLVER = 'new class () implements %s {
        public function resolve(\Psr\Http\Message\ServerRequestInterface $request): ?\WorkflowEngine\Api\Access
        {
            return null; // niemand ist angemeldet
        }
    }';

    /** @return iterable<string, array{string}> */
    public static function resolvers(): iterable
    {
        yield 'Name aus 4.0' => ['\WorkflowEngine\Http\AccessResolverInterface'];
        yield 'Name aus 3.x' => ['\WorkflowEngine\Contracts\AccessResolverInterface'];
    }

    #[DataProvider('resolvers')]
    public function testTheResolverOfTheHostWins(string $interface): void
    {
        $resolver = sprintf(self::RESOLVER, $interface);

        self::assertSame('unauthorized', $this->code("[\$services, {$resolver}]", ['WF_API_OPEN' => '1']));
        self::assertSame('unauthorized', $this->code("[\$services, {$resolver}]", ['WF_API_KEY' => 'k']));
    }

    /** @return iterable<string, array{string}> */
    public static function invalid(): iterable
    {
        yield 'kein Resolver' => ['[$services, new \stdClass()]'];
        yield 'Klassenname statt Objekt' => ['[$services, \WorkflowEngine\Http\OpenAccessResolver::class]'];
        yield 'null' => ['[$services, null]'];
        yield 'fehlt' => ['[$services]'];
        yield 'unter einem Namen' => ['[$services, "access" => new \WorkflowEngine\Http\OpenAccessResolver()]'];
        yield 'zu viel' => ['[$services, new \WorkflowEngine\Http\OpenAccessResolver(), 1]'];
        yield 'ohne ApiServices' => ['[1, new \WorkflowEngine\Http\OpenAccessResolver()]'];
    }

    #[DataProvider('invalid')]
    public function testAnInvalidResolverNeverFallsBack(string $result): void
    {
        self::assertSame('configuration', $this->code($result, ['WF_API_OPEN' => '1']));
        self::assertSame('configuration', $this->code($result, ['WF_API_KEY' => 'k']));
    }

    public function testWithoutResolverTheEnvironmentDecides(): void
    {
        self::assertNull($this->code('$services', ['WF_API_OPEN' => '1']));
        self::assertSame('unauthorized', $this->code('$services', ['WF_API_KEY' => 'k', 'WF_API_OPEN' => '1']));
        self::assertSame('configuration', $this->code('$services', []));
    }

    /**
     * Fragt `GET /workflows` in einem eigenen Prozess ab: Fehlercode oder null.
     *
     * @param array<string, string> $env
     */
    private function code(string $result, array $env): ?string
    {
        $bootstrap = tempnam(sys_get_temp_dir(), 'wf_api_');
        self::assertIsString($bootstrap);
        file_put_contents($bootstrap, "<?php\n\$services = (new \\WorkflowEngine\\Tests\\Support\\CoreApiHarness())->services;\nreturn {$result};\n");
        try {
            $process = proc_open(
                [PHP_BINARY, '-d', 'variables_order=EGPCS', '-d', 'display_errors=stderr', dirname(__DIR__, 3) . '/api/index.php'],
                [1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']],
                $pipes,
                null,
                $env + ['WF_API_BOOTSTRAP' => $bootstrap, 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/workflows', 'HTTP_HOST' => 'localhost'],
            );
            self::assertIsResource($process);
            $body = (string) stream_get_contents($pipes[1]);
            fclose($pipes[1]);
            proc_close($process);
        } finally {
            unlink($bootstrap);
        }
        $json = json_decode($body, true);
        self::assertIsArray($json, $body);
        if (!array_key_exists('error', $json)) {
            self::assertArrayHasKey('definitions', $json);

            return null;
        }
        self::assertIsArray($json['error']);
        self::assertIsString($json['error']['code']);

        return $json['error']['code'];
    }
}
