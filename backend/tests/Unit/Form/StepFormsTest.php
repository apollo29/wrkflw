<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Form;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Form\FieldView;
use WorkflowEngine\Form\FormMessages;
use WorkflowEngine\Form\FormResult;
use WorkflowEngine\Form\FormTemplate;
use WorkflowEngine\Form\FormUploadContext;
use WorkflowEngine\Form\FormUploadInterface;
use WorkflowEngine\Form\FormUploadResult;
use WorkflowEngine\Form\HtmlSanitizerInterface;
use WorkflowEngine\Form\StepForms;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\CoreApiHarness;
use WorkflowEngine\Tests\Support\FixedCsrf;

/** Formulare ohne JavaScript (#45, ADR 19). */
final class StepFormsTest extends TestCase
{
    private const string URL = '/w/1?a=1&b=2';
    private const string EVIL = '"><img src=x onerror=x()>\'';

    private CoreApiHarness $api;

    /** @var list<array{mixed, FormUploadContext}> */
    private array $uploaded = [];

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
    }

    public function testAFormWithEveryFieldType(): void
    {
        $dom = $this->dom($this->forms()->show($this->start(), CoreApiHarness::access('max'), self::URL));

        self::assertSame(self::URL, self::attr($dom, '//form[@method="post"]', 'action'));
        self::assertSame('multipart/form-data', self::attr($dom, '//form', 'enctype'));
        self::assertSame('tok"en', self::attr($dom, '//input[@name="_token"]', 'value'));
        self::assertSame(['Betrag *', 'Einverstanden', 'Beleg'], self::texts($dom, '//label'));
        self::assertSame('true', self::attr($dom, '//input[@name="wf_f0"]', 'aria-required'));
        self::assertSame('checkbox', self::attr($dom, '//input[@name="wf_f1"]', 'type'));
        self::assertSame('file', self::attr($dom, '//input[@name="wf_f2"]', 'type'));
        self::assertSame(['Reise'], self::texts($dom, '//*[@class="wf-value"]'));
        self::assertSame(['Senden', 'Verwerfen'], self::texts($dom, '//button'));
        self::assertSame(['Weitere Angaben'], self::texts($dom, '//h2'));
    }

    public function testAnAcceptedFormAsksForARedirectAndCarriesTheActor(): void
    {
        $this->api->h->define(ApprovalDefinitions::spesen());
        $id = $this->start('spesen');
        $result = $this->submit($id, ['wf_f0' => '120', 'wf_f1' => '756.1', 'wf_event' => 'einreichen']);

        self::assertInstanceOf(FormResult::class, $result);
        self::assertTrue($result->accepted);
        self::assertSame(303, $result->status);
        self::assertSame($id, $result->instanceId);
        $instance = $this->api->h->reload($id);
        self::assertSame('freigabe1', $instance->currentStep);
        self::assertSame(120, $instance->context['betrag'], 'eine Zahl, kein Text (#106)');
        self::assertSame(['max'], $instance->submitters());

        $waiting = $this->dom($this->forms()->show($id, CoreApiHarness::access('max'), self::URL));
        self::assertSame(['Wartet auf eine Freigabe – es geht danach automatisch weiter.'], self::texts($waiting, '//p[@class="wf-text"]'));
        self::assertSame(self::URL, self::attr($waiting, '//a', 'href'));
        self::assertSame([], self::texts($waiting, '//form'));
        self::assertStringNotContainsString('756.1', $waiting->saveHtml());
    }

    public function testMissingInputIsShownAtTheFieldAndKeepsTheRest(): void
    {
        $dom = $this->dom($this->submit($this->start(), ['wf_f0' => ' ', 'wf_f1' => '1', 'wf_event' => 'senden']), 422);

        self::assertSame(['Bitte ausfüllen.'], self::texts($dom, '//*[@id="wf-f0-error"]'));
        self::assertSame('wf-f0-error', self::attr($dom, '//input[@name="wf_f0"]', 'aria-describedby'));
        self::assertSame('true', self::attr($dom, '//input[@name="wf_f0"]', 'aria-invalid'));
        self::assertSame('checked', self::attr($dom, '//input[@name="wf_f1"]', 'checked'));
        self::assertSame('#wf-f0', self::attr($dom, '//div[@role="alert"]//a', 'href'));
        self::assertSame(str_repeat('a', 32), self::attr($dom, '//input[@name="wf_key"]', 'value'));
    }

    public function testDateNumberAndSelect(): void
    {
        $id = $this->startWithTypes(['geburt' => '1990-02-03', 'betrag' => 12.5, 'art' => 7]);
        $dom = $this->dom($this->forms()->show($id, CoreApiHarness::access('max'), self::URL));

        self::assertSame(['date', '1990-02-03', 'JJJJ-MM-TT'], array_map(static fn (string $a): ?string => self::attr($dom, '//input[@name="wf_f0"]', $a), ['type', 'value', 'placeholder']));
        self::assertSame(['text', 'decimal', '12.5'], array_map(static fn (string $a): ?string => self::attr($dom, '//input[@name="wf_f1"]', $a), ['type', 'inputmode', 'value']));
        self::assertSame(['— Bitte wählen —', 'Reise', 'A "B" <i>'], self::texts($dom, '//select[@name="wf_f2"]/option'));
        self::assertSame('7', self::attr($dom, '//select[@name="wf_f2"]/option[@selected]', 'value'));
        self::assertSame('wf-f2', self::attr($dom, '//label[starts-with(., "Art")]', 'for'));
        self::assertSame('true', self::attr($dom, '//select', 'aria-required'));
        self::assertSame('text', self::attr($dom, '//input[@name="wf_f3"]', 'type'), 'eine Auswahl ohne Optionen bleibt ein Textfeld');

        $result = $this->submit($id, ['wf_f0' => '2000-01-31', 'wf_f1' => '1250,50', 'wf_f2' => 'reise', 'wf_f3' => 'x', 'wf_event' => 'senden']);
        self::assertInstanceOf(FormResult::class, $result);
        self::assertTrue($result->accepted);
        $context = $this->api->h->reload($id)->context;
        self::assertSame(['2000-01-31', 1250.5, 'reise'], [$context['geburt'], $context['betrag'], $context['art']]);
    }

    /** Ein Datumsfeld mit einem ungültigen Wert bliebe im Browser leer. */
    public function testInvalidInputStaysVisible(): void
    {
        $id = $this->startWithTypes(['geburt' => '1990-02-03']);
        $dom = $this->dom($this->submit($id, ['wf_f0' => '1990-02-30', 'wf_f1' => "1'000", 'wf_f2' => 'hotel', 'wf_event' => 'senden']), 422);

        self::assertSame(['text', '1990-02-30'], [self::attr($dom, '//input[@name="wf_f0"]', 'type'), self::attr($dom, '//input[@name="wf_f0"]', 'value')]);
        self::assertSame("1'000", self::attr($dom, '//input[@name="wf_f1"]', 'value'));
        self::assertSame('hotel', self::attr($dom, '//select/option[@selected]', 'value'));
        self::assertSame('wf-f2-error', self::attr($dom, '//select', 'aria-describedby'));
        self::assertCount(3, self::texts($dom, '//div[@role="alert"]//li'));
        self::assertSame('1990-02-03', $this->api->h->reload($id)->context['geburt']);
    }

    public function testNothingChosenShowsTheEmptyLine(): void
    {
        $dom = $this->dom($this->submit($this->startWithTypes(), ['wf_f2' => '', 'wf_event' => 'senden']), 422);

        self::assertSame('', self::attr($dom, '//select/option[@selected]', 'value'));
        self::assertSame(['Bitte ausfüllen.'], self::texts($dom, '//*[@id="wf-f2-error"]'));
    }

    /**
     * @param array<string, mixed> $context
     */
    private function startWithTypes(array $context = []): string
    {
        $this->api->h->define(['id' => 'arten', 'name' => 'Arten', 'startStep' => 'formular', 'steps' => [
            'formular' => ['type' => 'interactive', 'ui' => ['fields' => [
                ['name' => 'geburt', 'label' => 'Geburtsdatum', 'type' => 'date'],
                ['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number'],
                ['name' => 'art', 'label' => 'Art', 'type' => 'select', 'required' => true, 'options' => [['value' => 'reise', 'label' => 'Reise'], ['value' => 7, 'label' => 'A "B" <i>']]],
                ['name' => 'leer', 'label' => 'Leer', 'type' => 'select'],
            ]], 'transitions' => [['to' => 'ende', 'event' => 'senden', 'label' => 'Senden']]],
            'ende' => [],
        ]]);

        return $this->api->h->engine->start('arten', $context)->id;
    }

    #[DataProvider('badTokens')]
    public function testWithoutAValidTokenNothingHappens(mixed $token): void
    {
        $id = $this->start();
        $result = $this->submit($id, ['_token' => $token, 'wf_f0' => 'fremd', 'wf_event' => 'senden'], ['wf_f2' => 'x']);

        self::assertStringNotContainsString('fremd', $this->dom($result, 403)->saveHtml());
        self::assertSame('formular', $this->api->h->reload($id)->currentStep);
        self::assertArrayNotHasKey('betrag', $this->api->h->reload($id)->context);
        self::assertSame([], $this->uploaded);
    }

    /**
     * @return iterable<string, array{mixed}>
     */
    public static function badTokens(): iterable
    {
        yield 'fehlt' => [null];
        yield 'leer' => [''];
        yield 'falsch' => ['x'];
        yield 'Liste' => [['tok"en']];
    }

    public function testAnEmptyTokenOfTheHostIsAnError(): void
    {
        $this->expectException(\LogicException::class);
        $this->forms(csrf: new FixedCsrf(''))->show($this->start(), CoreApiHarness::access('max'), self::URL);
    }

    public function testAccessIsTheOneOfTheApi(): void
    {
        $id = $this->start();
        foreach ([['', null, 401], ['max', static fn (): bool => false, 403]] as [$user, $guard, $status]) {
            $forms = $this->forms(guard: $guard);
            $access = CoreApiHarness::access($user);
            $shown = $forms->show($id, $access, self::URL);
            $sent = $forms->submit($id, $access, ['_token' => 'tok"en'], [], self::URL);
            self::assertInstanceOf(ApiError::class, $shown);
            self::assertInstanceOf(ApiError::class, $sent);
            self::assertSame([$status, $status], [$shown->status, $sent->status]);
        }
        $missing = $this->forms()->show('gibt-es-nicht', CoreApiHarness::access('max'), self::URL);
        self::assertInstanceOf(ApiError::class, $missing);
        self::assertSame(404, $missing->status);
    }

    public function testADoubleClickWorksOnce(): void
    {
        $id = $this->start();
        $post = ['wf_f0' => '1', 'wf_f1' => '1', 'wf_event' => 'senden'];
        $this->submit($id, $post);
        $again = $this->submit($id, $post);

        self::assertInstanceOf(FormResult::class, $again);
        self::assertTrue($again->accepted);
        self::assertSame('zwei', $this->api->h->reload($id)->currentStep);
    }

    public function testAnOldFormDoesNotTouchTheNextStep(): void
    {
        $id = $this->start();
        $this->submit($id, ['wf_f0' => '1', 'wf_event' => 'senden']);
        $old = $this->submit($id, ['wf_f0' => 'alt', 'wf_event' => 'senden', 'wf_key' => str_repeat('b', 32)]);

        $dom = $this->dom($old, 409);
        self::assertSame(['Zwei'], self::texts($dom, '//h2'));
        self::assertStringNotContainsString('alt"', $dom->saveHtml());
        self::assertSame('zwei', $this->api->h->reload($id)->currentStep);
    }

    public function testBack(): void
    {
        $id = $this->start();
        $this->submit($id, ['wf_f0' => '7', 'wf_event' => 'senden']);
        $second = $this->dom($this->forms()->show($id, CoreApiHarness::access('max'), self::URL));
        self::assertSame(['Senden', 'Ein Schritt zurück'], self::texts($second, '//button'));

        $back = $this->submit($id, ['wf_step' => 'zwei', 'wf_back' => '1', 'wf_key' => str_repeat('c', 32)]);
        self::assertInstanceOf(FormResult::class, $back);
        self::assertTrue($back->accepted);
        $first = $this->dom($this->forms()->show($id, CoreApiHarness::access('max'), self::URL));
        self::assertSame('7', self::attr($first, '//input[@name="wf_f0"]', 'value'));
    }

    public function testADoubleClickOnBackGoesBackOnce(): void
    {
        $id = $this->start();
        $this->submit($id, ['wf_f0' => '7', 'wf_event' => 'senden']);
        $back = ['wf_step' => 'zwei', 'wf_back' => '1', 'wf_key' => str_repeat('c', 32)];
        $this->submit($id, $back);
        $again = $this->submit($id, $back);

        self::assertInstanceOf(FormResult::class, $again);
        self::assertSame([303, $id], [$again->status, $again->instanceId]);
        self::assertSame('formular', $this->api->h->reload($id)->currentStep);
    }

    public function testARejectedFileDoesNotBlockAButtonThatSkipsRequiredFields(): void
    {
        $id = $this->start();
        $result = $this->submit($id, ['wf_event' => 'verwerfen'], ['wf_f2' => 'bild.png']);

        self::assertInstanceOf(FormResult::class, $result);
        self::assertTrue($result->accepted);
        self::assertTrue($this->api->h->reload($id)->isFinished());
        self::assertArrayNotHasKey('beleg', $this->api->h->reload($id)->context);
    }

    public function testADoubleClickStoresTheFileOnceEvenIfTheStepRepeats(): void
    {
        $this->api->h->define(['id' => 'schleife', 'name' => 'S', 'startStep' => 'formular', 'steps' => [
            'formular' => [
                'type' => 'interactive',
                'ui' => ['fields' => [['name' => 'beleg', 'type' => 'file']]],
                'transitions' => [['to' => 'formular', 'event' => 'weitere'], ['to' => 'ende', 'event' => 'fertig']],
            ],
            'ende' => [],
        ]]);
        $id = $this->start('schleife');
        foreach ([1, 2] as $_) {
            $result = $this->submit($id, ['wf_event' => 'weitere'], ['wf_f0' => 'a.pdf']);
            self::assertInstanceOf(FormResult::class, $result);
            self::assertTrue($result->accepted);
        }
        self::assertCount(1, $this->uploaded);
    }

    public function testOnlyOfferedEventsAndFieldsCount(): void
    {
        $id = $this->start();
        $this->dom($this->submit($id, ['wf_f0' => '1', 'wf_event' => 'geheim']), 422);
        $this->dom($this->submit($id, ['wf_f0' => '1']), 422);
        $this->dom($this->submit($id, ['wf_f0' => ['x'], 'wf_event' => 'senden']), 422);
        $this->dom($this->submit($id, ['wf_f0' => "\xff", 'wf_event' => 'senden']), 422);
        self::assertSame('formular', $this->api->h->reload($id)->currentStep);

        // Datei-Feld und Anzeigefeld lassen sich nicht als Text setzen.
        $this->submit($id, ['wf_f0' => '1', 'wf_f2' => 'fremde-id', 'wf_f3' => 'x', 'admin' => '1', 'wf_event' => 'senden']);
        $context = $this->api->h->reload($id)->context;
        self::assertSame('zwei', $this->api->h->reload($id)->currentStep);
        self::assertArrayNotHasKey('beleg', $context);
        self::assertArrayNotHasKey('admin', $context);
        self::assertSame(0, $context['art']);
    }

    public function testUploadsGoThroughTheHost(): void
    {
        $id = $this->start();
        $send = fn (mixed $file, string $amount = '1'): FormResult|ApiError => $this->submit($id, ['wf_f0' => $amount, 'wf_event' => 'senden'], ['wf_f2' => $file]);

        $rejected = $this->dom($send('bild.png'), 422);
        self::assertSame(['Nur PDF.'], self::texts($rejected, '//*[@id="wf-f2-error"]'));
        self::assertSame('1', self::attr($rejected, '//input[@name="wf_f0"]', 'value'));
        self::assertSame(['Der Upload hat nicht geklappt. Bitte nochmals versuchen.'], self::texts($this->dom($send('kaputt'), 422), '//*[@id="wf-f2-error"]'));

        // Gespeichert, obwohl ein anderes Feld fehlt: Die Datei muss niemand nochmals wählen.
        $partial = $this->dom($send('a.pdf', ''), 422);
        self::assertSame(['Bereits hochgeladen.'], self::texts($partial, '//*[@id="wf-f2-hint"]'));
        $empty = $send(['name' => '', 'error' => UPLOAD_ERR_NO_FILE]);
        self::assertInstanceOf(FormResult::class, $empty);
        self::assertTrue($empty->accepted);

        self::assertSame('id:a.pdf', $this->api->h->reload($id)->context['beleg']);
        self::assertCount(3, $this->uploaded);
        self::assertEquals(new FormUploadContext('pdf_max_5mb', $id, 'formular', 'beleg'), $this->uploaded[0][1]);
    }

    public function testWithoutUploadsAFileFieldOnlyExplains(): void
    {
        $forms = new StepForms(new WorkflowApi($this->api->services), new FixedCsrf());
        $dom = $this->dom($forms->show($this->start(), CoreApiHarness::access('max'), self::URL));

        self::assertSame([], self::texts($dom, '//input[@type="file"]'));
        self::assertSame(['Datei-Upload nur über die Seite der Anwendung.'], self::texts($dom, '//*[@id="wf-f2-hint"]'));
    }

    public function testForeignTextsAreEscapedEverywhere(): void
    {
        $e = self::EVIL;
        $fields = array_map(
            static fn (string $type): array => ['name' => $e . $type, 'label' => $e, 'type' => $type, 'required' => true],
            ['text', 'boolean', 'file', 'display'],
        );
        $this->api->h->define(['id' => 'boese', 'name' => 'x', 'startStep' => $e, 'steps' => [
            $e => [
                'type' => 'interactive',
                'ui' => ['title' => $e, 'description' => $e, 'fields' => $fields],
                'transitions' => [['to' => 'ende', 'event' => $e, 'label' => $e]],
            ],
            'ende' => [],
        ]], validate: false);
        $context = array_fill_keys(array_map(static fn (string $t): string => $e . $t, ['text', 'boolean', 'file', 'display']), $e);
        $id = $this->start('boese', $context);
        $forms = $this->forms(csrf: new FixedCsrf($e));

        $shown = $this->dom($forms->show($id, CoreApiHarness::access('max'), $e));
        $sent = $this->dom($forms->submit($id, CoreApiHarness::access('max'), ['_token' => $e, 'wf_step' => $e, 'wf_event' => $e, 'wf_f0' => ''], ['wf_f2' => $e], $e), 422);
        foreach ([$shown, $sent] as $dom) {
            self::assertSame([], self::texts($dom, '//img'));
            self::assertSame([], self::texts($dom, '//*[@onerror]'));
        }
        self::assertSame($e, self::attr($shown, '//input[@name="wf_f0"]', 'value'));
        self::assertSame([$e], self::texts($shown, '//button'));
    }

    public function testAPageTemplateIsEscapedThenSanitized(): void
    {
        $this->template('hinweis', TemplateType::Page);
        $id = $this->start('mit-vorlage', ['name' => self::EVIL]);
        $forms = $this->forms();
        $dom = $this->dom($forms->show($id, CoreApiHarness::access('max'), self::URL));
        self::assertSame(['Hallo ' . self::EVIL], self::texts($dom, '//div[@class="wf-page"]/p'));
        self::assertSame([], self::texts($dom, '//script'));

        // Eine E-Mail-Vorlage oder eine gelöschte: Der Schritt bleibt bedienbar.
        $this->template('hinweis', TemplateType::Email);
        self::assertSame([], self::texts($this->dom($forms->show($id, CoreApiHarness::access('max'), self::URL)), '//div[@class="wf-page"]'));

        $this->expectExceptionMessage('HtmlSanitizerInterface');
        (new StepForms(new WorkflowApi($this->api->services), new FixedCsrf()))->show($id, CoreApiHarness::access('max'), self::URL);
    }

    public function testAFailedActionKeepsTheInputAndTheKey(): void
    {
        $this->api->h->actions->register('defekt', new class () implements ActionInterface {
            public function execute(WorkflowInstance $instance, Step $step): ActionResult
            {
                throw new \RuntimeException('Zugang geheim');
            }
        });
        $this->api->h->define(['id' => 'defekt', 'name' => 'D', 'startStep' => 'formular', 'steps' => [
            'formular' => [
                'type' => 'interactive',
                'action' => 'defekt',
                'ui' => ['fields' => [['name' => 'betrag']]],
                'transitions' => [['to' => 'ende', 'event' => 'senden']],
            ],
            'ende' => [],
        ]]);
        $dom = $this->dom($this->submit($this->start('defekt'), ['wf_f0' => '55', 'wf_event' => 'senden']), 503);

        self::assertCount(1, self::texts($dom, '//div[@role="alert"]'));
        self::assertStringNotContainsString('geheim', $dom->saveHtml());
        self::assertSame('55', self::attr($dom, '//input[@name="wf_f0"]', 'value'));
        self::assertSame(str_repeat('a', 32), self::attr($dom, '//input[@name="wf_key"]', 'value'));
    }

    public function testTheHostCanReplacePartsAndTexts(): void
    {
        $template = new class () extends FormTemplate {
            protected function field(FieldView $field): string
            {
                return '<section class="eigen">' . self::e($field->label) . $this->input($field) . '</section>';
            }
        };
        $forms = new StepForms(new WorkflowApi($this->api->services), new FixedCsrf(), new FormMessages(['form.expired' => 'Abgelaufen.']), $template);
        $id = $this->start();
        $dom = $this->dom($forms->submit($id, CoreApiHarness::access('max'), [], [], self::URL), 403);

        self::assertSame(['Betrag', 'Einverstanden', 'Beleg', 'Art'], self::texts($dom, '//section[@class="eigen"]'));
        self::assertSame(['Abgelaufen.'], self::texts($dom, '//div[@role="alert"]'));
    }

    /** Darf die Person den Durchlauf danach nicht mehr sehen, bleibt nur diese Seite, ohne jede Angabe. */
    public function testTheConfirmation(): void
    {
        $dom = $this->dom($this->forms()->sent(self::URL));
        self::assertSame(['Gespeichert'], self::texts($dom, '//h2'));
        self::assertSame(['Hier gibt es nichts mehr zu tun.'], self::texts($dom, '//p'));
        self::assertSame([], self::texts($dom, '//a'));
    }

    /** Der zweite Klick kommt an, wenn die Person den Durchlauf schon nicht mehr sehen darf. */
    public function testTheKeyProvesThatThePersonHasSent(): void
    {
        $id = $this->start();
        $post = ['_token' => (new FixedCsrf())->token(), 'wf_key' => str_repeat('a', 32), 'wf_step' => 'formular', 'wf_event' => 'verwerfen'];
        self::assertFalse($this->forms()->wasSent($id, $post));
        self::assertTrue($this->submit($id, ['wf_event' => 'verwerfen', 'wf_key' => $post['wf_key']])->accepted ?? null);

        self::assertTrue($this->forms()->wasSent($id, $post));
        foreach ([['wf_key' => str_repeat('b', 32)], ['wf_key' => 'a'], ['wf_key' => null], ['_token' => 'falsch'], ['_token' => null]] as $wrong) {
            self::assertFalse($this->forms()->wasSent($id, $wrong + $post));
        }
        self::assertFalse($this->forms()->wasSent('fehlt', $post));

        // Dasselbe, wenn der Guard der API den Durchlauf inzwischen sperrt.
        $closed = $this->forms(guard: static fn (): bool => false);
        $max = CoreApiHarness::access('max');
        self::assertTrue($closed->submit($id, $max, $post, [], self::URL)->accepted ?? null);
        self::assertInstanceOf(ApiError::class, $closed->submit($id, $max, ['wf_key' => str_repeat('b', 32)] + $post, [], self::URL));
        $anonymous = $this->forms()->submit($id, null, $post, [], self::URL);
        self::assertSame(401, $anonymous->status);
    }

    /** `<wf-runner>` lädt eine Datei hoch, bevor das Formular abgeht: ein Aufruf je Feld. */
    public function testASingleFileForTheRunner(): void
    {
        $id = $this->start();
        $max = CoreApiHarness::access('max');

        $result = $this->forms()->upload($id, $max, 'formular', 'beleg', 'a.pdf');
        self::assertInstanceOf(FormUploadResult::class, $result);
        self::assertSame('id:a.pdf', $result->value);
        // Die Prüfung nennt die Definition, nicht der Browser.
        self::assertEquals(new FormUploadContext('pdf_max_5mb', $id, 'formular', 'beleg'), $this->uploaded[0][1]);
        self::assertArrayNotHasKey('beleg', $this->api->h->reload($id)->context);

        foreach (['a.exe' => 'Nur PDF.', 'kaputt' => 'Der Upload hat nicht geklappt. Bitte nochmals versuchen.'] as $file => $message) {
            $result = $this->forms()->upload($id, $max, 'formular', 'beleg', $file);
            self::assertInstanceOf(FormUploadResult::class, $result);
            self::assertSame($message, $result->rejection);
        }
    }

    public function testAFileOnlyGoesToAFileFieldOfTheOpenStep(): void
    {
        $id = $this->start();
        $max = CoreApiHarness::access('max');

        foreach ([['zwei', 'beleg'], ['formular', 'betrag'], ['formular', 'fremd']] as [$step, $field]) {
            $result = $this->forms()->upload($id, $max, $step, $field, 'a.pdf');
            self::assertInstanceOf(FormUploadResult::class, $result);
            self::assertNotNull($result->rejection);
        }
        self::assertInstanceOf(ApiError::class, $this->forms()->upload($id, null, 'formular', 'beleg', 'a.pdf'));
        self::assertInstanceOf(ApiError::class, $this->forms()->upload('fehlt', $max, 'formular', 'beleg', 'a.pdf'));
        // Nach dem Ende nennt der Durchlauf noch den letzten Schritt.
        $this->submit($id, ['wf_event' => 'verwerfen']);
        $last = $this->api->h->reload($id)->currentStep;
        $result = $this->forms()->upload($id, $max, $last, 'beleg', 'a.pdf');
        self::assertInstanceOf(FormUploadResult::class, $result);
        self::assertSame('Der Ablauf ist inzwischen weiter. Hier ist der aktuelle Stand; die Angaben wurden nicht übernommen.', $result->rejection);
        self::assertSame([], $this->uploaded);
    }

    public function testAFinishedInstance(): void
    {
        $id = $this->start();
        $this->submit($id, ['wf_event' => 'verwerfen']);
        self::assertSame(InstanceStatus::Completed, $this->api->h->reload($id)->status);
        $dom = $this->dom($this->forms()->show($id, CoreApiHarness::access('max'), self::URL));

        self::assertSame(['Der Ablauf ist abgeschlossen.'], self::texts($dom, '//p[@class="wf-text"]'));
        self::assertSame([], self::texts($dom, '//a'));
    }

    // ------------------------------------------------------------ Helfer

    /**
     * @param (\Closure(): bool)|null $guard
     */
    private function forms(?FixedCsrf $csrf = null, ?\Closure $guard = null): StepForms
    {
        $seen = function (mixed $file, FormUploadContext $context): void {
            $this->uploaded[] = [$file, $context];
        };
        $uploads = new class ($seen) implements FormUploadInterface {
            /**
             * @param \Closure(mixed, FormUploadContext): void $seen
             */
            public function __construct(private readonly \Closure $seen)
            {
            }

            public function store(mixed $file, FormUploadContext $context): FormUploadResult
            {
                ($this->seen)($file, $context);

                return match (true) {
                    $file === 'kaputt' => throw new \RuntimeException('Platte voll'),
                    is_string($file) && str_ends_with($file, '.pdf') => FormUploadResult::stored('id:' . $file),
                    default => FormUploadResult::rejected('Nur PDF.'),
                };
            }
        };
        // Nur für den Test: echte Bereinigung liefert die Host-App.
        $sanitizer = new class () implements HtmlSanitizerInterface {
            public function sanitize(string $html): string
            {
                return strip_tags($html, '<p>');
            }
        };

        return new StepForms(new WorkflowApi($this->api->services, $guard), $csrf ?? new FixedCsrf(), sanitizer: $sanitizer, uploads: $uploads);
    }

    /**
     * @param array<string, mixed> $context
     */
    private function start(string $definition = 'antrag', array $context = ['art' => 0]): string
    {
        $this->api->h->define(['id' => 'antrag', 'name' => 'Antrag', 'startStep' => 'formular', 'steps' => [
            'formular' => [
                'type' => 'interactive',
                'ui' => ['title' => 'Weitere Angaben', 'fields' => [
                    ['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number', 'required' => true],
                    ['name' => 'ok', 'label' => 'Einverstanden', 'type' => 'boolean'],
                    ['name' => 'beleg', 'label' => 'Beleg', 'type' => 'file', 'handler' => 'pdf_max_5mb'],
                    ['name' => 'art', 'label' => 'Art', 'type' => 'display', 'options' => ['Reise', 'Material']],
                ]],
                'transitions' => [
                    ['to' => 'zwei', 'event' => 'senden', 'label' => 'Senden'],
                    ['to' => 'ende', 'event' => 'verwerfen', 'label' => 'Verwerfen', 'skipRequired' => true],
                ],
            ],
            'zwei' => [
                'type' => 'interactive',
                'ui' => ['title' => 'Zwei', 'back' => true, 'fields' => [['name' => 'rest', 'label' => 'Rest']]],
                'transitions' => [['to' => 'ende', 'event' => 'senden', 'label' => 'Senden']],
            ],
            'ende' => [],
        ]]);
        $this->api->h->define(['id' => 'mit-vorlage', 'name' => 'V', 'startStep' => 'a', 'steps' => [
            'a' => ['type' => 'interactive', 'ui' => ['template' => 'hinweis'], 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
            'ende' => [],
        ]], validate: false);

        return $this->api->h->engine->start($definition, $context)->id;
    }

    private function template(string $id, TemplateType $type): void
    {
        $this->api->h->templates->saveTemplate(new Template($id, $id, $type, '', '<p>Hallo {{ name }}</p><script>x()</script>'));
    }

    /**
     * @param array<string, mixed> $post
     * @param array<string, mixed> $files
     */
    private function submit(string $id, array $post, array $files = []): FormResult|ApiError
    {
        return $this->forms()->submit(
            $id,
            CoreApiHarness::access('max'),
            $post + ['_token' => 'tok"en', 'wf_step' => 'formular', 'wf_key' => str_repeat('a', 32)],
            $files,
            self::URL,
        );
    }

    private function dom(FormResult|ApiError $result, int $status = 200): \Dom\HTMLDocument
    {
        self::assertInstanceOf(FormResult::class, $result, $result instanceof ApiError ? $result->message : '');
        self::assertSame($status, $result->status);
        self::assertFalse($result->accepted);

        return \Dom\HTMLDocument::createFromString('<!doctype html><meta charset="utf-8">' . $result->html, \Dom\HTML_NO_DEFAULT_NS);
    }

    /**
     * @return list<string>
     */
    private static function texts(\Dom\HTMLDocument $dom, string $xpath): array
    {
        $out = [];
        $nodes = (new \Dom\XPath($dom))->query($xpath);
        foreach ($nodes as $node) {
            $out[] = trim((string) $node->textContent);
        }

        return $out;
    }

    private static function attr(\Dom\HTMLDocument $dom, string $xpath, string $name): ?string
    {
        $node = (new \Dom\XPath($dom))->query($xpath)->item(0);
        self::assertInstanceOf(\Dom\Element::class, $node, $xpath);

        return $node->getAttribute($name);
    }
}
