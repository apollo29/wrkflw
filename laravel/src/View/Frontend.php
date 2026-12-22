<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\View;

use Illuminate\Contracts\Cache\Factory as CacheFactory;
use Illuminate\Contracts\Foundation\Application;
use Illuminate\Foundation\Vite;
use Illuminate\Http\Request;
use Illuminate\Log\LogManager;
use Illuminate\Routing\UrlGenerator;
use Illuminate\View\ComponentAttributeBag;
use WorkflowEngine\Form\FormMessages;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Laravel\Support\Settings;

/**
 * Was die Blade-Komponenten brauchen: Adressen, Skript und Einstellungen der Web Components.
 *
 * @internal
 */
final readonly class Frontend
{
    public const string ASSETS = 'vendor/wrkflw';
    private const string SCRIPT = 'wf-laravel.js';

    public function __construct(
        private Application $app,
        private Settings $settings,
        private FormMessages $messages,
    ) {
    }

    /** Ergänzt `api-base` mit der Adresse der mitgelieferten API. */
    public function attributes(ComponentAttributeBag $attributes): ComponentAttributeBag
    {
        if ($attributes->has('api-base')) {
            return $attributes;
        }
        if (!$this->settings->bool('api.enabled', true)) {
            throw ConfigurationException::apiDisabled();
        }

        return $attributes->merge(['api-base' => $this->path($this->settings->text('api.prefix') ?? 'wrkflw/api')]);
    }

    /** Der Durchlauf als Formular ohne JavaScript; null, wenn die App diese Seite nicht eingerichtet hat. */
    public function formUrl(string $instanceId): ?string
    {
        return $this->settings->text('forms.view') === null ? null : $this->formPath(rawurlencode($instanceId));
    }

    public function message(string $key): string
    {
        return $this->messages->get($key);
    }

    /**
     * Die Fassung steht in der Adresse: Browser laden nach einem Update neu, Turbo die ganze Seite.
     */
    public function script(): string
    {
        $shipped = self::version(dirname(__DIR__, 2) . '/resources/dist');
        $base = $this->settings->text('assets');
        if ($base !== null) {
            return rtrim($base, '/') . '/' . self::SCRIPT . '?v=' . $shipped;
        }
        $published = self::version($this->app->publicPath(self::ASSETS));
        if ($published !== $shipped) {
            $outdated = ConfigurationException::assetsOutdated();
            if ($this->app->hasDebugModeEnabled()) {
                throw $outdated;
            }
            $this->warnOnceADay($outdated->getMessage());
        }

        return $this->app->make(UrlGenerator::class)->asset(self::ASSETS . '/' . self::SCRIPT) . '?v=' . ($published ?? $shipped);
    }

    public function nonce(): ?string
    {
        return $this->app->make(Vite::class)->cspNonce();
    }

    /**
     * Einstellungen für `wf-laravel.js` als JSON. Leeres fehlt.
     *
     * @param array<array-key, mixed>|null $messages
     */
    public function config(?array $messages, ?string $locale, ?string $uploadUrl, ?string $fileUrl): string
    {
        $request = $this->app->make(Request::class);

        return json_encode((object) array_filter([
            'csrf' => $request->hasSession() ? $request->session()->token() : null,
            'uploadUrl' => $uploadUrl ?? ($this->settings->text('forms.uploads') === null ? null : $this->formPath('{id}/datei')),
            'fileUrl' => $fileUrl ?? $this->settings->text('files.url'),
            'fileOrigins' => $this->settings->strings('files.origins'),
            'messages' => $messages ?? $this->settings->named('messages'),
            'locale' => $locale ?? $this->settings->text('locale'),
        ], static fn (mixed $value): bool => $value !== null && $value !== []), JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    /** Die Seite läuft weiter, auch wenn der Cache der App gerade nicht antwortet. */
    private function warnOnceADay(string $message): void
    {
        try {
            if ($this->app->make(CacheFactory::class)->store()->add('wrkflw.assets-outdated', true, 86_400)) {
                $this->app->make(LogManager::class)->channel($this->settings->text('log.channel'))->warning($message);
            }
        } catch (\Throwable) {
            // Ohne Cache liesse sich die Warnung nicht drosseln.
        }
    }

    private function formPath(string $path): ?string
    {
        return $this->settings->bool('forms.enabled', true)
            ? $this->path(trim($this->settings->text('forms.prefix') ?? 'wrkflw/formular', '/') . '/' . $path)
            : null;
    }

    /** Ohne Host: Hinter einem Proxy, den Laravel nicht kennt, stimmte dessen Schema oft nicht. */
    private function path(string $path): string
    {
        return $this->app->make(Request::class)->getBaseUrl() . '/' . trim($path, '/');
    }

    private static function version(string $dir): ?string
    {
        $file = $dir . '/manifest.json';
        $manifest = is_file($file) ? json_decode((string) file_get_contents($file), true) : null;
        $version = is_array($manifest) ? $manifest[self::SCRIPT] ?? null : null;

        return is_string($version) ? $version : null;
    }
}
