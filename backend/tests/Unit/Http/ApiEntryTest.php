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

    /** @return iterable<string, array{string, ?string, int}> */
    public static function noise(): iterable
    {
        yield 'Ausgabe, dann gültig' => ['echo "Hallo"; return $services;', null, 200];
        yield 'Ausgabe, dann ungültig' => ['echo "Hallo"; return 1;', 'configuration', 500];
        yield 'Ausgabe über geöffnete Puffer' => ['ob_start(); echo "Hallo"; ob_start(); echo "Welt"; return 1;', 'configuration', 500];
        yield 'mehr als ein Puffer voll' => ['echo str_repeat("x", 100000); return 1;', 'configuration', 500];
        yield 'Host schliesst alle Puffer' => ['while (ob_get_level() > 0) { ob_end_clean(); } return $services;', null, 200];
        yield 'eigene Variablen, gültig' => ['$error = []; $level = "debug"; $output = $access = $key = $bootstrap = $fail = 1; echo "Hallo"; return $services;', null, 200];
        yield 'eigene Variablen, ungültig' => ['$error = []; $level = "debug"; $output = $access = $key = $bootstrap = $fail = 1; echo "Hallo"; return 1;', 'configuration', 500];
        yield 'eigene Variablen, Ausnahme' => ['$error = $level = $fail = 1; throw new \RuntimeException("geheimer Pfad");', 'configuration', 500];
        yield 'globale Variable in einer Funktion' => ['$dienste = $services; function dienste(): mixed { global $dienste; return $dienste; } return dienste();', null, 200];
        yield 'Ausnahme' => ['throw new \RuntimeException("geheimer Pfad");', 'configuration', 500];
        yield 'Ausgabe, dann Ausnahme' => ['echo "Hallo"; throw new \RuntimeException("geheimer Pfad");', 'configuration', 500];
        yield 'Klasse fehlt' => ['return new \App\Fehlt();', 'configuration', 500];
        yield 'Syntaxfehler' => ['return (;', 'configuration', 500];
    }

    /** Mit `display_errors=1`, wie auf einem Entwicklungsserver: Die Antwort bleibt reines JSON. */
    #[DataProvider('noise')]
    public function testTheBootstrapFileCannotSpoilTheAnswer(string $code, ?string $error, int $status): void
    {
        [$body, $sent] = $this->answer($code, ['WF_API_OPEN' => '1'], '1');

        self::assertStringNotContainsString('geheimer Pfad', $body);
        self::assertStringNotContainsString('Hallo', $body);
        self::assertSame($error, self::errorCode($body));
        self::assertSame($status, $sent);
    }

    /**
     * Fragt `GET /workflows` in einem eigenen Prozess ab: Fehlercode oder null.
     *
     * @param array<string, string> $env
     */
    private function code(string $result, array $env): ?string
    {
        return self::errorCode($this->answer("return {$result};", $env)[0]);
    }

    /**
     * Antwort und Statuscode, wenn die Bootstrap-Datei `$code` ausführt.
     *
     * @param array<string, string> $env
     *
     * @return array{string, int}
     */
    private function answer(string $code, array $env, string $displayErrors = 'stderr'): array
    {
        $bootstrap = tempnam(sys_get_temp_dir(), 'wf_api_');
        $status = tempnam(sys_get_temp_dir(), 'wf_api_');
        self::assertIsString($bootstrap);
        self::assertIsString($status);
        // Den Status merkt sich ein eigenes Skript davor; auch nach einem Syntaxfehler im Bootstrap.
        $prepend = "{$status}.php";
        file_put_contents($prepend, '<?php register_shutdown_function(static fn () => file_put_contents(' . var_export($status, true) . ', (string) (http_response_code() ?: 200)));');
        file_put_contents($bootstrap, "<?php\n\$services = (new \\WorkflowEngine\\Tests\\Support\\CoreApiHarness())->services;\n{$code}\n");
        try {
            $process = proc_open(
                [PHP_BINARY, '-d', 'variables_order=EGPCS', '-d', "display_errors={$displayErrors}", '-d', "auto_prepend_file={$prepend}", dirname(__DIR__, 3) . '/api/index.php'],
                [1 => ['pipe', 'w'], 2 => ['file', '/dev/null', 'w']],
                $pipes,
                null,
                $env + ['WF_API_BOOTSTRAP' => $bootstrap, 'REQUEST_METHOD' => 'GET', 'REQUEST_URI' => '/workflows', 'HTTP_HOST' => 'localhost'],
            );
            self::assertIsResource($process);
            $body = (string) stream_get_contents($pipes[1]);
            fclose($pipes[1]);
            proc_close($process);
            $sent = (int) file_get_contents($status);
        } finally {
            unlink($bootstrap);
            unlink($status);
            unlink($prepend);
        }

        return [$body, $sent];
    }

    private static function errorCode(string $body): ?string
    {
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
