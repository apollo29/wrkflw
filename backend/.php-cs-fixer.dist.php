<?php

declare(strict_types=1);

$finder = PhpCsFixer\Finder::create()
    ->in([__DIR__ . '/src', __DIR__ . '/tests', __DIR__ . '/demo'])
    // Laravel-Paket (ADR 20); es hat keinen eigenen Prüflauf für den Stil.
    ->in(array_filter(array_map(static fn (string $dir): string => dirname(__DIR__) . "/laravel/{$dir}", ['config', 'database', 'example', 'src', 'tests']), is_dir(...)))
    ->name('*.php');

return (new PhpCsFixer\Config())
    ->setRiskyAllowed(true)
    ->setRules([
        '@PSR12' => true,
        'declare_strict_types' => true,
        'array_syntax' => ['syntax' => 'short'],
        'ordered_imports' => ['sort_algorithm' => 'alpha'],
        'no_unused_imports' => true,
        'single_quote' => true,
        'trailing_comma_in_multiline' => true,
    ])
    ->setFinder($finder);
