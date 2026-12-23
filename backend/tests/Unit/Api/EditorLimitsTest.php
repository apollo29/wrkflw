<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use PHPUnit\Framework\Attributes\TestWith;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\ConfigurableActionInterface;
use WorkflowEngine\Contracts\Role;
use WorkflowEngine\Contracts\RoleCatalogInterface;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\CoreApiHarness;

/** Was die Host-App dem Editor vorgibt: Rollen, nur Entwürfe, abgeschaltete Aktionen (#109). */
final class EditorLimitsTest extends TestCase
{
    private const array DEFINITION = ['startStep' => 'ende', 'steps' => ['ende' => ['transitions' => []]]];

    public function testWithoutSettingsNothingChanges(): void
    {
        $api = $this->api();

        self::assertSame(['roles' => []], self::body($api->handle('GET /roles', self::request())));
        self::assertSame(201, $api->handle('POST /workflows/{def}', self::save('active'))->status);
    }

    public function testRolesOfTheHostApp(): void
    {
        $api = $this->api(roles: new class () implements RoleCatalogInterface {
            public function roles(): array
            {
                return [new Role('leitung', 'Leitung'), new Role('finanzen')];
            }
        });

        self::assertTrue(self::body($api->handle('GET /capabilities', self::request()))['roles'] ?? null);
        self::assertSame(
            ['roles' => [['key' => 'leitung', 'label' => 'Leitung'], ['key' => 'finanzen', 'label' => 'finanzen']]],
            self::body($api->handle('GET /roles', self::request())),
        );
    }

    public function testRolesNeedTheAdminRight(): void
    {
        self::assertSame(403, $this->api()->handle('GET /roles', new ApiRequest(CoreApiHarness::access('user')))->status);
    }

    #[TestWith(['active'])]
    #[TestWith(['inactive'])]
    #[TestWith([null])]
    public function testDraftsOnlyRefusesEverythingElse(?string $status): void
    {
        $api = $this->api(draftsOnly: true);

        $result = $api->handle('POST /workflows/{def}', self::save($status));

        self::assertInstanceOf(ApiError::class, $result);
        self::assertSame(422, $result->status);
        self::assertArrayHasKey('status', (array) ($result->details['fields'] ?? []));
        self::assertSame(404, $api->handle('GET /workflows/{def}', self::request(['def' => 'neu']))->status, 'nichts gespeichert');
    }

    public function testDraftsOnlyStillSavesDrafts(): void
    {
        $api = $this->api(draftsOnly: true);

        self::assertTrue(self::body($api->handle('GET /capabilities', self::request()))['draftsOnly'] ?? null);
        self::assertSame(201, $api->handle('POST /workflows/{def}', self::save('draft'))->status);
    }

    /** Der Weg aus docs/editor-vorgaben.md: Die Host-App veröffentlicht den Entwurf selbst. */
    public function testTheHostAppPublishesTheDraft(): void
    {
        $s = (new CoreApiHarness())->services;
        $definitions = $s->definitions;
        $definitions->save(DefinitionParser::fromArray(['id' => 'neu'] + self::DEFINITION), DefinitionStatus::Draft);

        $latest = $definitions->versions('neu')[0];
        $json = (string) $definitions->findJson('neu', $latest->version);
        $definition = DefinitionParser::fromJson($json);
        self::assertTrue($s->validator->check($definition)->isValid());
        $saved = $definitions->saveIf($definition, DefinitionStatus::Active, DefinitionRevision::of($latest->version, $latest->status, $json));

        self::assertSame(DefinitionStatus::Active, $saved?->status);
        self::assertSame($saved->version, $s->workflows->findDefinition('neu')->version);
    }

    public function testARemovedActionIsGoneEverywhere(): void
    {
        $actions = new ActionRegistry();
        $actions->register('a', self::action());
        $actions->register('b', self::action());

        $actions->remove('a');
        $actions->remove('gibts-nicht');

        self::assertFalse($actions->has('a'));
        self::assertSame(['b'], array_column($actions->catalog(), 'key'));
    }

    public function testTheCatalogPassesOptionsOfASelect(): void
    {
        $actions = new ActionRegistry();
        $actions->register('a', self::action());

        self::assertSame(
            [['name' => 'liste', 'label' => 'Liste', 'type' => 'select', 'options' => [['value' => 'a', 'label' => 'Liste A']]]],
            $actions->catalog()[0]['fields'],
        );
    }

    private static function action(): ActionInterface
    {
        return new class () implements ActionInterface, ConfigurableActionInterface {
            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                return ActionResult::of();
            }

            public function label(): string
            {
                return 'A';
            }

            public function configSchema(): array
            {
                return [['name' => 'liste', 'label' => 'Liste', 'type' => 'select', 'options' => [['value' => 'a', 'label' => 'Liste A']]]];
            }
        };
    }

    private function api(?RoleCatalogInterface $roles = null, bool $draftsOnly = false): WorkflowApi
    {
        $s = (new CoreApiHarness())->services;

        return new WorkflowApi(new ApiServices(
            engine: $s->engine,
            workflows: $s->workflows,
            definitions: $s->definitions,
            instances: $s->instances,
            templates: $s->templates,
            validator: $s->validator,
            actions: $s->actions,
            catalog: $s->catalog,
            roles: $roles,
            draftsOnly: $draftsOnly,
        ));
    }

    /**
     * @param array<string, string> $args
     */
    private static function request(array $args = []): ApiRequest
    {
        return new ApiRequest(CoreApiHarness::access('admin'), $args);
    }

    private static function save(?string $status): ApiRequest
    {
        return new ApiRequest(CoreApiHarness::access('admin'), ['def' => 'neu'], [], ['definition' => self::DEFINITION] + ($status === null ? [] : ['status' => $status]));
    }

    /**
     * @return array<array-key, mixed>
     */
    private static function body(ApiResult|ApiError $result): array
    {
        self::assertInstanceOf(ApiResult::class, $result);

        return (array) $result->payload;
    }
}
