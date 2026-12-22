<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Http\ApiFactory;
use WorkflowEngine\Version;

/** `docs/openapi.yaml` beschreibt genau die Routen der ApiFactory. */
final class OpenApiTest extends TestCase
{
    public function testDocumentedRoutesMatchTheFactory(): void
    {
        $yaml = file_get_contents(dirname(__DIR__, 4) . '/docs/openapi.yaml');
        self::assertIsString($yaml);
        // Die Doku trägt die Version der Engine.
        self::assertStringContainsString('version: ' . Version::ENGINE, $yaml);

        $documented = [];
        $path = null;
        foreach (preg_split('/\R/', $yaml) ?: [] as $line) {
            if (preg_match('#^  (/[^:]*):\s*$#', $line, $m) === 1) {
                $path = $m[1];
            } elseif (preg_match('/^\S/', $line) === 1) {
                $path = null;
            } elseif ($path !== null && preg_match('/^    (get|post|put|delete|patch):/', $line, $m) === 1) {
                $documented[] = strtoupper($m[1]) . ' ' . $path;
            }
        }

        $routes = ApiFactory::routeList();
        sort($routes);
        sort($documented);
        self::assertSame($routes, $documented);
    }

    /** Verweise auf den Vertrag der Schritt-UI (ADR 19) führen zu einem vorhandenen Eintrag. */
    public function testReferencesIntoTheStepUiContractExist(): void
    {
        $docs = dirname(__DIR__, 4) . '/docs/';
        $schema = json_decode((string) file_get_contents($docs . 'schema/step-ui.v1.json'), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($schema);
        self::assertIsArray($schema['$defs']);

        preg_match_all('~schema/step-ui\.v1\.json#/\$defs/(\w+)~', (string) file_get_contents($docs . 'openapi.yaml'), $m);
        self::assertContains('currentStep', $m[1]);
        foreach ($m[1] as $name) {
            self::assertArrayHasKey($name, $schema['$defs']);
        }
    }
}
