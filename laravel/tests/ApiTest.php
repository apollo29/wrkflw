<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Contracts\Routing\Registrar;
use Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Routing\RouteCollection;
use Illuminate\Routing\Router;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Testing\TestResponse;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Api\Routes;
use WorkflowEngine\Contracts\AdminTriggerRepositoryInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Laravel\Access\WorkflowStart;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Laravel\Http\ApiFormat;
use WorkflowEngine\Laravel\Http\ApiRoutes;
use WorkflowEngine\Laravel\Tests\Support\PdfUploads;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Laravel\Tests\Support\TeamRoles;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Rest\AdminTrigger;

/** Die REST-API als Laravel-Routen: Übersetzung, Fehlerformat, Sitzung. Rechte siehe AccessTest. */
final class ApiTest extends TestCase
{
    /** @var array<string, array<string, mixed>> */
    private const array FORM = [
        'eingabe' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'betrag', 'label' => 'Betrag']]], 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
        'ende' => [],
    ];

    /** Jede Route der Engine gibt es, unter dem Präfix und mit der Middleware der Einstellungen. */
    public function testEveryRouteOfTheEngineIsRegistered(): void
    {
        $found = [];
        foreach (Route::getRoutes()->getRoutes() as $route) {
            $key = $route->getAction('wrkflw');
            if (is_string($key)) {
                self::assertStringStartsWith('wrkflw/api/', $route->uri());
                self::assertEqualsCanonicalizing(['web', 'auth', ApiFormat::class], $route->gatherMiddleware());
                $found[] = $key;
            }
        }

        self::assertSame(Routes::routeList(), $found);
    }

    public function testAPersonRunsAWorkflow(): void
    {
        $this->define('antrag', self::FORM);
        Gate::define('wrkflw.start', static fn (Person $p, WorkflowStart $s): bool => $s->definitionId === 'antrag');
        $this->actingAs(Person::of(7, 'Alex'));

        $id = $this->api('POST', '/workflows/antrag/instances', ['subjectType' => 'antrag', 'subjectId' => '5'])->assertCreated()->json('id');
        self::assertIsString($id);
        $this->api('GET', "/instances/{$id}/current-step")
            ->assertOk()
            ->assertHeader('Cache-Control', 'no-store, private')
            ->assertJsonPath('step', 'eingabe');

        // Dieselbe Idempotency-Key wirkt einmal.
        foreach ([1, 2] as $_) {
            $this->api('POST', "/instances/{$id}/events", ['event' => 'weiter', 'payload' => ['betrag' => ' 12 ']], ['Idempotency-Key' => 'k1'])
                ->assertOk()
                ->assertJsonPath('status', 'completed');
        }
        $saved = $this->saved($id);
        self::assertSame(['user:7'], $saved?->submitters());
        self::assertSame('user:7', $saved->startedBy());
    }

    /** Laravel kürzt Texte und macht aus '' null. Vorlagen und Formulare müssen ankommen, wie sie sind. */
    public function testTheBodyArrivesUnchanged(): void
    {
        $this->admin();
        $body = ['name' => 'Info', 'type' => 'page', 'subject' => '', 'body' => "  <p>Hallo</p>\n"];
        $response = $this->withMiddleware([TrimStrings::class, ConvertEmptyStringsToNull::class])->api('POST', '/templates/info', $body);

        $response->assertCreated()->assertJsonPath('body', $body['body'])->assertJsonPath('subject', '');
    }

    /** Nur JSON zählt; ein Formular einer fremden Seite könnte sonst Felder setzen. */
    public function testAFormPostIsRefused(): void
    {
        $this->admin();
        $this->post('/wrkflw/api/templates/info', ['name' => 'X'])->assertStatus(422)->assertJsonPath('error.code', 'validation_error');
        $this->raw('/templates/info', '{"name":"X","body":"Y"}', 'text/plain')->assertStatus(422);
        self::assertNull($this->service(TemplateRepositoryInterface::class)->findTemplate('info'));
    }

    public function testAnUnreadableBodyIsRefusedWithoutItsContent(): void
    {
        $this->admin();
        foreach (['{"name":"Geheim', '["Geheim"]', '"Geheim"'] as $raw) {
            $response = $this->raw('/templates/info', $raw)->assertStatus(422)->assertJsonPath('error.code', 'validation_error');
            self::assertStringNotContainsString('Geheim', (string) $response->getContent());
        }
        $this->api('POST', '/templates/info', ['name' => 5])
            ->assertStatus(422)
            ->assertJsonPath('error.details.fields', ['name' => ["'name' muss ein Text sein."]]);
        self::assertNull($this->service(TemplateRepositoryInterface::class)->findTemplate('info'));

        $this->raw('/templates/info', '')->assertCreated();
    }

    /** Wer nicht darf, erfährt das, nicht den Fehler im Body. */
    public function testTheRightIsCheckedBeforeTheBody(): void
    {
        $this->define('antrag', self::FORM);
        $this->raw('/workflows/antrag/instances', '{')->assertUnauthorized();

        $this->actingAs(Person::of(7, 'Alex'));
        $this->raw('/workflows/antrag/instances', '{')->assertForbidden();
        $this->raw('/templates/info', '{')->assertForbidden();
        $this->raw('/instances/fehlt/events', '{')->assertNotFound();

        Gate::define('wrkflw.start', static fn (Person $p, WorkflowStart $s): bool => true);
        $this->raw('/workflows/antrag/instances', '{')->assertStatus(422);
        $this->api('POST', '/workflows/antrag/instances', ['subjectId' => 5])
            ->assertStatus(422)
            ->assertJsonPath('error.details.fields.subjectId', ["'subjectId' muss ein Text sein."]);
    }

    /**
     * @return TestResponse<\Symfony\Component\HttpFoundation\Response>
     */
    private function raw(string $path, string $body, string $type = 'application/json'): TestResponse
    {
        return $this->call('POST', '/wrkflw/api' . $path, server: ['CONTENT_TYPE' => $type, 'HTTP_ACCEPT' => 'application/json'], content: $body);
    }

    public function testErrorsHaveTheFormatOfTheEngine(): void
    {
        $this->admin();
        $this->api('GET', '/workflows/fehlt')->assertNotFound()->assertJsonPath('error.code', 'not_found');
        $this->api('GET', '/instances?status=quatsch')->assertStatus(422)->assertJsonPath('error.code', 'validation_error');
        $this->api('GET', '/publications')->assertNotFound()->assertJsonPath('error.code', 'not_found');
        $this->api('DELETE', '/data-sources/connections/fehlt')->assertNotFound();
        $this->define('antrag', self::FORM);
        $this->api('DELETE', '/workflows/antrag/versions/1')->assertStatus(409);
    }

    /** Ohne Anmeldung 401 im Fehlerformat, nie eine Umleitung auf die Anmeldeseite. */
    public function testWithoutLogin(): void
    {
        Route::get('/login', static fn (): string => 'Anmelden')->name('login');
        foreach (['application/json', 'text/html', '*/*'] as $accept) {
            $this->call('GET', '/wrkflw/api/approvals', server: ['HTTP_ACCEPT' => $accept])
                ->assertStatus(401)
                ->assertJsonPath('error.code', 'unauthorized');
        }

        // Die App rendert JSON nur für eigene Adressen; `auth` antwortet dann mit einer Umleitung.
        $this->laravel()->afterResolving(\Illuminate\Foundation\Exceptions\Handler::class, static function (\Illuminate\Foundation\Exceptions\Handler $h): void {
            $h->shouldRenderJsonWhen(static fn (): bool => false);
        });
        $this->laravel()->forgetInstance(ExceptionHandler::class);
        $this->api('GET', '/approvals')->assertStatus(401)->assertJsonPath('error.code', 'unauthorized');
    }

    /** Vergisst die App `auth`, bleibt die API trotzdem zu. */
    public function testWithoutAuthMiddleware(): void
    {
        $this->register('offen', ['web']);
        $this->getJson('/offen/approvals')->assertStatus(401)->assertJsonPath('error.code', 'unauthorized');
    }

    public function testAnExpiredSessionAnswers419(): void
    {
        $this->admin();
        $this->withSession(['_token' => 'richtig']);
        $this->laravel()->instance('env', 'production'); // In Tests prüft Laravel das Token nicht.

        $this->api('POST', '/templates/info', ['name' => 'Info'])->assertStatus(419)->assertJsonPath('error.code', 'session_expired');
        $this->api('POST', '/templates/info', ['name' => 'Info'], ['X-CSRF-TOKEN' => 'richtig'])->assertCreated();
    }

    /** Drosselung und Sitzung der App bleiben wirksam, auch wenn die Antwort neu geschrieben wird. */
    public function testHeadersOfTheAppSurvive(): void
    {
        $cookie = $this->laravel()->make(Repository::class)->get('session.cookie');
        self::assertIsString($cookie);
        $this->api('GET', '/approvals')->assertStatus(401)->assertCookie($cookie);

        $this->register('knapp', ['web', 'throttle:1,1']);
        $this->getJson('/knapp/approvals')->assertStatus(401);
        $this->getJson('/knapp/approvals')->assertStatus(429)->assertJsonPath('error.code', 'too_many_requests')->assertHeader('Retry-After');
    }

    /** `redirect()->back()` der App darf nach einem Aufruf der API nicht dort landen. */
    public function testTheApiIsNeverThePreviousPage(): void
    {
        $this->admin();
        $this->withSession(['_previous' => ['url' => 'http://localhost/seite']]);
        $this->call('GET', '/wrkflw/api/workflows')->assertOk()->assertSessionHas('_previous.url', 'http://localhost/seite');
    }

    /** Muster und Bindungen der App für `{id}` oder `{name}` gelten für ihre eigenen Routen. */
    public function testBindingsOfTheAppDoNotInterfere(): void
    {
        Route::pattern('id', '[0-9]+');
        Route::bind('id', static fn (): never => throw new \LogicException('Bindung der App'));
        $this->register('eigen', ['web', 'auth']);
        $this->admin();
        $this->service(TemplateRepositoryInterface::class)->saveTemplate(new Template('gr uß', 'Gruss', TemplateType::Page, '', '<p>Hallo</p>'));

        $this->getJson('/eigen/templates/' . rawurlencode('gr uß'))->assertOk()->assertJsonPath('name', 'Gruss');
    }

    /** In einer Gruppe der App: Ihre Platzhalter stören nicht, das Fehlerformat gilt auch für ihre Middleware. */
    public function testOwnGroup(): void
    {
        Route::middleware(['web', 'auth'])->prefix('t/{id}')->group(static function (Registrar $router): void {
            ApiRoutes::register($router);
        });
        $this->getJson('/t/5/templates/info')->assertStatus(401)->assertJsonPath('error.code', 'unauthorized');

        $this->admin();
        $this->service(TemplateRepositoryInterface::class)->saveTemplate(new Template('info', 'Info', TemplateType::Page, '', ''));
        $this->getJson('/t/5/templates/info')->assertOk()->assertJsonPath('id', 'info');
    }

    /** Nach `php artisan route:cache`: andere Suche, feste Adressen gehen vor Platzhaltern. */
    public function testCachedRoutes(): void
    {
        $routes = Route::getRoutes();
        self::assertInstanceOf(RouteCollection::class, $routes);
        foreach ($routes->getRoutes() as $route) {
            $route->prepareForSerialization();
        }
        $compiled = unserialize(serialize($routes->compile()));
        self::assertIsArray($compiled);
        $this->service(Router::class)->setCompiledRoutes($compiled);

        $this->admin();
        $this->define('antrag', self::FORM);
        $this->api('GET', '/workflows/antrag')->assertOk()->assertJsonPath('id', 'antrag');
        $this->api('POST', '/workflows/validate', ['definition' => ['id' => 'x', 'startStep' => 'ende', 'steps' => ['ende' => ['type' => 'automatic']]]])->assertOk()->assertJsonPath('valid', true);
        $this->api('GET', '/data-sources/connections/fehlt')->assertNotFound()->assertJsonPath('error.code', 'not_found');
    }

    /** Ein unerwarteter Fehler steht im Log der App, ohne Werte; die Antwort nennt nichts davon. */
    public function testUnexpectedErrorsAreReportedWithoutValues(): void
    {
        $this->admin();
        Exceptions::fake();
        Schema::drop('wf_template');

        $response = $this->api('POST', '/templates/info', ['name' => 'Info', 'body' => 'streng geheim']);
        $response->assertStatus(500)->assertExactJson(['error' => ['code' => 'internal_error', 'message' => 'Interner Serverfehler.']]);
        Exceptions::assertReportedCount(1);
        Exceptions::assertReported(static fn (DatabaseFailure $e): bool => !str_contains((string) $e, 'streng geheim'));
    }

    /** Auch wenn schon die Prüfung der Rechte scheitert, noch vor der Engine. */
    public function testAnErrorWhileCheckingTheRightsNamesNoValues(): void
    {
        $this->actingAs(Person::of(7, 'Alex'));
        Exceptions::fake();
        Schema::drop('wf_approval');
        Schema::drop('wf_task');
        Schema::drop('wf_history');
        Schema::drop('wf_instance');

        $this->api('GET', '/instances/geheime-id')->assertStatus(500)->assertExactJson(['error' => ['code' => 'internal_error', 'message' => 'Interner Serverfehler.']]);
        Exceptions::assertReported(static fn (DatabaseFailure $e): bool => !str_contains((string) $e, 'geheime-id'));
    }

    /** Trigger und Veröffentlichungen zählen auch, wenn ihre Verwaltung abgeschaltet ist. */
    public function testDeletingAWorkflowSeesTriggersAndPublications(): void
    {
        $this->admin();
        $this->laravel()->make(Repository::class)->set('wrkflw.data_sources', false);
        $this->laravel()->forgetScopedInstances();
        $this->repo()->save(DefinitionParser::fromArray(['id' => 'antrag', 'startStep' => 'eingabe', 'steps' => self::FORM]), DefinitionStatus::Inactive);
        $triggers = $this->service(AdminTriggerRepositoryInterface::class);
        $triggers->saveTrigger(new AdminTrigger('neue', 'Neue Anträge', 'antrag', [], 'antrag', []));
        $this->service(PublicationRepositoryInterface::class)->savePublication(new Publication('anmeldung', 'antrag', '', '', false, null, [], []));

        $revision = $this->api('GET', '/workflows/antrag')->assertJsonPath('deletable', true)->json('revision');
        self::assertIsString($revision);
        $path = "/workflows/antrag?revision={$revision}";
        $this->api('DELETE', $path)
            ->assertStatus(409)
            ->assertJsonPath('error.code', 'not_deletable')
            ->assertJsonPath('error.details.triggers.0.name', 'Neue Anträge')
            ->assertJsonPath('error.details.publications', ['anmeldung']);

        $triggers->deleteTrigger('neue');
        $this->service(PublicationRepositoryInterface::class)->deletePublication('anmeldung');
        $this->api('DELETE', $path)->assertNoContent();
        $this->api('GET', '/workflows/antrag')->assertNotFound();
    }

    public function testOptionalParts(): void
    {
        $this->admin();
        $this->api('GET', '/capabilities')->assertOk()->assertJson(['dataSources' => true, 'publications' => false, 'approvals' => true]);
        $this->api('GET', '/upload-handlers')->assertOk()->assertExactJson(['handlers' => []]);
        $this->api('GET', '/roles')->assertOk()->assertExactJson(['roles' => []]);

        $config = $this->laravel()->make(Repository::class);
        $config->set('wrkflw.data_sources', false);
        $config->set('wrkflw.publications.url', 'https://app.example.org/w');
        $config->set('wrkflw.uploads', PdfUploads::class);
        $config->set('wrkflw.roles', TeamRoles::class);
        $this->laravel()->forgetScopedInstances();

        $this->api('GET', '/capabilities')->assertOk()->assertJson(['dataSources' => false, 'publications' => true]);
        $this->api('GET', '/data-sources/connections')->assertNotFound();
        $this->api('GET', '/upload-handlers')->assertOk()->assertJsonPath('handlers.0.key', 'pdf');
        $this->api('GET', '/roles')->assertOk()->assertExactJson(['roles' => [['key' => 'leitung', 'label' => 'Leitung']]]);
        $this->define('antrag', self::FORM);
        $this->repo()->save(DefinitionParser::fromArray(['id' => 'person', 'inputs' => [['name' => 'person']], 'startStep' => 'eingabe', 'steps' => self::FORM]), DefinitionStatus::Active);
        $config->set('wrkflw.publications.protected_inputs', ['person']);
        $this->laravel()->forgetScopedInstances();
        $this->api('POST', '/publications', ['name' => 'x', 'definitionId' => 'person', 'title' => 'X', 'urlInputs' => ['person']])
            ->assertStatus(422)
            ->assertJsonPath('error.details.fields.urlInputs.0', "'person' darf nicht aus der Adresse kommen.");
        $this->api('POST', '/publications', ['name' => 'antrag', 'definitionId' => 'antrag', 'title' => 'Antrag'])
            ->assertCreated()
            ->assertJsonPath('url', 'https://app.example.org/w/antrag');
    }

    /** Der Editor bietet abgeschaltete Aktionen nicht an, und die Prüfung lehnt sie ab (#109). */
    public function testDisabledActions(): void
    {
        $this->admin();
        $config = $this->laravel()->make(Repository::class);
        $config->set('wrkflw.disabled_actions', ['api_call', 'otp_request']);
        $this->laravel()->forgetScopedInstances();

        $keys = array_column((array) $this->api('GET', '/actions')->assertOk()->json('actions'), 'key');
        self::assertContains('send_email', $keys);
        self::assertNotContains('api_call', $keys);
        $this->api('POST', '/workflows/x', ['definition' => ['startStep' => 'a', 'steps' => ['a' => ['action' => 'api_call']]]])
            ->assertStatus(422);

        $config->set('wrkflw.disabled_actions', ['api_cal']);
        $this->laravel()->forgetScopedInstances();
        $this->expectException(ConfigurationException::class);
        $this->expectExceptionMessage("'api_cal'");
        $this->laravel()->make(ActionRegistry::class);
    }

    public function testOnlyDraftsWhenTheAppPublishesItself(): void
    {
        $this->admin();
        $this->laravel()->make(Repository::class)->set('wrkflw.editor.drafts_only', true);
        $this->laravel()->forgetScopedInstances();
        $body = ['definition' => ['startStep' => 'ende', 'steps' => ['ende' => new \stdClass()]]];

        $this->api('GET', '/capabilities')->assertOk()->assertJson(['draftsOnly' => true]);
        $this->api('POST', '/workflows/x', $body)->assertStatus(422)->assertJsonStructure(['error' => ['details' => ['fields' => ['status']]]]);
        $this->api('POST', '/workflows/x', ['status' => 'draft'] + $body)->assertCreated();
    }

    /**
     * @param array<string, mixed>  $body
     * @param array<string, string> $headers
     *
     * @return TestResponse<\Illuminate\Http\Response>
     */
    private function api(string $method, string $path, array $body = [], array $headers = []): TestResponse
    {
        return $this->json($method, '/wrkflw/api' . $path, $body, $headers);
    }

    private function admin(): void
    {
        Gate::define('wrkflw.admin', static fn (Person $p): bool => $p->name === 'Sascha');
        $this->actingAs(Person::of(1, 'Sascha'));
    }

    /**
     * @param list<string> $middleware
     */
    private function register(string $prefix, array $middleware): void
    {
        Route::middleware($middleware)->prefix($prefix)->group(static fn (Registrar $router) => ApiRoutes::register($router));
    }
}
