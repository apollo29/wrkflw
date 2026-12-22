<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Auth\AuthManager;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Contracts\Routing\Registrar;
use Illuminate\Contracts\View\Factory;
use Illuminate\Foundation\Http\Middleware\ConvertEmptyStringsToNull;
use Illuminate\Foundation\Http\Middleware\TrimStrings;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Exceptions;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\Testing\TestResponse;
use Symfony\Component\HttpFoundation\Response;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Form\PageSanitizer;
use WorkflowEngine\Laravel\Http\FormRoutes;
use WorkflowEngine\Laravel\Tests\Support\DiskUploads;
use WorkflowEngine\Laravel\Tests\Support\NoImages;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Rest\Actor;

/** Formulare ohne JavaScript im Layout der App und der Upload des Runners (#46). */
final class FormTest extends TestCase
{
    protected function defineEnvironment($app): void
    {
        parent::defineEnvironment($app);
        $app->make(Repository::class)->set('wrkflw.forms', ['view' => 'app::formular', 'uploads' => DiskUploads::class]);
        $app->afterResolving('view', static function (Factory $views): void {
            $views->addNamespace('app', __DIR__ . '/views');
        });
    }

    protected function setUp(): void
    {
        parent::setUp();
        DiskUploads::$seen = [];
        $this->define('antrag', [
            'eingabe' => ['type' => 'interactive', 'ui' => ['title' => 'Antrag', 'fields' => [
                ['name' => 'betrag', 'label' => 'Betrag'],
                ['name' => 'beleg', 'label' => 'Beleg', 'type' => 'file', 'handler' => 'pdf'],
            ]], 'transitions' => [['to' => 'zwei', 'event' => 'weiter', 'label' => 'Weiter']]],
            'zwei' => ['type' => 'interactive', 'ui' => ['title' => 'Prüfen', 'back' => true, 'fields' => [['name' => 'rest', 'label' => 'Rest']]], 'transitions' => [['to' => 'ende', 'event' => 'fertig', 'label' => 'Fertig']]],
            'ende' => [],
        ]);
        $this->actingAs(Person::of(7, 'Alex'));
    }

    public function testAPersonFillsInTheFormWithoutJavaScript(): void
    {
        $id = $this->start();
        $page = $this->get("/wrkflw/formular/{$id}")->assertOk()->assertHeader('Cache-Control', 'no-store, private');
        $page->assertSee('<h1>Meine App</h1>', false)->assertSee('action="/wrkflw/formular/' . $id . '"', false);

        $this->send($id, $page, ['wf_f0' => '12', 'wf_f1' => UploadedFile::fake()->create('b.exe'), 'wf_event' => 'weiter'])
            ->assertStatus(422)->assertSee('Nur PDF.')->assertSee('value="12"', false);
        $this->send($id, $page, ['wf_f0' => '12', 'wf_f1' => UploadedFile::fake()->create('a.pdf'), 'wf_event' => 'weiter'])
            ->assertStatus(303)->assertRedirect("/wrkflw/formular/{$id}");

        $saved = $this->saved($id);
        self::assertSame('12', $saved->context['betrag'] ?? null);
        self::assertSame('d-1', $saved->context['beleg'] ?? null);
        self::assertSame(['user:7'], $saved?->submitters());
        self::assertSame('pdf', DiskUploads::$seen[0]->handler);
        $this->get("/wrkflw/formular/{$id}")->assertOk()->assertSee('Prüfen');
    }

    /** Laravel macht aus '' null; ein geleertes Feld muss trotzdem leer werden. */
    public function testAnEmptiedFieldBecomesEmpty(): void
    {
        $this->withMiddleware([TrimStrings::class, ConvertEmptyStringsToNull::class]);
        $id = $this->start(['betrag' => 'alt']);
        $page = $this->get("/wrkflw/formular/{$id}")->assertSee('value="alt"', false);
        $this->send($id, $page, ['wf_f0' => '', 'wf_event' => 'weiter'])->assertStatus(303);

        self::assertSame('', $this->saved($id)->context['betrag'] ?? null);
    }

    public function testTheRulesOfTheApiApply(): void
    {
        $id = $this->start();
        $page = $this->get("/wrkflw/formular/{$id}");
        $post = ['wf_f0' => 'fremd', 'wf_event' => 'weiter'];

        $this->actingAs(Person::of(8, 'Kim'));
        $this->get("/wrkflw/formular/{$id}")->assertNotFound();
        $this->get('/wrkflw/formular/fehlt')->assertNotFound();
        $this->send($id, $page, $post)->assertNotFound();
        $this->upload($id)->assertNotFound()->assertJsonPath('error.code', 'not_found');

        // Sehen, aber nicht weiterführen.
        Gate::define('wrkflw.view', static fn (Person $p): bool => true);
        $this->get("/wrkflw/formular/{$id}")->assertOk();
        $this->send($id, $page, $post)->assertForbidden();
        $this->upload($id)->assertForbidden();
        self::assertSame('eingabe', $this->saved($id)?->currentStep);
        self::assertSame([], DiskUploads::$seen);
    }

    /** Danach ist jemand anderes dran: eine Bestätigung statt «Nicht gefunden», ohne Angaben zum Durchlauf. */
    public function testWhoMayNotSeeTheNextStepGetsAConfirmation(): void
    {
        Gate::define('wrkflw.view', static fn (Person $p, WorkflowInstance $i): bool => $i->currentStep === 'eingabe');
        Gate::define('wrkflw.continue', static fn (Person $p, WorkflowInstance $i): bool => $i->currentStep === 'eingabe');
        $id = $this->start();
        $url = "/wrkflw/formular/{$id}";
        $page = $this->get($url)->assertOk();
        $this->send($id, $page, ['wf_f0' => '12', 'wf_event' => 'weiter'])->assertStatus(303)->assertRedirect($url);
        self::assertSame('zwei', $this->saved($id)?->currentStep);

        $done = $this->get($url)->assertOk()->assertHeader('Cache-Control', 'no-store, private')->assertSee('Meine App')->assertSee('Gespeichert');
        foreach (['Prüfen', 'zwei', '<form', 'Antrag'] as $secret) {
            $done->assertDontSee($secret, false);
        }
        $this->get($url)->assertNotFound(); // nur direkt danach

        // Der zweite Klick eines Doppelklicks.
        $this->send($id, $page, ['wf_f0' => '99', 'wf_event' => 'weiter'])->assertStatus(303);
        $this->get($url)->assertOk()->assertSee('Gespeichert');
        self::assertSame('12', $this->saved($id)->context['betrag'] ?? null);

        // Ein anderes Formular oder ein fremder Durchlauf bekommt nichts bestätigt.
        $this->send($id, $page, ['wf_key' => str_repeat('0', 32), 'wf_event' => 'weiter'])->assertNotFound();
        $this->get($url)->assertNotFound();
        $other = $this->start();
        $first = $this->get("/wrkflw/formular/{$other}");
        $this->send($other, $first, ['wf_event' => 'weiter'])->assertStatus(303);
        $this->get($url)->assertNotFound();
    }

    public function testWithoutLogin(): void
    {
        $id = $this->start();
        $this->service(AuthManager::class)->forgetGuards();
        Route::get('/login', static fn (): string => '')->name('login');

        $this->get("/wrkflw/formular/{$id}")->assertRedirect('/login');
        $this->upload($id)->assertUnauthorized()->assertJsonPath('error.code', 'unauthorized');

        // Fehlt `auth` in einer eigenen Gruppe, bleibt es trotzdem zu.
        Route::middleware('web')->prefix('offen')->group(static fn (Registrar $router) => FormRoutes::register($router));
        $this->get("/offen/{$id}")->assertUnauthorized();
    }

    /** Auch ohne die Middleware von Laravel, die in Tests immer durchlässt. */
    public function testAWrongTokenChangesNothing(): void
    {
        $id = $this->start();
        $page = $this->get("/wrkflw/formular/{$id}");
        $this->send($id, $page, ['_token' => 'falsch', 'wf_f0' => '12', 'wf_event' => 'weiter'])->assertForbidden()->assertSee('zu lange offen');
        self::assertSame('eingabe', $this->saved($id)?->currentStep);
    }

    public function testTheRunnerUploadsAFile(): void
    {
        $id = $this->start();
        $this->upload($id)->assertOk()->assertExactJson(['value' => 'd-1']);
        $this->upload($id, 'b.exe')->assertOk()->assertExactJson(['rejected' => 'Nur PDF.']);
        $this->upload($id, 'a.pdf', 'betrag')->assertOk()->assertJsonMissingPath('value');
        $this->upload($id, null)->assertOk()->assertJsonMissingPath('value');

        Exceptions::fake();
        $this->laravel()->forgetScopedInstances(); // neue Anfrage
        $this->upload($id, 'voll.pdf')->assertOk()->assertExactJson(['rejected' => 'Der Upload hat nicht geklappt. Bitte nochmals versuchen.']);
        Exceptions::assertReported(\RuntimeException::class);
    }

    /** Die Klasse der App bekommt nur ganz angekommene Dateien. */
    public function testAnIncompleteFileNeverReachesTheApp(): void
    {
        $id = $this->start();
        $path = (string) tempnam(sys_get_temp_dir(), 'wrkflw');
        $partial = new UploadedFile($path, 'a.pdf', null, UPLOAD_ERR_PARTIAL, true);
        foreach ([$partial, null, [$partial]] as $file) {
            $this->post("/wrkflw/formular/{$id}/datei", ['step' => 'eingabe', 'field' => 'beleg', 'file' => $file])
                ->assertOk()->assertJsonPath('rejected', 'Der Upload hat nicht geklappt. Bitte nochmals versuchen.');
        }
        unlink($path);
        self::assertSame([], DiskUploads::$seen);
    }

    /** Hinter einem Proxy, den Laravel nicht kennt, stünde sonst `http://` im Formular. */
    public function testTheAddressNamesNoHost(): void
    {
        $id = $this->start();
        $page = $this->get("/wrkflw/formular/{$id}");
        self::assertSame("/wrkflw/formular/{$id}", $this->send($id, $page, ['wf_event' => 'weiter'])->headers->get('Location'));

        // Liegt die App in einem Unterordner, gehört er dazu.
        $this->withServerVariables(['SCRIPT_NAME' => '/app/index.php', 'SCRIPT_FILENAME' => '/srv/app/index.php'])
            ->get("http://localhost/app/wrkflw/formular/{$id}")->assertOk()->assertSee("action=\"/app/wrkflw/formular/{$id}\"", false);
    }

    /** «Zurück» aus einem Unter-Ablauf bricht ihn ab; weiter geht es im oberen. */
    public function testBackOutOfASubWorkflowLeadsToTheParent(): void
    {
        $form = static fn (string $to, array $ui = []): array => ['type' => 'interactive', 'ui' => $ui + ['fields' => []], 'transitions' => [['to' => $to, 'event' => 'weiter']]];
        $this->define('unter', ['frage' => $form('ende', ['title' => 'Unter', 'back' => true]), 'ende' => []]);
        $this->define('haupt', [
            'a' => $form('b', ['title' => 'Haupt']),
            'b' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'unter', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
        $alex = new Actor('user:7', 'Alex');
        $parent = $this->engine()->start('haupt', startedBy: $alex)->id;
        $this->engine()->handleEvent($parent, 'weiter', actor: $alex);
        $started = $this->saved($parent)->context['startedWorkflow'] ?? null;
        $child = is_array($started) ? $started['id'] ?? null : null;
        self::assertIsString($child);

        $page = $this->get("/wrkflw/formular/{$child}")->assertOk()->assertSee('Unter');
        $this->send($child, $page, ['wf_back' => '1'])->assertRedirect("/wrkflw/formular/{$parent}");
    }

    /** Eine eigene Gruppe, etwa mit Mandant: Ziel und Umleitung bleiben darin. */
    public function testAnOwnGroupKeepsItsParameters(): void
    {
        Route::middleware(['web', 'auth'])->prefix('t/{tenant}/formular')->group(static fn (Registrar $router) => FormRoutes::register($router));
        $id = $this->start();
        $page = $this->get("/t/a/formular/{$id}")->assertSee("action=\"/t/a/formular/{$id}\"", false);
        $this->send($id, $page, ['wf_event' => 'weiter'], '/t/a/formular/')->assertRedirect("/t/a/formular/{$id}");
    }

    public function testAPageTemplateIsFiltered(): void
    {
        $long = str_repeat('<p>Absatz</p>', 3000);
        $this->service(TemplateRepositoryInterface::class)->saveTemplate(new Template('hinweis', 'Hinweis', TemplateType::Page, '', <<<HTML
            <p class="banner" style="color:red" onclick="x()">Für {{ name }}</p><a href="/hilfe" rel="opener" target="_blank">Hilfe</a>
            <a href="javascript:x()">böse</a><img src="/logo.png" alt="Logo"><form><input name="_token"></form><script>x()</script>{$long}<p>Schluss</p>
            HTML));
        $this->define('vorlage', ['a' => ['type' => 'interactive', 'ui' => ['template' => 'hinweis'], 'transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'ende' => []]);
        $id = $this->engine()->start('vorlage', ['name' => '<b>Max</b>'], startedBy: new Actor('user:7', 'Alex'))->id;

        $page = $this->get("/wrkflw/formular/{$id}")->assertOk();
        $page->assertSee('<p>Für &lt;b&gt;Max&lt;/b&gt;</p>', false)->assertSee('<p>Schluss</p>', false)->assertSee('src="/logo.png"', false);
        $html = (string) $page->getContent();
        self::assertMatchesRegularExpression('~<a (?=[^>]*href="/hilfe")(?=[^>]*rel="noopener")[^>]*>Hilfe</a>~', $html);
        foreach (['class="banner"', 'style=', 'onclick', 'javascript:', '<script', 'opener"', 'x()'] as $bad) {
            self::assertStringNotContainsString($bad, str_replace('"noopener"', '', $html), $bad);
        }

        // Ein eigener Filter läuft davor und ersetzt den des Pakets nicht.
        $this->configure('sanitizer', NoImages::class);
        $this->get("/wrkflw/formular/{$id}")->assertOk()->assertDontSee('<img', false)->assertDontSee('<script', false);
    }

    /** `<wf-runner>` und das Formular zeigen dasselbe: jedes erlaubte Element kommt durch. */
    public function testEveryAllowedElementSurvives(): void
    {
        $dropped = [];
        foreach (PageSanitizer::ALLOWED_ELEMENTS as $element) {
            if (!str_contains((new PageSanitizer())->sanitize("<{$element} title=\"t\">x</{$element}>"), 'title="t"')) {
                $dropped[] = $element;
            }
        }
        // Allein stehend verwirft sie schon der HTML-Parser.
        self::assertSame([], array_values(array_diff($dropped, ['caption', 'col', 'colgroup', 'tbody', 'td', 'tfoot', 'th', 'thead', 'tr'])));
    }

    public function testWithoutAViewThereAreOnlyUploads(): void
    {
        $this->configure('view', null);
        $id = $this->start();
        $this->get("/wrkflw/formular/{$id}")->assertNotFound();
        $this->upload($id)->assertOk();
    }

    private function configure(string $key, ?string $value): void
    {
        $this->service(Repository::class)->set('wrkflw.forms.' . $key, $value);
        $this->laravel()->forgetScopedInstances();
    }

    /**
     * @param array<string, mixed> $context
     */
    private function start(array $context = []): string
    {
        return $this->engine()->start('antrag', $context, startedBy: new Actor('user:7', 'Alex'))->id;
    }

    /**
     * @param TestResponse<Response> $page
     * @param array<string, mixed>   $post
     *
     * @return TestResponse<Response>
     */
    private function send(string $id, TestResponse $page, array $post, string $prefix = '/wrkflw/formular/'): TestResponse
    {
        preg_match_all('/<input type="hidden" name="([^"]+)" value="([^"]*)"/', (string) $page->getContent(), $m);

        return $this->post($prefix . $id, $post + array_combine($m[1], $m[2]));
    }

    /**
     * @return TestResponse<Response>
     */
    private function upload(string $id, ?string $name = 'a.pdf', string $field = 'beleg'): TestResponse
    {
        return $this->post("/wrkflw/formular/{$id}/datei", [
            'step' => 'eingabe',
            'field' => $field,
        ] + ($name === null ? [] : ['file' => UploadedFile::fake()->create($name)]));
    }
}
