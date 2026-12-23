<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Form;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Form\FieldOptions;

final class FieldOptionsTest extends TestCase
{
    /** Dieselben Fälle prüft der Client (`runner-model.spec.ts`). */
    public function testTheSharedExamples(): void
    {
        $file = json_decode((string) file_get_contents(dirname(__DIR__, 4) . '/docs/schema/options.examples.json'), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($file);
        self::assertIsArray($file['examples']);
        self::assertGreaterThan(10, count($file['examples']));
        foreach ($file['examples'] as $example) {
            self::assertIsArray($example);
            self::assertSame($example['label'], FieldOptions::label($example['options'], $example['value']), (string) json_encode($example));
        }
    }

    public function testChoicesOfASelect(): void
    {
        $file = json_decode((string) file_get_contents(dirname(__DIR__, 4) . '/docs/schema/options.examples.json'), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($file);
        self::assertIsArray($file['choices']);
        foreach ($file['choices'] as $example) {
            self::assertIsArray($example);
            $choices = array_map(static fn (array $c): array => [$c['text'], $c['label']], FieldOptions::choices($example['options']));
            self::assertSame($example['choices'], $choices, (string) json_encode($example));
        }
    }
}
