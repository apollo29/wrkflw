<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\ApiHarness;

/** Aktionen, Datenmodelle, Datei-Prüfungen, eingeschaltete Teile und Vorlagen. */
final class CatalogAndTemplateApiTest extends TestCase
{
    private ApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new ApiHarness();
    }

    public function testActionsDataModelsAndUploadHandlers(): void
    {
        $actions = $this->api->send('GET', '/actions');
        self::assertContains('send_email', ApiHarness::column($actions, 'actions', 'key'));

        $models = $this->api->send('GET', '/data-models');
        self::assertSame(['antrag'], ApiHarness::column($models, 'models', 'name'));
        self::assertContains('betrag', ApiHarness::column($models, 'models.0.fields', 'name'));

        $writable = $this->api->send('GET', '/data-models?writable=1');
        self::assertSame(['status', 'geprueft_am'], ApiHarness::column($writable, 'models.0.fields', 'name'));

        $handlers = $this->api->send('GET', '/upload-handlers');
        self::assertSame([['key' => 'pdf_max_5mb', 'label' => 'PDF bis 5 MB', 'description' => 'Nur PDF-Dateien bis 5 MB.']], ApiHarness::at($handlers, 'handlers'));
    }

    /**
     * Die Oberfläche blendet den Reiter «Datenquellen» danach ein oder aus. Ohne diese
     * Angabe fragte sie die Routen ab, die es dann gar nicht gibt, und zeigte den 404.
     */
    public function testCapabilitiesTellWhetherDataSourcesAreOn(): void
    {
        $on = $this->api->send('GET', '/capabilities');
        self::assertSame(200, $on->getStatusCode());
        self::assertSame(['dataSources' => true, 'apiEndpoints' => true, 'publications' => true, 'approvals' => true, 'tasks' => true, 'roles' => false, 'draftsOnly' => false], ApiHarness::json($on));

        $without = new ApiHarness(false);
        self::assertSame(['dataSources' => false, 'apiEndpoints' => false, 'publications' => true, 'approvals' => true, 'tasks' => true, 'roles' => false, 'draftsOnly' => false], ApiHarness::json($without->send('GET', '/capabilities')));
        self::assertSame(['endpoints' => []], ApiHarness::json($without->send('GET', '/api-endpoints')));
        self::assertSame(404, $without->send('GET', '/data-sources/connections')->getStatusCode(), 'ohne Datenquellen fehlen die Routen');
    }

    public function testTemplateLifecycle(): void
    {
        $saved = $this->api->send('POST', '/templates/eingang', ['name' => 'Eingang', 'subject' => 'Danke', 'body' => '<p>Hallo {{name}}</p>']);
        self::assertSame(201, $saved->getStatusCode());
        self::assertSame('email', ApiHarness::at($saved, 'type'));
        $this->api->send('POST', '/templates/seite', ['type' => 'page', 'body' => '<p>x</p>']);

        self::assertSame(['eingang', 'seite'], ApiHarness::column($this->api->send('GET', '/templates'), 'templates', 'id'));
        self::assertSame(['seite'], ApiHarness::column($this->api->send('GET', '/templates?type=page'), 'templates', 'id'));
        self::assertSame('seite', ApiHarness::at($this->api->send('GET', '/templates/seite'), 'name'), 'ohne Namen gilt die ID');
        self::assertSame(404, $this->api->send('GET', '/templates/gibts-nicht')->getStatusCode());
        self::assertSame(422, $this->api->send('GET', '/templates?type=fax')->getStatusCode());
        self::assertSame(422, $this->api->send('POST', '/templates/a%20b', ['body' => 'x'])->getStatusCode());
    }

    /** Die Grenzen der Spalten; Umlaute zählen als ein Zeichen. */
    public function testTooLongValuesAreRejectedAtTheField(): void
    {
        $max = ['name' => str_repeat('ä', 255), 'subject' => str_repeat('ü', 1024), 'body' => 'x'];
        self::assertSame(201, $this->api->send('POST', '/templates/' . str_repeat('a', 64), $max)->getStatusCode());

        foreach (['name' => 256, 'subject' => 1025] as $field => $length) {
            $response = $this->api->send('POST', '/templates/lang', [$field => str_repeat('ä', $length)] + $max);
            self::assertSame(422, $response->getStatusCode(), $field);
            self::assertStringContainsString(sprintf('"%s":["Höchstens %d Zeichen', $field, $length - 1), (string) json_encode(ApiHarness::json($response), JSON_UNESCAPED_UNICODE));
        }
        self::assertSame(422, $this->api->send('POST', '/templates/' . str_repeat('a', 65), $max)->getStatusCode());
        self::assertSame(404, $this->api->send('GET', '/templates/lang')->getStatusCode());
    }

    public function testCreateNeverReplacesAnExistingTemplate(): void
    {
        $new = ['name' => 'Eingang', 'body' => 'A', 'create' => true];
        self::assertSame(201, $this->api->send('POST', '/templates/eingang', $new)->getStatusCode());

        $taken = $this->api->send('POST', '/templates/eingang', ['body' => 'B'] + $new);
        self::assertSame(409, $taken->getStatusCode());
        self::assertSame('exists', ApiHarness::at($taken, 'error.code'));
        self::assertSame('A', ApiHarness::at($this->api->send('GET', '/templates/eingang'), 'body'));
    }

    /** Nach einer verlorenen Antwort schickt der Client dasselbe nochmals. */
    public function testRepeatingTheSameRequestSucceeds(): void
    {
        $new = ['name' => 'Eingang', 'body' => 'A', 'create' => true];
        $first = $this->api->send('POST', '/templates/eingang', $new);
        self::assertSame(ApiHarness::json($first), ApiHarness::json($this->api->send('POST', '/templates/eingang', $new)));

        $change = ['name' => 'Eingang', 'body' => 'B', 'revision' => ApiHarness::at($first, 'revision')];
        self::assertSame(201, $this->api->send('POST', '/templates/eingang', $change)->getStatusCode());
        self::assertSame(201, $this->api->send('POST', '/templates/eingang', $change)->getStatusCode());
    }

    public function testARevisionGuardsAgainstOverwritingSomeoneElse(): void
    {
        $first = $this->api->send('POST', '/templates/eingang', ['body' => 'A']);
        $revision = ApiHarness::at($first, 'revision');
        self::assertIsString($revision);
        self::assertSame($revision, ApiHarness::at($this->api->send('GET', '/templates/eingang'), 'revision'));

        $second = $this->api->send('POST', '/templates/eingang', ['body' => 'B', 'revision' => $revision]);
        self::assertSame(201, $second->getStatusCode());
        self::assertNotSame($revision, ApiHarness::at($second, 'revision'));

        $stale = $this->api->send('POST', '/templates/eingang', ['body' => 'C', 'revision' => $revision]);
        self::assertSame(409, $stale->getStatusCode());
        self::assertSame('stale', ApiHarness::at($stale, 'error.code'));
        self::assertSame('B', ApiHarness::at($this->api->send('GET', '/templates/eingang'), 'body'));

        // Ohne Stand gilt wie bisher: Die letzte Speicherung gewinnt.
        self::assertSame(201, $this->api->send('POST', '/templates/eingang', ['body' => 'C'])->getStatusCode());

        $this->api->send('DELETE', '/templates/eingang');
        $gone = $this->api->send('POST', '/templates/eingang', ['body' => 'D', 'revision' => $revision]);
        self::assertSame('stale', ApiHarness::at($gone, 'error.code'), 'inzwischen gelöscht');
        self::assertSame(404, $this->api->send('GET', '/templates/eingang')->getStatusCode());
    }

    /** Ein Tippfehler im Typ darf die Prüfung nicht still abschalten. */
    public function testMalformedGuardsAreRejected(): void
    {
        foreach ([['create' => 'ja'], ['create' => 1], ['revision' => 5], ['revision' => ''], ['create' => true, 'revision' => 'x']] as $guard) {
            self::assertSame(422, $this->api->send('POST', '/templates/eingang', $guard + ['body' => 'x'])->getStatusCode());
        }
        self::assertSame(404, $this->api->send('GET', '/templates/eingang')->getStatusCode());
        self::assertSame(201, $this->api->send('POST', '/templates/eingang', ['create' => false, 'revision' => null, 'body' => 'x'])->getStatusCode());
    }

    public function testDeleteIsBlockedWhileUsed(): void
    {
        $this->api->send('POST', '/templates/eingang', ['subject' => 'Danke', 'body' => 'x']);
        $definition = ApiDefinitions::antragWith('ende', [
            'action' => 'send_email',
            'config' => ['to' => 'a@example.org', 'templateId' => 'eingang'],
        ], false);
        $this->api->h->define($definition, 1, false);

        $usage = $this->api->send('GET', '/templates/eingang/usage');
        self::assertSame([['definitionId' => 'antrag', 'version' => 1, 'step' => 'ende']], ApiHarness::at($usage, 'usage'));

        $blocked = $this->api->send('DELETE', '/templates/eingang');
        self::assertSame(409, $blocked->getStatusCode());
        self::assertSame('in_use', ApiHarness::at($blocked, 'error.code'));

        $this->api->send('POST', '/templates/frei', ['body' => 'x']);
        self::assertSame(204, $this->api->send('DELETE', '/templates/frei')->getStatusCode());
        self::assertSame(404, $this->api->send('DELETE', '/templates/frei')->getStatusCode());
    }
}
