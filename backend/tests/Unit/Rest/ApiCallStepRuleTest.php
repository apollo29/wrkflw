<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Rest;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStructure;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\ValidationError;
use WorkflowEngine\Rest\ApiCallStepRule;
use WorkflowEngine\Tests\Support\InMemoryDataSourceStore;
use WorkflowEngine\Tests\Support\RestFixtures;

/** Prüfung des Schritts «API-Aufruf» beim Speichern (ADR 14). */
final class ApiCallStepRuleTest extends TestCase
{
    /**
     * @param array<string, mixed> $config
     *
     * @return list<string>
     */
    private static function errorsFor(array $config): array
    {
        $store = new InMemoryDataSourceStore();
        $store->saveEndpoint(RestFixtures::endpoint());
        $validator = new DefinitionValidator(rules: [new ApiCallStepRule($store)]);
        $def = DefinitionParser::fromArray(['id' => 't', 'startStep' => 's', 'steps' => ['s' => ['action' => 'api_call', 'config' => $config]]]);

        return array_map(static fn (ValidationError $e): string => $e->message, $validator->check($def)->errors);
    }

    public function testCompleteStepPasses(): void
    {
        self::assertSame([], self::errorsFor([
            'endpoint' => 'kontakt_anlegen',
            'params' => ['kundeId' => '{{kunde_id}}'],
            'payload' => ['name' => '{{name}}', 'email' => '{{mail}}', 'adresse' => ['strasse' => '{{strasse}}']],
        ]));
    }

    public function testEndpointMustExist(): void
    {
        self::assertSame(["Schritt 's': es ist kein Endpunkt gewählt."], self::errorsFor([]));
        self::assertSame(["Schritt 's': den Endpunkt 'fehlt' gibt es nicht."], self::errorsFor(['endpoint' => 'fehlt']));
    }

    public function testPathParamsAndRequiredFieldsNeedAMapping(): void
    {
        self::assertSame(
            [
                "Schritt 's': der Pfad-Parameter 'kundeId' hat keinen Wert.",
                "Schritt 's': das Pflichtfeld «email» ist nicht zugeordnet.",
            ],
            self::errorsFor(['endpoint' => 'kontakt_anlegen', 'params' => ['kundeId' => ' '], 'payload' => ['name' => '{{name}}', 'email' => '']]),
        );
    }

    public function testStructureShowsTheApiCard(): void
    {
        $def = DefinitionParser::fromArray(['id' => 't', 'startStep' => 's', 'steps' => ['s' => ['action' => 'api_call']]]);

        self::assertSame('api', DefinitionStructure::of($def)['steps'][0]['kind']);
    }
}
