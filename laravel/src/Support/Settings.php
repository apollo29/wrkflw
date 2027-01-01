<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Support;

use Illuminate\Contracts\Config\Repository;
use WorkflowEngine\Engine\EngineOptions;
use WorkflowEngine\Engine\ExpressionLimits;
use WorkflowEngine\Laravel\Exception\ConfigurationException;
use WorkflowEngine\Rest\RestOptions;

/**
 * Liest `config/wrkflw.php` typsicher. Werte aus `env()` sind Texte; eine falsche Angabe nennt
 * den Schlüssel. Vorgaben stehen auch hier, weil Laravel eine veröffentlichte Datei nur auf der
 * obersten Ebene ergänzt.
 *
 * @internal
 */
final readonly class Settings
{
    public function __construct(private Repository $config)
    {
    }

    public function engineOptions(): EngineOptions
    {
        return new EngineOptions(
            maxAttempts: $this->int('engine.max_attempts', 3),
            baseRetryDelaySeconds: $this->int('engine.retry_delay_seconds', 60),
            stepLimit: $this->int('engine.step_limit', 1000),
        );
    }

    public function expressionLimits(): ExpressionLimits
    {
        $default = new ExpressionLimits();

        return new ExpressionLimits(
            maxLength: $this->int('expressions.max_length', $default->maxLength),
            maxValues: $this->int('expressions.max_values', $default->maxValues),
            maxPatternLength: $this->int('expressions.max_pattern_length', $default->maxPatternLength),
            maxTextLength: $this->int('expressions.max_text_length', $default->maxTextLength),
        );
    }

    public function restOptions(): RestOptions
    {
        $default = new RestOptions();

        return new RestOptions(
            allowedHosts: $this->raw('rest.allowed_hosts') === null ? null : $this->strings('rest.allowed_hosts'),
            allowWrites: $this->bool('rest.allow_writes', $default->allowWrites),
            timeoutSeconds: $this->number('rest.timeout_seconds', $default->timeoutSeconds),
            maxResponseBytes: $this->int('rest.max_response_bytes', $default->maxResponseBytes),
            maxRedirects: $this->int('rest.max_redirects', $default->maxRedirects),
            maxResults: $this->int('rest.max_results', $default->maxResults),
        );
    }

    public function int(string $key, int $default): int
    {
        $value = $this->raw($key) ?? $default;

        return filter_var($value, FILTER_VALIDATE_INT, FILTER_NULL_ON_FAILURE)
            ?? throw ConfigurationException::expected($key, 'eine ganze Zahl');
    }

    public function bool(string $key, bool $default): bool
    {
        $value = $this->raw($key) ?? $default;

        return filter_var($value, FILTER_VALIDATE_BOOL, FILTER_NULL_ON_FAILURE)
            ?? throw ConfigurationException::expected($key, 'true oder false');
    }

    /** Leer zählt wie nicht gesetzt (`WF_MAILER=` in `.env`). */
    public function text(string $key): ?string
    {
        $value = $this->raw($key) ?? '';

        return is_string($value) ? ($value === '' ? null : $value) : throw ConfigurationException::expected($key, 'ein Text');
    }

    /**
     * @param list<string> $default
     *
     * @return list<string>
     */
    public function strings(string $key, array $default = []): array
    {
        $out = [];
        foreach ($this->raw($key) === null ? $default : $this->items($key) as $value) {
            $out[] = is_string($value) && $value !== '' ? $value : throw ConfigurationException::expected($key, 'eine Liste von Texten');
        }

        return $out;
    }

    /**
     * @param list<int> $default
     *
     * @return list<int>
     */
    public function ints(string $key, array $default): array
    {
        $out = [];
        foreach ($this->raw($key) === null ? $default : $this->items($key) as $value) {
            $out[] = is_int($value) ? $value : throw ConfigurationException::expected($key, 'eine Liste ganzer Zahlen');
        }

        return $out;
    }

    /**
     * @return array<string, string> Name => Klasse
     */
    public function named(string $key): array
    {
        $out = [];
        foreach ($this->items($key) as $name => $class) {
            if (!is_string($name) || !is_string($class)) {
                throw ConfigurationException::expected($key, "eine Liste 'name' => Klasse");
            }
            $out[$name] = $class;
        }

        return $out;
    }

    /**
     * @return array<array-key, mixed>
     */
    private function items(string $key): array
    {
        $value = $this->raw($key) ?? [];

        return is_array($value) ? $value : throw ConfigurationException::expected($key, 'eine Liste');
    }

    private function number(string $key, float $default): float
    {
        $value = $this->raw($key) ?? $default;

        return filter_var($value, FILTER_VALIDATE_FLOAT, FILTER_NULL_ON_FAILURE)
            ?? throw ConfigurationException::expected($key, 'eine Zahl');
    }

    private function raw(string $key): mixed
    {
        return $this->config->get("wrkflw.{$key}");
    }
}
