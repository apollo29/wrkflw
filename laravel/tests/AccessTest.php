<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Auth\Access\Gate as GateContract;
use Illuminate\Contracts\Config\Repository;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Gate;
use Illuminate\Testing\TestResponse;
use WorkflowEngine\Api\Routes;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Access\WorkflowStart;
use WorkflowEngine\Laravel\Tests\Support\MailActor;
use WorkflowEngine\Laravel\Tests\Support\Person;
use WorkflowEngine\Rest\Actor;

/** Wer was darf (ADR 20): ohne Regeln der Host-App ist alles zu, ausser dem eigenen Durchlauf. */
final class AccessTest extends TestCase
{
    /** Status ohne jede Regel. Fehlt hier eine Route aus WITHOUT_ADMIN, ist sie nicht zugeordnet. */
    private const array WITHOUT_RULES = [
        'POST /workflows/{def}/instances' => 403,
        'GET /instances/{id}' => 404,
        'GET /instances/{id}/current-step' => 404,
        'POST /instances/{id}/events' => 404,
        'POST /instances/{id}/back' => 404,
        'GET /templates/{id}' => 404,
        'GET /approvals' => 200,
        'GET /approvals/{id}' => 404,
        'POST /approvals/{id}/approve' => 404,
        'POST /approvals/{id}/reject' => 404,
        'GET /tasks' => 200,
        'GET /instances/{id}/tasks' => 404,
        'POST /tasks/{id}/complete' => 404,
    ];

    private Person $alex;
    private Person $kim;
    private Person $sascha;

    protected function setUp(): void
    {
        parent::setUp();
        $this->alex = Person::of(7, 'Alex');
        $this->kim = Person::of(8, 'Kim');
        $this->sascha = Person::of(1, 'Sascha');
        $form = ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'iban', 'label' => 'IBAN', 'sensitive' => true]]], 'transitions' => [['to' => 'pruefen', 'event' => 'weiter']]];
        $this->define('antrag', ['eingabe' => $form, 'pruefen' => ['type' => 'interactive', 'ui' => ['fields' => []], 'transitions' => [['to' => 'ende', 'event' => 'fertig']]], 'ende' => []]);
        $this->define('rahmen', [
            'kind' => ['type' => 'automatic', 'action' => 'start_workflow', 'config' => ['workflowId' => 'antrag', 'waitForCompletion' => true], 'transitions' => [['to' => 'ende']]],
            'ende' => [],
        ]);
    }

    public function testWithoutRulesEverythingIsClosed(): void
    {
        $id = $this->engine()->start('antrag')->id;
        foreach (Routes::all() as $route) {
            foreach (['{id}' => $id, '{def}' => 'antrag'] as $placeholder => $value) {
                $path = str_replace([$placeholder, '{name}', '{version}'], [preg_match('~^/(approvals|tasks)~', $route->path) === 1 ? '1' : $value, 'x', '1'], $path ?? $route->path);
            }
            $status = $this->as($this->alex, $route->method, $path, ['event' => 'weiter'])->status();
            self::assertSame(self::WITHOUT_RULES[$route->key] ?? 403, $status, $route->key);
            unset($path);
            self::assertSame(in_array($route->key, Routes::WITHOUT_ADMIN, true), isset(self::WITHOUT_RULES[$route->key]), $route->key);
        }
        self::assertSame('eingabe', $this->saved($id)?->currentStep);
        self::assertCount(1, $this->db()->table('wf_instance')->get());
    }

    /** Ein fremder Durchlauf antwortet genau wie einer, den es nicht gibt. */
    public function testAForeignInstanceLooksLikeAnUnknownOne(): void
    {
        $id = $this->start($this->alex);
        $unknown = '00000000-0000-4000-8000-000000000000';
        foreach ([['GET', ''], ['GET', '/current-step'], ['POST', '/events'], ['POST', '/back']] as [$method, $path]) {
            $foreign = $this->as($this->kim, $method, "/instances/{$id}{$path}", ['event' => 'weiter'])->assertNotFound()->content();
            $missing = $this->as($this->kim, $method, "/instances/{$unknown}{$path}", ['event' => 'weiter'])->assertNotFound()->content();
            self::assertSame(str_replace($unknown, $id, $missing), $foreign);
        }
        $this->as($this->alex, 'GET', "/instances/{$id}/current-step")->assertOk();
    }

    /** Verwalten heisst nicht ins offene Formular sehen: Dort stehen auch heikle Werte. */
    public function testAnAdminSeesNoForeignForm(): void
    {
        $this->allowAdmin();
        $id = $this->start($this->alex);
        $this->as($this->alex, 'POST', "/instances/{$id}/events", ['event' => 'weiter', 'payload' => ['iban' => 'CH00']])->assertOk();

        $this->as($this->sascha, 'GET', "/instances/{$id}")->assertOk()->assertJsonMissing(['iban' => 'CH00']);
        $this->as($this->sascha, 'GET', "/instances/{$id}/history")->assertOk();
        $this->as($this->sascha, 'GET', "/instances/{$id}/current-step")->assertNotFound();
        $this->as($this->sascha, 'POST', "/instances/{$id}/events", ['event' => 'fertig'])->assertNotFound();
        $this->as($this->sascha, 'POST', "/instances/{$id}/cancel")->assertOk();
        // Auch starten braucht die eigene Regel.
        Gate::define('wrkflw.start', static fn (): bool => false);
        $this->as($this->sascha, 'POST', '/workflows/antrag/instances')->assertForbidden();
    }

    /** Fortsetzen darf, wer verwaltet; die App kann es enger oder weiter fassen, auch je Durchlauf. */
    public function testResumingHasItsOwnRule(): void
    {
        $failed = function (?string $type = null): string {
            $id = $this->start($this->alex, $type, $type === null ? null : 'a');
            $this->db()->table('wf_instance')->where('id', $id)->update(['status' => 'failed']);

            return $id;
        };
        $unknown = '00000000-0000-4000-8000-000000000000';
        $id = $failed();
        $this->as($this->alex, 'POST', "/instances/{$id}/resume")->assertForbidden();
        $this->as($this->alex, 'POST', "/instances/{$unknown}/resume")->assertForbidden();

        $this->allowAdmin();
        $this->as($this->sascha, 'POST', "/instances/{$unknown}/resume")->assertNotFound();
        $this->as($this->sascha, 'POST', "/instances/{$id}/resume")->assertOk()->assertJson(['status' => 'waiting_event']);
        $this->as($this->sascha, 'POST', "/instances/{$id}/resume")->assertConflict();
        $entry = $this->db()->table('wf_history')->where('instance_id', $id)->where('kind', 'resumed')->sole();
        self::assertIsString($entry->detail);
        self::assertSame(['actorId' => 'user:1'], json_decode($entry->detail, true));

        // Eine Regel der App gilt anstelle der Vorgabe, bei einem Unter-Ablauf für den obersten.
        Gate::define('wrkflw.resume', static fn (Person $p, WorkflowInstance $i): bool => $p->name === 'Kim' && $i->subjectType === 'team');
        $this->as($this->sascha, 'POST', '/instances/' . $failed('team') . '/resume')->assertForbidden();
        $this->as($this->kim, 'POST', '/instances/' . $failed('team') . '/resume')->assertOk();
        $this->as($this->kim, 'POST', '/instances/' . $failed() . '/resume')->assertForbidden();
    }

    /** Was die Regel zum Start sieht, ist, was gestartet wird; interne Schlüssel kommen nie an. */
    public function testTheStartRuleSeesTheWholeStart(): void
    {
        $seen = [];
        Gate::define('wrkflw.start', static function (Person $p, WorkflowStart $start) use (&$seen): bool {
            $seen[] = $start;

            return $start->subjectId === '7' && $p->name === 'Alex';
        });
        $body = ['subjectType' => 'person', 'context' => ['a' => 1, '__startedBy' => 'user:8']];
        $this->as($this->alex, 'POST', '/workflows/antrag/instances', $body + ['subjectId' => '8'])->assertForbidden();
        $id = $this->as($this->alex, 'POST', '/workflows/antrag/instances', $body + ['subjectId' => '7'])->assertCreated()->json('id');

        self::assertEquals([new WorkflowStart('antrag', 'person', '8', ['a' => 1]), new WorkflowStart('antrag', 'person', '7', ['a' => 1])], $seen);
        self::assertIsString($id);
        self::assertSame('user:7', $this->saved($id)?->startedBy());
    }

    /** Übergabe: Die App erlaubt Lesen und Weiterführen getrennt. */
    public function testRulesOfTheApp(): void
    {
        $id = $this->start($this->alex, 'team', 'a');
        Gate::define('wrkflw.view', static fn (Person $p, WorkflowInstance $i): bool => $i->subjectType === 'team');
        $this->as($this->kim, 'GET', "/instances/{$id}/current-step")->assertOk();
        // Lesen ja, weiterführen nein: Die Person kennt den Durchlauf, darum 403 statt 404.
        $this->as($this->kim, 'POST', "/instances/{$id}/events", ['event' => 'weiter'])->assertForbidden()->assertJsonPath('error.code', 'forbidden');

        Gate::define('wrkflw.continue', static fn (Person $p, WorkflowInstance $i): bool => $i->subjectType === 'team');
        $this->as($this->kim, 'POST', "/instances/{$id}/events", ['event' => 'weiter'])->assertOk();

        // Weiterführen setzt Lesen voraus.
        Gate::define('wrkflw.view', static fn (): bool => false);
        $this->as($this->kim, 'POST', "/instances/{$id}/events", ['event' => 'fertig'])->assertNotFound();
        self::assertSame('pruefen', $this->saved($id)?->currentStep);
    }

    /** Bei einem Unter-Ablauf zählt der oberste, für die Vorgabe wie für eigene Regeln. */
    public function testASubWorkflowBelongsToItsRoot(): void
    {
        $root = $this->start($this->alex, null, null, 'rahmen');
        $child = $this->saved($root)?->awaitedChildId();
        self::assertIsString($child);
        $this->as($this->alex, 'GET', "/instances/{$child}/current-step")->assertOk();
        $this->as($this->kim, 'GET', "/instances/{$child}/current-step")->assertNotFound();

        Gate::define('wrkflw.view', static fn (Person $p, WorkflowInstance $i): bool => $i->id === $root);
        $this->as($this->kim, 'GET', "/instances/{$child}/current-step")->assertOk();

        // Fehlt der oberste, gehört der Durchlauf niemandem.
        $this->db()->table('wf_instance')->where('id', $root)->delete();
        $this->as($this->alex, 'GET', "/instances/{$child}/current-step")->assertNotFound();
    }

    /** Vom Code der App gestartet: ohne Person gehört er niemandem, mit Person ihr. */
    public function testStartedByTheApp(): void
    {
        $nobody = $this->engine()->start('antrag', ['__startedBy' => 'user:7'], 'user', '7')->id;
        $this->as($this->alex, 'GET', "/instances/{$nobody}")->assertNotFound();

        $alex = $this->engine()->start('antrag', startedBy: new Actor('user:7', 'Alex'))->id;
        $this->as($this->alex, 'GET', "/instances/{$alex}")->assertOk();
        // Auch in einer Transaktion der App, wo erst nach dem Commit etwas läuft.
        DB::beginTransaction();
        $later = $this->engine()->start('antrag', startedBy: new Actor('user:7', 'Alex'))->id;
        DB::commit();
        self::assertSame('user:7', $this->saved($later)?->startedBy());
        self::assertTrue(Gate::forUser($this->alex)->allows('wrkflw.view', $this->saved($alex)));
        self::assertFalse(Gate::forUser($this->kim)->allows('wrkflw.view', $this->saved($alex)));
    }

    /** Die Vorgabe überschreibt keine Regel, auch wenn ein Provider der App früher dran ist. */
    public function testAnEarlierRuleStays(): void
    {
        $gate = new \Illuminate\Auth\Access\Gate($this->laravel(), static fn (): null => null);
        $gate->define('wrkflw.view', static fn (): bool => true);
        $this->laravel()->forgetInstance(GateContract::class);
        $this->laravel()->bind(GateContract::class, static fn (): GateContract => $gate);
        $instance = $this->engine()->start('antrag');

        self::assertTrue($this->service(GateContract::class)->forUser($this->kim)->allows('wrkflw.view', $instance));
        self::assertFalse($this->service(GateContract::class)->forUser($this->kim)->allows('wrkflw.continue', $instance));
    }

    public function testOnlyPageTemplatesWithoutAdmin(): void
    {
        $templates = $this->service(TemplateRepositoryInterface::class);
        $templates->saveTemplate(new Template('seite', 'Seite', TemplateType::Page, '', '<p>x</p>'));
        $templates->saveTemplate(new Template('mail', 'Mail', TemplateType::Email, 'x', 'y'));

        $this->as($this->alex, 'GET', '/templates/seite')->assertOk();
        $this->as($this->alex, 'GET', '/templates/mail')->assertNotFound();
        $this->allowAdmin();
        $this->as($this->sascha, 'GET', '/templates/mail')->assertOk();
    }

    /** Wer handelt, bestimmt die App; bei zwei Tabellen für Personen gäbe es sonst gleiche IDs. */
    public function testOwnActor(): void
    {
        $this->laravel()->make(Repository::class)->set('wrkflw.actor', MailActor::class);
        self::assertSame('alex@example.org', $this->saved($this->start($this->alex))?->startedBy());
    }

    private function start(Person $person, ?string $type = null, ?string $subject = null, string $workflow = 'antrag'): string
    {
        Gate::define('wrkflw.start', static fn (): bool => true);
        $id = $this->as($person, 'POST', "/workflows/{$workflow}/instances", ['subjectType' => $type, 'subjectId' => $subject])->assertCreated()->json('id');

        return is_string($id) ? $id : self::fail('Keine ID.');
    }

    private function allowAdmin(): void
    {
        Gate::define('wrkflw.admin', static fn (Person $p): bool => $p->name === 'Sascha');
    }

    /**
     * Eine eigene Anfrage: Scoped-Dienste neu wie unter Octane, dieselbe App.
     *
     * @param array<string, mixed> $body
     *
     * @return TestResponse<\Illuminate\Http\Response>
     */
    private function as(Person $person, string $method, string $path, array $body = []): TestResponse
    {
        $this->laravel()->forgetScopedInstances();

        return $this->actingAs($person)->json($method, '/wrkflw/api' . $path, $body);
    }
}
