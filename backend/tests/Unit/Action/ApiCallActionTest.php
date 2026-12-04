<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Action;

use PHPUnit\Framework\TestCase;
use Symfony\Component\HttpClient\MockHttpClient;
use Symfony\Component\HttpClient\Response\MockResponse;
use WorkflowEngine\Action\ApiCallAction;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\StepType;
use WorkflowEngine\Exception\PayloadInvalidException;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\RestClient;
use WorkflowEngine\Rest\RestOptions;
use WorkflowEngine\Rest\RestRequestException;
use WorkflowEngine\Rest\RestSpecException;
use WorkflowEngine\Rest\RestTransportException;
use WorkflowEngine\Security\SafeHttpClient;
use WorkflowEngine\Security\UrlGuard;
use WorkflowEngine\Tests\Support\FakeResolver;
use WorkflowEngine\Tests\Support\InMemoryDataSourceStore;
use WorkflowEngine\Tests\Support\RestFixtures;

/** Schritt «API-Aufruf» (ADR 14): Pfad, Payload, Antwort-Felder, Fehlerarten. */
final class ApiCallActionTest extends TestCase
{
    /** @var list<array{method: string, url: string, headers: list<string>, body: string}> */
    private array $requests = [];

    /** @var list<MockResponse> */
    private array $responses = [];

    private InMemoryDataSourceStore $store;

    /** @var array<string, mixed> */
    private const array CONFIG = [
        'endpoint' => 'kontakt_anlegen',
        'params' => ['kundeId' => '{{kunde_id}}'],
        'query' => ['quelle' => 'workflow', 'leer' => '{{fehlt}}'],
        'payload' => [
            'name' => '{{vorname}} {{nachname}}',
            'email' => '{{mail}}',
            'newsletter' => '{{newsletter}}',
            'adresse' => ['strasse' => '{{strasse}}', 'ort' => '{{ort}}'],
            'telefone' => ['each' => '{{telefone}}', 'item' => ['art' => '{{item.art}}', 'nummer' => '{{item.nummer}}']],
        ],
        'as' => 'crm',
    ];

    /** @var array<string, mixed> */
    private const array CONTEXT = [
        'kunde_id' => 'K-7',
        'vorname' => 'Anna',
        'nachname' => 'Muster',
        'mail' => 'anna@example.org',
        'newsletter' => 'nein',
        'strasse' => '',
        'ort' => null,
        'telefone' => [['art' => 'mobil', 'nummer' => '079'], ['art' => '', 'nummer' => '']],
    ];

    protected function setUp(): void
    {
        $this->store = new InMemoryDataSourceStore();
        $this->store->saveConnection(RestFixtures::connection());
        $this->store->saveEndpoint(RestFixtures::endpoint());
    }

    private function action(): ApiCallAction
    {
        $mock = new MockHttpClient(function (string $method, string $url, array $options): MockResponse {
            $this->requests[] = [
                'method' => $method,
                'url' => $url,
                'headers' => array_values(array_filter((array) ($options['headers'] ?? []), is_string(...))),
                'body' => is_string($options['body'] ?? null) ? $options['body'] : '',
            ];

            return array_shift($this->responses) ?? new MockResponse('', ['http_code' => 500]);
        });
        $http = new SafeHttpClient($mock, new UrlGuard(new FakeResolver(['api.example.org' => ['93.184.216.34']])), new RestOptions());

        return new ApiCallAction($this->store, $this->store, new RestClient($http, RestFixtures::secrets()));
    }

    private function respond(int $status, mixed $json = null): void
    {
        $this->responses[] = new MockResponse($json === null ? '' : json_encode($json, JSON_THROW_ON_ERROR), ['http_code' => $status]);
    }

    /**
     * @param array<string, mixed> $config
     * @param array<string, mixed> $context
     *
     * @return array<string, mixed>
     */
    private function call(array $config = self::CONFIG, array $context = self::CONTEXT): array
    {
        $instance = new WorkflowInstance('inst-1', 'kunde', 1, 'anlegen', InstanceStatus::Running, $context);

        return $this->action()->execute($instance, new Step('anlegen', StepType::Automatic, 'api_call', $config))->context;
    }

    public function testSendsPayloadWithoutEmptyOptionalPartsAndReadsResponseFields(): void
    {
        $this->respond(201, ['data' => ['id' => 'C-99', 'telefone' => [['nummer' => '079']], 'intern' => 'geheim']]);

        $result = $this->call();

        self::assertCount(1, $this->requests);
        self::assertSame('POST', $this->requests[0]['method']);
        self::assertSame('https://api.example.org/v1/kunden/K-7/kontakte?quelle=workflow', $this->requests[0]['url']);
        self::assertContains('Authorization: Bearer token-123', $this->requests[0]['headers']);
        self::assertSame(
            '{"name":"Anna Muster","email":"anna@example.org","newsletter":false,"telefone":[{"art":"mobil","nummer":"079"}]}',
            $this->requests[0]['body'],
        );
        self::assertSame(['crmStatus' => 201, 'crmOk' => true, 'crm_id' => 'C-99', 'crm_erster' => '079'], $result);
    }

    public function testInvalidPayloadIsNotSentAndFailsPermanently(): void
    {
        try {
            $this->call(context: ['telefone' => [['art' => 'fest', 'nummer' => '']]] + self::CONTEXT);
            self::fail('Erwartet: PayloadInvalidException');
        } catch (PayloadInvalidException $e) {
            self::assertStringContainsString('«telefone.0.nummer» fehlt', $e->getMessage());
        }
        self::assertSame([], $this->requests);
    }

    public function testNotFoundIsAResultTheWorkflowCanBranchOn(): void
    {
        $this->respond(404, ['message' => 'Kunde K-7 unbekannt']);

        $context = ['telefone' => []] + self::CONTEXT;
        self::assertSame(['crmStatus' => 404, 'crmOk' => false, 'crm_id' => null, 'crm_erster' => null], $this->call(context: $context));
    }

    public function testServerErrorsAreRetriedClientErrorsFailPermanently(): void
    {
        $context = ['telefone' => []] + self::CONTEXT;

        $this->respond(503);
        try {
            $this->call(context: $context);
            self::fail('Erwartet: RestTransportException');
        } catch (RestTransportException $e) {
            self::assertStringContainsString('503', $e->getMessage());
        }

        $this->respond(422, ['error' => 'anna@example.org ist schon vergeben']);
        try {
            $this->call(context: $context);
            self::fail('Erwartet: RestRequestException');
        } catch (RestRequestException $e) {
            self::assertSame(422, $e->status);
            self::assertStringNotContainsString('anna@example.org', $e->getMessage());
            self::assertStringNotContainsString('token-123', $e->getMessage());
        }
    }

    public function testEndpointWithoutSchemaSendsNoBody(): void
    {
        $this->store->saveEndpoint(RestFixtures::endpoint('DELETE', withSchema: false));
        $this->respond(204);

        $result = $this->call(['endpoint' => 'kontakt_anlegen', 'params' => ['kundeId' => 'K-7']]);

        self::assertSame('DELETE', $this->requests[0]['method']);
        self::assertSame('', $this->requests[0]['body']);
        self::assertSame(['apiStatus' => 204, 'apiOk' => true, 'api_id' => null, 'api_erster' => null], $result);
    }

    public function testUnknownEndpointOrEmptyPathParamFailsPermanently(): void
    {
        try {
            $this->call(['endpoint' => 'gibt_es_nicht'] + self::CONFIG);
            self::fail('Erwartet: RestSpecException');
        } catch (RestSpecException $e) {
            self::assertStringContainsString('gibt_es_nicht', $e->getMessage());
        }

        $this->expectException(RestSpecException::class);
        $this->expectExceptionMessage('kundeId');
        $this->call(context: ['kunde_id' => ''] + self::CONTEXT);
    }

    public function testDescribesItsConfigurationForTheEditor(): void
    {
        $action = $this->action();

        self::assertSame('API-Aufruf', $action->label());
        self::assertSame(['endpoint', 'params', 'query', 'payload', 'as'], array_column($action->configSchema(), 'name'));
    }
}
