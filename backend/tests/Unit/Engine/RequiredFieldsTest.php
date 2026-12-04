<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Engine\RequiredFieldCheck;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\EngineHarness;

/**
 * Pflichtfelder an interaktiven Schritten (ADR 15): ein Feld mit `required: true` muss
 * gefüllt sein, eine Checkbox angehakt, sonst bleibt der Schritt stehen und die Meldung
 * gehört ans Feld. Ein Übergang mit `skipRequired` (etwa «Abbrechen») prüft nicht.
 */
final class RequiredFieldsTest extends TestCase
{
    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
    }

    /**
     * @param list<array<string, mixed>> $fields
     * @param array<string, mixed>       $context
     */
    private function start(array $fields, array $context = []): string
    {
        $this->h->define([
            'id' => 'f',
            'startStep' => 'frage',
            'steps' => [
                'frage' => [
                    'type' => 'interactive',
                    'ui' => ['fields' => $fields],
                    'transitions' => [
                        ['to' => 'ok', 'event' => 'weiter'],
                        ['to' => 'abbruch', 'event' => 'abbrechen', 'skipRequired' => true],
                    ],
                ],
                'ok' => [],
                'abbruch' => [],
            ],
        ]);

        return $this->h->engine->start('f', $context)->id;
    }

    public function testAnUncheckedRequiredCheckboxKeepsTheStep(): void
    {
        $id = $this->start([['name' => 'zustimmung', 'type' => 'boolean', 'label' => 'Einverstanden', 'required' => true]]);

        try {
            $this->h->engine->handleEvent($id, 'weiter', ['zustimmung' => false]);
            self::fail('Ohne Haken hätte der Schritt stehen bleiben müssen.');
        } catch (InputRejectedException $e) {
            self::assertSame(['zustimmung' => RequiredFieldCheck::CONFIRM], $e->fields);
        }

        $stored = $this->h->reload($id);
        self::assertSame('frage', $stored->currentStep);
        self::assertSame(InstanceStatus::WaitingEvent, $stored->status);
        $last = $this->h->repo->lastHistory($id);
        self::assertSame(HistoryKind::Event, $last->kind);
        self::assertSame(['zustimmung'], $last->detail['rejected'] ?? null);
    }

    public function testAMissingCheckboxIsRejectedToo(): void
    {
        $id = $this->start([['name' => 'zustimmung', 'type' => 'boolean', 'required' => true]]);

        $this->expectException(InputRejectedException::class);
        $this->h->engine->handleEvent($id, 'weiter');
    }

    public function testAStringTrueIsNotACheckedBox(): void
    {
        $id = $this->start([['name' => 'zustimmung', 'type' => 'boolean', 'required' => true]]);

        $this->expectException(InputRejectedException::class);
        $this->h->engine->handleEvent($id, 'weiter', ['zustimmung' => 'true']);
    }

    public function testACheckedBoxMovesOn(): void
    {
        $id = $this->start([['name' => 'zustimmung', 'type' => 'boolean', 'required' => true]]);

        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['zustimmung' => true])->currentStep);
    }

    public function testAnEventWithSkipRequiredDoesNotCheck(): void
    {
        $id = $this->start([['name' => 'zustimmung', 'type' => 'boolean', 'required' => true]]);

        self::assertSame('abbruch', $this->h->engine->handleEvent($id, 'abbrechen')->currentStep);
    }

    public function testTextFieldsMustNotBeBlank(): void
    {
        $id = $this->start([
            ['name' => 'name', 'type' => 'text', 'required' => true],
            ['name' => 'notiz', 'type' => 'text'],
        ]);

        try {
            $this->h->engine->handleEvent($id, 'weiter', ['name' => '   ', 'notiz' => '']);
            self::fail('Ein leeres Pflichtfeld hätte abgelehnt werden müssen.');
        } catch (InputRejectedException $e) {
            self::assertSame(['name' => RequiredFieldCheck::FILL], $e->fields);
        }

        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['name' => 'Anna'])->currentStep);
    }

    public function testAnUploadedFileInTheContextCounts(): void
    {
        $fields = [['name' => 'beleg', 'type' => 'file', 'required' => true]];

        $ohne = $this->start($fields);
        try {
            $this->h->engine->handleEvent($ohne, 'weiter');
            self::fail('Ohne Datei hätte der Schritt stehen bleiben müssen.');
        } catch (InputRejectedException $e) {
            self::assertSame(['beleg' => RequiredFieldCheck::UPLOAD], $e->fields);
        }

        $mit = $this->start($fields, ['beleg' => 'datei-17']);
        self::assertSame('ok', $this->h->engine->handleEvent($mit, 'weiter')->currentStep);
    }

    public function testDisplayFieldsAndNonTrueFlagsAreNeverRequired(): void
    {
        $id = $this->start([
            ['name' => 'anzeige', 'type' => 'display', 'required' => true],
            ['name' => 'frei', 'type' => 'text', 'required' => 'ja'],
        ]);

        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter')->currentStep);
    }

    public function testSkipRequiredRoundTripsAndNeedsAnEvent(): void
    {
        $def = DefinitionParser::fromArray([
            'id' => 'f',
            'startStep' => 'a',
            'steps' => [
                'a' => ['type' => 'interactive', 'transitions' => [['to' => 'b', 'event' => 'x', 'skipRequired' => true]]],
                'b' => [],
            ],
        ]);
        self::assertTrue($def->step('a')->transitions[0]->skipRequired);
        self::assertTrue($def->step('a')->transitions[0]->toArray()['skipRequired']);

        $this->expectException(InvalidDefinitionException::class);
        DefinitionParser::fromArray([
            'id' => 'f',
            'startStep' => 'a',
            'steps' => ['a' => ['transitions' => [['to' => 'b', 'skipRequired' => true]]], 'b' => []],
        ]);
    }
}
