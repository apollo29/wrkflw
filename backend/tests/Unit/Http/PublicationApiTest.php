<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\ApiHarness;

/** Verwaltung der öffentlichen Adressen über die API, nur für Admins. */
final class PublicationApiTest extends TestCase
{
    private ApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new ApiHarness();
        $this->api->h->define(ApiDefinitions::antrag());
    }

    /**
     * @param array<string, mixed> $override
     *
     * @return array<string, mixed>
     */
    private static function body(array $override = []): array
    {
        return array_replace([
            'name' => 'anmeldung',
            'definitionId' => 'antrag',
            'title' => 'Anmeldung',
            'description' => 'Kurz erklärt.',
            'active' => true,
            'urlInputs' => ['antragId'],
        ], $override);
    }

    public function testLifecycle(): void
    {
        $created = $this->api->send('POST', '/publications', self::body());
        self::assertSame(201, $created->getStatusCode());
        self::assertSame('https://coach.example.org/w/anmeldung', ApiHarness::at($created, 'url'));
        self::assertSame(0, ApiHarness::at($created, 'starts'));
        self::assertNull(ApiHarness::at($created, 'validUntil'));

        self::assertSame(['anmeldung'], ApiHarness::column($this->api->send('GET', '/publications'), 'publications', 'name'));
        self::assertSame('Anmeldung', ApiHarness::at($this->api->send('GET', '/publications/anmeldung'), 'title'));

        $updated = $this->api->send('PUT', '/publications/anmeldung', self::body(['name' => 'anderer-name', 'title' => 'Neu', 'active' => false]));
        self::assertSame(200, $updated->getStatusCode());
        self::assertSame('anmeldung', ApiHarness::at($updated, 'name'), 'der Name bleibt nach dem Speichern fest');
        self::assertFalse(ApiHarness::at($updated, 'active'));

        self::assertSame(204, $this->api->send('DELETE', '/publications/anmeldung')->getStatusCode());
        self::assertSame(404, $this->api->send('GET', '/publications/anmeldung')->getStatusCode());
        self::assertSame(404, $this->api->send('PUT', '/publications/anmeldung', self::body())->getStatusCode());
    }

    public function testDuplicatesAndInvalidInputAreRejected(): void
    {
        $this->api->send('POST', '/publications', self::body());

        $duplicate = $this->api->send('POST', '/publications', self::body());
        self::assertSame(409, $duplicate->getStatusCode());
        self::assertSame('exists', ApiHarness::at($duplicate, 'error.code'));

        $invalid = $this->api->send('POST', '/publications', self::body(['name' => 'zweite', 'urlInputs' => []]));
        self::assertSame(422, $invalid->getStatusCode());
        self::assertSame('validation_error', ApiHarness::at($invalid, 'error.code'));
        self::assertIsArray(ApiHarness::at($invalid, 'error.details.fields.inputs'));
    }

    public function testOnlyAdminsManagePublications(): void
    {
        self::assertSame(403, $this->api->send('GET', '/publications', null, 'user')->getStatusCode());
        self::assertSame(403, $this->api->send('POST', '/publications', self::body(), 'user')->getStatusCode());
    }

    public function testWithoutPublicationsTheRoutesAreMissing(): void
    {
        $without = new ApiHarness(withPublications: false);

        self::assertSame(404, $without->send('GET', '/publications')->getStatusCode());
        self::assertFalse(ApiHarness::at($without->send('GET', '/capabilities'), 'publications'));
    }
}
