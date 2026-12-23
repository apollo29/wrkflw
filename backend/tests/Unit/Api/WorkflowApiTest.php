<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\Routes;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\CoreApiHarness;
use WorkflowEngine\Tests\Support\LegacyDefinitionRepository;

/**
 * Die Anwendungsschicht der REST-API ohne Framework (#42, ADR 16): Eingabe-DTO hinein,
 * Ergebnis-DTO oder Fehlerobjekt heraus. Zugriff, Prüfung der Eingaben und das
 * Fehlerformat (ADR 11) liegen hier, nicht im Slim-Adapter.
 */
final class WorkflowApiTest extends TestCase
{
    private CoreApiHarness $api;

    /** @var list<string> */
    private array $guarded = [];

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
    }

    private static function ok(ApiResult|ApiError $out): ApiResult
    {
        self::assertInstanceOf(ApiResult::class, $out, $out instanceof ApiError ? "{$out->code}: {$out->message}" : '');

        return $out;
    }

    private static function error(ApiResult|ApiError $out): ApiError
    {
        self::assertInstanceOf(ApiError::class, $out);

        return $out;
    }

    /**
     * @return array<mixed>
     */
    private static function payload(ApiResult $result): array
    {
        // Wie ein Adapter: als JSON hinaus, als Array zurück.
        $data = json_decode(json_encode($result->payload, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    public function testWithoutAccessEveryRouteIs401WithAChallenge(): void
    {
        foreach (['GET /workflows', 'GET /data-sources/connections', 'POST /workflows/{def}/instances'] as $route) {
            $error = self::error($this->api->handle($route, ['def' => 'x'], user: ''));
            self::assertSame(401, $error->status, $route);
            self::assertSame('unauthorized', $error->code);
            self::assertSame(['WWW-Authenticate' => 'Bearer'], $error->headers);
        }
    }

    public function testAdminAreasAreCheckedBeforeTheGuard(): void
    {
        $guard = function (string $route, Access $access): bool {
            $this->guarded[] = $route;

            return true;
        };

        $forbidden = self::error($this->api->handle('GET /data-sources/connections', user: 'user', guard: $guard));
        self::assertSame(403, $forbidden->status);
        self::assertSame('forbidden', $forbidden->code);
        self::assertSame(403, self::error($this->api->handle('GET /publications', user: 'user', guard: $guard))->status);
        self::assertSame([], $this->guarded);

        self::assertSame(200, self::ok($this->api->handle('GET /data-sources/connections', guard: $guard))->status);
        self::assertSame(['GET /data-sources/connections'], $this->guarded);
    }

    public function testTheGuardGetsTheRouteKeyAndTheAccess(): void
    {
        $guard = static fn (string $route, Access $access): bool => $access->admin || $route === 'GET /workflows';

        self::assertSame(200, self::ok($this->api->handle('GET /workflows', user: 'user', guard: $guard))->status);
        $forbidden = self::error($this->api->handle('POST /workflows/{def}', ['def' => 'antrag'], user: 'user', guard: $guard));
        self::assertSame(403, $forbidden->status);
        self::assertSame(['error' => ['code' => 'forbidden', 'message' => 'Dafür fehlt das Recht.']], $forbidden->toResult()->payload);
    }

    /** Jede Route ist eingeordnet. Eine neue ist ohne Guard gesperrt, und dieser Test schlägt an, bis sie hier steht. */
    public function testWithoutAGuardEverythingButTakingPartNeedsTheAdminRight(): void
    {
        $open = [];
        $administration = [];
        foreach (Routes::routeList() as $route) {
            $args = ['def' => 'fehlt', 'id' => 'fehlt', 'version' => '1', 'name' => 'fehlt'];
            $user = $this->api->handle($route, $args, user: 'user');
            if (!$user instanceof ApiError || $user->status !== 403) {
                $open[] = $route;
                continue;
            }
            $administration[] = $route;
            self::assertSame('forbidden', $user->code, $route);
            $admin = $this->api->handle($route, $args);
            self::assertNotSame(403, $admin->status, $route);
        }

        self::assertSame([
            'POST /workflows/{def}/instances',
            'GET /instances/{id}',
            'GET /instances/{id}/current-step',
            'POST /instances/{id}/events',
            'POST /instances/{id}/back',
            'GET /templates/{id}',
            'GET /approvals',
            'GET /approvals/{id}',
            'POST /approvals/{id}/approve',
            'POST /approvals/{id}/reject',
            'GET /tasks',
            'GET /instances/{id}/tasks',
            'POST /tasks/{id}/complete',
        ], $open);
        $always = array_filter($administration, static fn (string $r): bool => preg_match('~ /(data-sources|publications)(/|$)~', $r) === 1);
        self::assertSame([
            'GET /instances',
            'POST /instances/{id}/cancel',
            'POST /instances/{id}/resume',
            'GET /instances/{id}/history',
            'GET /workflows',
            'POST /workflows/validate',
            'GET /workflows/{def}',
            'POST /workflows/{def}',
            'DELETE /workflows/{def}',
            'POST /workflows/{def}/discard-draft',
            'GET /workflows/{def}/versions',
            'GET /workflows/{def}/versions/{version}',
            'DELETE /workflows/{def}/versions/{version}',
            'GET /actions',
            'GET /data-models',
            'GET /upload-handlers',
            'GET /roles',
            'GET /capabilities',
            'GET /api-endpoints',
            'GET /templates',
            'POST /templates/{id}',
            'DELETE /templates/{id}',
            'GET /templates/{id}/usage',
        ], array_values(array_diff($administration, $always)));
    }

    public function testARefusedRequestChangesNothing(): void
    {
        $this->api->h->define(ApiDefinitions::antrag());
        $id = $this->api->h->engine->start('antrag', ['antragId' => 'A-1'])->id;

        $refused = self::error($this->api->handle('POST /instances/{id}/cancel', ['id' => $id], user: 'user'));
        self::assertSame(403, $refused->status);
        self::assertFalse($this->api->h->reload($id)->isFinished());
        // Die Antwort verrät nicht, ob es den Durchlauf oder den Ablauf gibt.
        self::assertEquals($refused, $this->api->handle('POST /instances/{id}/cancel', ['id' => 'fehlt'], user: 'user'));
        self::assertEquals($refused, $this->api->handle('GET /workflows/{def}', ['def' => 'antrag'], user: 'user'));
        self::assertEquals($refused, $this->api->handle('GET /workflows/{def}', ['def' => 'fehlt'], user: 'user'));
    }

    /** Ein Schritt braucht nur Seitenvorlagen; der Text der Mails gehört zur Verwaltung. */
    public function testWithoutTheAdminRightOnlyPageTemplatesAreVisible(): void
    {
        $this->api->h->templates->saveTemplate(new Template('seite', 'Seite', TemplateType::Page, '', '<p>Hallo</p>'));
        $this->api->h->templates->saveTemplate(new Template('mail', 'Mail', TemplateType::Email, 'Betreff', 'Text'));
        $status = fn (string $id, string $user, ?\Closure $guard = null): int => $this->api->handle('GET /templates/{id}', ['id' => $id], user: $user, guard: $guard)->status;

        self::assertSame(200, $status('seite', 'user'));
        self::assertSame(404, $status('mail', 'user'));
        self::assertSame(200, $status('mail', 'admin'));
        self::assertSame(200, $status('mail', 'user', static fn (): bool => true));
        $hidden = self::error($this->api->handle('GET /templates/{id}', ['id' => 'mail'], user: 'user'));
        self::assertSame("Vorlage 'mail' nicht gefunden.", $hidden->message);
    }

    /** Mit Guard entscheidet der Host allein, wie in 3.x; nur Datenquellen und Veröffentlichungen bleiben beim Admin. */
    public function testWithAGuardTheHostDecides(): void
    {
        $refused = [];
        foreach (Routes::routeList() as $route) {
            $args = ['def' => 'fehlt', 'id' => 'fehlt', 'version' => '1', 'name' => 'fehlt'];
            if ($this->api->handle($route, $args, user: 'user', guard: static fn (): bool => true)->status === 403) {
                $refused[] = $route;
            }
        }

        self::assertSame(
            array_values(array_filter(Routes::routeList(), static fn (string $r): bool => preg_match('~ /(data-sources|publications)(/|$)~', $r) === 1)),
            $refused,
        );
    }

    /** Eine eigene Ablage nach den Regeln von 4.0 bleibt beim bisherigen Verhalten (#108). */
    public function testAnOlderRepositoryOfTheHostKeepsItsRules(): void
    {
        $s = $this->api->services;
        $legacy = new LegacyDefinitionRepository($this->api->h->repo);
        $api = new WorkflowApi(new ApiServices($s->engine, $legacy, $legacy, $s->instances, $s->templates, $s->validator, $s->actions, $s->catalog));
        $send = static function (string $route, array $body = []) use ($api): array {
            $result = $api->handle($route, new ApiRequest(CoreApiHarness::access('admin'), ['def' => 'antrag', 'version' => '1'], [], $body));

            return self::payload(self::ok($result));
        };
        $definition = ApiDefinitions::antrag();

        self::assertSame(1, $send('POST /workflows/{def}', ['definition' => $definition])['activeVersion']);
        self::assertSame(1, $send('GET /workflows/{def}')['activeVersion']);
        self::assertNull($send('POST /workflows/{def}', ['definition' => $definition, 'status' => 'draft'])['activeVersion']);
        self::assertNull($send('GET /workflows/{def}')['activeVersion']);
        self::assertNull($send('GET /workflows/{def}/versions/{version}')['activeVersion']);
        $row = $send('GET /workflows')['definitions'];
        self::assertIsArray($row);
        self::assertIsArray($row[0]);
        self::assertFalse($send('GET /workflows/{def}')['discardable'], 'kennt das Verwerfen nicht');
        self::assertSame([false, false], [$row[0]['deletable'], $send('GET /workflows/{def}')['deletable']], 'kennt das Löschen nicht');
        $refused = $api->handle('DELETE /workflows/{def}', new ApiRequest(CoreApiHarness::access('admin'), ['def' => 'antrag'], ['revision' => 'x']));
        self::assertSame(404, self::error($refused)->status);
        $refused = $api->handle('POST /workflows/{def}/discard-draft', new ApiRequest(CoreApiHarness::access('admin'), ['def' => 'antrag'], [], ['revision' => 'x']));
        self::assertSame(404, self::error($refused)->status);
        self::assertSame(['draft', null, null], [$row[0]['status'], $row[0]['activeVersion'], $row[0]['activeInputs']]);
    }

    public function testUnknownOrSwitchedOffRoutesAre404(): void
    {
        self::assertSame('not_found', self::error($this->api->handle('GET /gibts-nicht'))->code);
        $without = new CoreApiHarness(withDataSources: false, withPublications: false);
        self::assertSame(404, self::error($without->handle('GET /data-sources/connections'))->status);
        self::assertSame(404, self::error($without->handle('GET /publications'))->status);
    }

    public function testStartShowAndEventWithoutAnyFramework(): void
    {
        $this->api->h->define(ApiDefinitions::antrag());

        $start = self::ok($this->api->handle('POST /workflows/{def}/instances', ['def' => 'antrag'], ['context' => ['antragId' => 'A-1']]));
        self::assertSame(201, $start->status);
        $id = self::payload($start)['id'];
        self::assertIsString($id);

        $show = self::payload(self::ok($this->api->handle('GET /instances/{id}', ['id' => $id])));
        self::assertSame('erfassen', $show['currentStep']);
        self::assertSame(['antragId' => 'A-1'], $show['context']);

        $next = self::ok($this->api->handle('POST /instances/{id}/events', ['id' => $id], ['event' => 'weiter'], idempotencyKey: 'k-1'));
        self::assertSame('pruefen', self::payload($next)['currentStep']);
        // Derselbe Schlüssel ein zweites Mal: kein zweiter Schritt.
        $again = self::ok($this->api->handle('POST /instances/{id}/events', ['id' => $id], ['event' => 'weiter'], idempotencyKey: 'k-1'));
        self::assertSame('pruefen', self::payload($again)['currentStep']);
    }

    public function testInputValidationAndTheErrorFormat(): void
    {
        $missing = self::error($this->api->handle('POST /instances/{id}/events', ['id' => 'x'], []));
        self::assertSame(422, $missing->status);
        self::assertSame('validation_error', $missing->code);
        self::assertSame(['fields' => ['event' => ["Das Feld 'event' ist erforderlich."]]], $missing->details);

        $status = self::error($this->api->handle('GET /instances', query: ['status' => 'kaputt']));
        self::assertSame(['status' => ["Unbekannter Status 'kaputt'."]], $status->details['fields'] ?? null);

        $version = self::error($this->api->handle('GET /workflows/{def}/versions/{version}', ['def' => 'antrag', 'version' => 'eins']));
        self::assertSame(422, $version->status);

        $notFound = self::error($this->api->handle('GET /instances/{id}', ['id' => 'x']));
        self::assertSame(404, $notFound->status);
        self::assertSame('not_found', $notFound->code);
        self::assertSame(['error' => ['code' => 'not_found', 'message' => $notFound->message]], $notFound->toResult()->payload);
    }

    public function testDeletingGivesNoBody(): void
    {
        self::ok($this->api->handle('POST /templates/{id}', ['id' => 'mail'], ['name' => 'Mail', 'type' => 'email']));

        $deleted = self::ok($this->api->handle('DELETE /templates/{id}', ['id' => 'mail']));
        self::assertSame(204, $deleted->status);
        self::assertNull($deleted->payload);
    }

    /** Nur, was zu 500 wird, geht an die Host-App; dort gehört es ins Log. */
    public function testUnexpectedErrorsAreReported(): void
    {
        $seen = [];
        $s = $this->api->services;
        $broken = self::createStub(TemplateRepositoryInterface::class);
        $broken->method('listTemplates')->willThrowException($failure = new \RuntimeException('Datenbank weg'));
        $api = new WorkflowApi(
            new ApiServices($s->engine, $s->workflows, $s->definitions, $s->instances, $broken, $s->validator, $s->actions, $s->catalog),
            report: static function (\Throwable $e) use (&$seen): void {
                $seen[] = $e;
            },
        );
        $admin = new ApiRequest(CoreApiHarness::access('admin'), ['def' => 'fehlt']);

        self::assertSame(404, self::error($api->handle('GET /workflows/{def}', $admin))->status);
        self::assertSame(500, self::error($api->handle('GET /templates', $admin))->status);
        self::assertSame([$failure], $seen);
    }

    /** Die API nennt die startende Person selbst; über den Kontext lässt sie sich nicht vorgeben. */
    public function testTheStarterIsTheRequestingPerson(): void
    {
        $this->api->h->define(['id' => 'kurz', 'startStep' => 'ende', 'steps' => ['ende' => ['type' => 'automatic']]]);
        $started = self::payload(self::ok($this->api->handle('POST /workflows/{def}/instances', ['def' => 'kurz'], ['context' => ['__startedBy' => 'u-1']], 'user')));
        self::assertIsString($started['id']);

        self::assertSame('u-2', $this->api->h->reload($started['id'])->startedBy());
    }

    public function testUnexpectedErrorsRevealNothing(): void
    {
        $error = ApiError::fromThrowable(new \RuntimeException('SQLSTATE: Passwort geheim123'));

        self::assertSame(500, $error->status);
        self::assertSame(['error' => ['code' => 'internal_error', 'message' => 'Interner Serverfehler.']], $error->toResult()->payload);
    }

    public function testTheActorReachesTheDataSourceAudit(): void
    {
        self::ok($this->api->handle('POST /data-sources/connections', [], ['id' => 'crm', 'name' => 'CRM', 'baseUrl' => 'https://api.example.org']));

        $audit = self::payload(self::ok($this->api->handle('GET /data-sources/audit')));
        self::assertIsArray($audit['entries']);
        self::assertIsArray($audit['entries'][0]);
        self::assertSame(['id' => 'u-1', 'name' => 'Admin Muster'], $audit['entries'][0]['actor']);
    }

    public function testTheRoutesFollowTheServices(): void
    {
        $keys = static fn (WorkflowApi $api): array => array_map(static fn ($r): string => $r->key, $api->routes());

        self::assertSame(Routes::routeList(), $keys(new WorkflowApi($this->api->services)));
        $without = new CoreApiHarness(withDataSources: false, withPublications: false, withApprovals: false);
        self::assertSame(Routes::routeList(false, false, false), $keys(new WorkflowApi($without->services)));
    }

    public function testRoutesCarryMethodPathAndAdminArea(): void
    {
        $byKey = [];
        foreach ((new WorkflowApi($this->api->services))->routes() as $route) {
            $byKey[$route->key] = $route;
        }

        $route = $byKey['PUT /data-sources/connections/{id}/secret'];
        self::assertSame('PUT', $route->method);
        self::assertSame('/data-sources/connections/{id}/secret', $route->path);
        self::assertTrue($route->adminOnly);
        self::assertFalse($byKey['GET /workflows']->adminOnly);
        self::assertTrue($byKey['DELETE /publications/{name}']->adminOnly);
    }
}
