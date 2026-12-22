<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests;

use Illuminate\Contracts\Config\Repository;
use Illuminate\Filesystem\Filesystem;
use Illuminate\Foundation\Vite;
use Illuminate\Log\Events\MessageLogged;
use Illuminate\Support\Facades\Blade;
use Illuminate\Support\Facades\Event;
use Illuminate\Support\Facades\Gate;
use Illuminate\Support\Facades\Route;
use Illuminate\View\ViewException;
use PHPUnit\Framework\Attributes\DataProvider;
use WorkflowEngine\Laravel\Tests\Support\DiskUploads;
use WorkflowEngine\Laravel\Tests\Support\Person;

/** Blade-Komponenten: Elemente, Skript und veröffentlichte Dateien (#46). */
final class ViewTest extends TestCase
{
    private string $public;

    protected function defineEnvironment($app): void
    {
        parent::defineEnvironment($app);
        $this->public = sys_get_temp_dir() . '/wrkflw-' . bin2hex(random_bytes(6));
        $app->usePublicPath($this->public);
    }

    protected function tearDown(): void
    {
        (new Filesystem())->deleteDirectory($this->public);
        parent::tearDown();
    }

    /**
     * @return iterable<string, array{string, string}>
     */
    public static function elements(): iterable
    {
        yield 'runner' => ['runner :instance-id="$x"', '<wf-runner instance-id="{x}" api-base="/wrkflw/api">'];
        yield 'approval' => ['approval :approval-id="$x"', '<wf-approval approval-id="{x}" api-base="/wrkflw/api">'];
        yield 'approvals' => ['approvals detail-url="/freigaben/{id}"', '<wf-approvals api-base="/wrkflw/api" detail-url="/freigaben/{id}">'];
        yield 'overview' => ['overview :new-url="$x"', '<wf-overview api-base="/wrkflw/api" new-url="{x}">'];
        yield 'editor' => ['editor :definition-id="$x" data-url="/w/{id}"', '<wf-editor api-base="/wrkflw/api" definition-id="{x}" data-url="/w/{id}">'];
        yield 'templates' => ['templates type="page"', '<wf-templates api-base="/wrkflw/api" type="page">'];
        yield 'instances' => ['instances :status="$x"', '<wf-instances api-base="/wrkflw/api" status="{x}">'];
        yield 'publication-manager' => ['publication-manager', '<wf-publication-manager api-base="/wrkflw/api">'];
        yield 'source-manager' => ['source-manager area="models"', '<wf-source-manager api-base="/wrkflw/api" area="models">'];
    }

    #[DataProvider('elements')]
    public function testEachElementIsEscaped(string $tag, string $expected): void
    {
        $evil = '"><img src=x onerror=x()>\'&';
        $html = $this->render("<x-wrkflw::{$tag} />", ['x' => $evil]);

        self::assertStringContainsString(str_replace('{x}', e($evil), $expected), $html);
        self::assertStringNotContainsString('<img', $html);
    }

    /** Die Reiter sieht nur, wer die Seiten dahinter öffnen darf. */
    public function testTheNavigationNeedsTheRightOfTheAdministration(): void
    {
        $tag = '<x-wrkflw::admin-nav current="instances" :overview-url="$x" />';
        $evil = '"><img src=x>';
        self::assertStringNotContainsString('wf-admin-nav', $this->render($tag, ['x' => $evil]));
        $this->actingAs(Person::of(7, 'Alex'));
        self::assertStringNotContainsString('wf-admin-nav', $this->render($tag, ['x' => $evil]));

        Gate::define('wrkflw.admin', static fn (Person $p): bool => $p->getKey() === 8);
        self::assertStringNotContainsString('wf-admin-nav', $this->render($tag, ['x' => $evil]));
        $this->actingAs(Person::of(8, 'Kim'));
        self::assertStringContainsString('<wf-admin-nav api-base="/wrkflw/api" current="instances" overview-url="' . e($evil) . '">', $this->render($tag, ['x' => $evil]));
    }

    /** `{id}` in einer Adresse ist Sache des Elements; Blade lässt es stehen. */
    public function testAnOwnApiGroup(): void
    {
        self::assertStringContainsString('<wf-overview api-base="/t/a/wrkflw">', $this->render('<x-wrkflw::overview api-base="/t/a/wrkflw" />'));

        $this->set('api.enabled', false);
        self::assertStringContainsString('<wf-overview api-base="/x">', $this->render('<x-wrkflw::overview api-base="/x" />'));
        $this->expectException(ViewException::class);
        $this->expectExceptionMessage('api-base');
        $this->render('<x-wrkflw::overview />');
    }

    public function testTheRunnerLinksTheFormWithoutJavaScript(): void
    {
        self::assertStringNotContainsString('noscript', $this->render('<x-wrkflw::runner instance-id="a" />'));

        $this->set('forms.view', 'formular');
        self::assertStringContainsString('<noscript><p><a href="/wrkflw/formular/a%2Fb">Ohne JavaScript weiter</a></p></noscript>', $this->render('<x-wrkflw::runner instance-id="a/b" />'));
        self::assertStringContainsString('href="/t/a/1"', $this->render('<x-wrkflw::runner instance-id="1" form-url="/t/a/1" />'));

        $this->set('forms.enabled', false);
        self::assertStringNotContainsString('noscript', $this->render('<x-wrkflw::runner instance-id="a" />'));
    }

    public function testScriptAndSettings(): void
    {
        $this->artisanOk('vendor:publish --tag=wrkflw-assets');
        self::assertFileExists($this->public . '/vendor/wrkflw/THIRD-PARTY-LICENSES.txt');
        $this->service(Vite::class)->useCspNonce('n-1');
        $html = $this->render('<x-wrkflw::scripts />');

        self::assertMatchesRegularExpression('~<script type="module" src="http://localhost/vendor/wrkflw/wf-laravel\.js\?v=[0-9a-f]{12}" data-turbo-track="reload" data-navigate-track\s+nonce="n-1"\s*></script>~', $html);
        self::assertSame([], $this->settings($html));

        $this->set('forms.uploads', DiskUploads::class);
        $this->set('files', ['url' => '/dateien/{value}', 'origins' => ['https://d.example.org']]);
        $this->set('messages', ['runner.back' => '"Zurück"']);
        self::assertSame([
            'uploadUrl' => '/wrkflw/formular/{id}/datei',
            'fileUrl' => '/dateien/{value}',
            'fileOrigins' => ['https://d.example.org'],
            'messages' => ['runner.back' => '"Zurück"'],
        ], $this->settings($this->render('<x-wrkflw::scripts />')));

        $own = $this->render('<x-wrkflw::scripts nonce="n-2" locale="fr-CH" :messages="[\'runner.back\' => \'Retour\']" upload-url="/t/a/{id}/datei" />');
        self::assertStringContainsString('nonce="n-2"', $own);
        self::assertSame(['/t/a/{id}/datei', 'fr-CH', ['runner.back' => 'Retour']], [
            $this->settings($own)['uploadUrl'] ?? null,
            $this->settings($own)['locale'] ?? null,
            $this->settings($own)['messages'] ?? null,
        ]);
    }

    /** Ohne Token scheiterte jede schreibende Anfrage; ohne den Unterordner fände niemand die API. */
    public function testTokenAndSubfolderOfTheRequest(): void
    {
        $this->set('forms.uploads', DiskUploads::class);
        Route::middleware('web')->get('/seite', static fn (): string => Blade::render('<x-wrkflw::scripts /><x-wrkflw::runner instance-id="1" />'));
        $html = (string) $this->withServerVariables(['SCRIPT_NAME' => '/app/index.php', 'SCRIPT_FILENAME' => '/srv/app/index.php'])
            ->withSession(['_token' => 'token-1'])->get('http://localhost/app/seite')->assertOk()->getContent();

        self::assertSame(['csrf' => 'token-1', 'uploadUrl' => '/app/wrkflw/formular/{id}/datei'], $this->settings($html));
        self::assertStringContainsString('api-base="/app/wrkflw/api"', $html);
    }

    /** Nach einem Update des Pakets müssen die Dateien neu veröffentlicht werden. */
    public function testOutdatedFilesAreReportedInDebugMode(): void
    {
        $this->artisanOk('vendor:publish --tag=laravel-assets');
        file_put_contents($this->public . '/vendor/wrkflw/manifest.json', '{"wf-laravel.js":"alt"}');
        // Sonst stünde die alte Datei unter der neuen Fassung im Zwischenspeicher.
        self::assertStringContainsString('wf-laravel.js?v=alt"', $this->render('<x-wrkflw::scripts />'));

        $this->service(Repository::class)->set('app.debug', true);
        try {
            $this->render('<x-wrkflw::scripts />');
            self::fail('Veraltete Dateien blieben unbemerkt.');
        } catch (ViewException $e) {
            self::assertStringContainsString('vendor:publish --tag=wrkflw-assets', $e->getMessage());
        }
        $this->set('assets', 'https://cdn.example.org/wrkflw/');
        self::assertMatchesRegularExpression('~src="https://cdn\.example\.org/wrkflw/wf-laravel\.js\?v=[0-9a-f]{12}"~', $this->render('<x-wrkflw::scripts />'));
    }

    /** In Produktion läuft die Seite weiter; das Log nennt den Befehl, einmal am Tag. */
    public function testOutdatedFilesAreLoggedOnceInProduction(): void
    {
        $this->service(Repository::class)->set('app.debug', false);
        /** @var \ArrayObject<int, string> $warnings */
        $warnings = new \ArrayObject();
        Event::listen(static function (MessageLogged $entry) use ($warnings): void {
            $warnings[] = $entry->level . ': ' . $entry->message;
        });
        $this->artisanOk('vendor:publish --tag=wrkflw-assets');
        $this->render('<x-wrkflw::scripts />');
        self::assertCount(0, $warnings);

        file_put_contents($this->public . '/vendor/wrkflw/manifest.json', '{"wf-laravel.js":"alt"}');
        foreach ([1, 2] as $_) {
            $this->laravel()->forgetScopedInstances();
            self::assertStringContainsString('?v=alt"', $this->render('<x-wrkflw::scripts />'));
        }
        self::assertCount(1, $warnings);
        self::assertStringStartsWith('warning: ', (string) $warnings[0]);
        self::assertStringContainsString('vendor:publish --tag=wrkflw-assets --force', (string) $warnings[0]);

        $this->travel(25)->hours();
        $this->render('<x-wrkflw::scripts />');
        self::assertCount(2, $warnings);
    }

    /** Eine Warnung darf die Seite nicht kosten. */
    public function testABrokenCacheDoesNotBreakThePage(): void
    {
        $this->service(Repository::class)->set(['app.debug' => false, 'cache.default' => 'fehlt']);
        self::assertStringContainsString('wf-laravel.js', $this->render('<x-wrkflw::scripts />'));
    }

    public function testTheViewsCanBeCached(): void
    {
        $this->artisanOk('view:cache');
        $this->artisanOk('view:clear');
    }

    private function set(string $key, mixed $value): void
    {
        $this->service(Repository::class)->set('wrkflw.' . $key, $value);
        $this->laravel()->forgetScopedInstances();
    }

    /**
     * @param array<string, mixed> $data
     */
    private function render(string $template, array $data = []): string
    {
        return Blade::render($template, $data);
    }

    /**
     * @return array<array-key, mixed>
     */
    private function settings(string $html): array
    {
        self::assertSame(1, preg_match('/<meta name="wrkflw-config" content="([^"]*)">/', $html, $m));
        $settings = json_decode(html_entity_decode($m[1], ENT_QUOTES | ENT_HTML5), true, flags: JSON_THROW_ON_ERROR);

        return is_array($settings) ? $settings : [];
    }
}
