<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Engine;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Engine\FieldValueCheck;
use WorkflowEngine\Engine\RequiredFieldCheck;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Tests\Support\EngineHarness;

/** Datum, Zahl und Auswahl: Der Server prüft, was er speichert (#106, ADR 27). */
final class FieldValuesTest extends TestCase
{
    private const array FIELDS = [
        ['name' => 'geburt', 'type' => 'date', 'required' => true],
        ['name' => 'betrag', 'type' => 'number'],
        ['name' => 'art', 'type' => 'select', 'options' => [['value' => 'reise', 'label' => 'Reise'], ['value' => false, 'label' => 'Keine']]],
        ['name' => 'name', 'type' => 'text'],
    ];

    private EngineHarness $h;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
    }

    public function testEveryExampleIsStoredOrRejected(): void
    {
        $file = json_decode((string) file_get_contents(dirname(__DIR__, 4) . '/docs/schema/field-values.examples.json'), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($file);
        self::assertIsArray($file['examples']);
        foreach ($file['examples'] as $example) {
            self::assertIsArray($example);
            $text = (string) json_encode($example, JSON_UNESCAPED_UNICODE);
            $id = $this->start([array_intersect_key($example, ['type' => 1, 'options' => 1]) + ['name' => 'wert']]);
            try {
                $this->h->engine->handleEvent($id, 'weiter', ['wert' => $example['input']]);
                self::assertArrayHasKey('stored', $example, 'hätte er ablehnen müssen: ' . $text);
                self::assertSame($example['stored'], $this->context($id)['wert'], $text);
            } catch (InputRejectedException $e) {
                self::assertArrayNotHasKey('stored', $example, 'hätte er annehmen müssen: ' . $text);
                self::assertSame(['wert'], array_keys($e->fields));
                self::assertArrayNotHasKey('wert', $this->context($id), $text);
            }
        }
    }

    public function testAllErrorsComeAtOnceAndOnlyValidValuesAreStored(): void
    {
        $id = $this->start(self::FIELDS, ['betrag' => 5]);

        $errors = $this->reject($id, ['betrag' => "1'000", 'art' => 'hotel', 'name' => 'Max']);

        self::assertSame(['geburt' => RequiredFieldCheck::FILL, 'betrag' => FieldValueCheck::NUMBER, 'art' => FieldValueCheck::CHOICE], $errors, 'in der Reihenfolge der Felder');
        $context = $this->context($id);
        self::assertSame([5, 'Max'], [$context['betrag'], $context['name']], 'der frühere Wert bleibt, gültige daneben gelten');
        self::assertArrayNotHasKey('art', $context);
        self::assertSame('frage', $this->h->reload($id)->currentStep);
        self::assertSame(['geburt', 'betrag', 'art'], $this->h->repo->lastHistory($id)->detail['rejected'] ?? null);
    }

    /** Sonst hiesse es «Bitte ausfüllen», obwohl etwas dasteht. */
    public function testAnInvalidRequiredValueSaysWhatIsWrong(): void
    {
        $id = $this->start(self::FIELDS, ['geburt' => '1990-02-03']);

        self::assertSame(['geburt' => FieldValueCheck::DATE], $this->reject($id, ['geburt' => '30.2.1990']));
        self::assertSame(['geburt' => RequiredFieldCheck::FILL], $this->reject($id, ['geburt' => '']));
    }

    public function testTooManyDigitsAreNotRoundedSilently(): void
    {
        self::assertSame(['betrag' => FieldValueCheck::DIGITS], $this->reject($this->start(self::FIELDS), ['geburt' => '1990-02-03', 'betrag' => '1234567890.1234567']));
    }

    public function testSkipRequiredGoesOnAndDropsInvalidValues(): void
    {
        $id = $this->start(self::FIELDS, ['betrag' => 5]);

        self::assertSame('abbruch', $this->h->engine->handleEvent($id, 'abbrechen', ['betrag' => 'x', 'geburt' => 'x', 'name' => 'Max'])->currentStep);
        $context = $this->context($id);
        self::assertSame([5, 'Max', false], [$context['betrag'], $context['name'], isset($context['geburt'])]);
    }

    /** Startwerte prüft beim Start niemand, etwa aus der Adresse eines öffentlichen Links. */
    public function testStoredValuesAreCheckedEvenWhenTheyAreNotSent(): void
    {
        $id = $this->start(self::FIELDS, ['geburt' => 'bald', 'betrag' => '12,50', 'art' => 'fremd', 'name' => "1'000"]);

        self::assertSame(['geburt' => FieldValueCheck::DATE, 'art' => FieldValueCheck::CHOICE], $this->reject($id, []));
        $context = $this->context($id);
        self::assertSame([null, 12.5, null, "1'000"], [$context['geburt'], $context['betrag'], $context['art'], $context['name']], 'Ungültiges geleert, Zahl als Zahl, Text unverändert');
    }

    /** Eine Oberfläche, die das Feld nicht zeigt, kann es nicht berichtigen: Freiwilliges hält nur einmal auf. */
    public function testAnInvalidStoredValueNeverBlocksForever(): void
    {
        $id = $this->start(self::FIELDS, ['geburt' => '1990-02-03', 'art' => 'fremd']);

        self::assertSame(['art' => FieldValueCheck::CHOICE], $this->reject($id, []));
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter')->currentStep);
        self::assertNull($this->context($id)['art']);

        $id = $this->start(self::FIELDS, ['geburt' => 'bald']);
        self::assertSame(['geburt' => FieldValueCheck::DATE], $this->reject($id, []));
        self::assertSame(['geburt' => RequiredFieldCheck::FILL], $this->reject($id, []), 'wie jedes leere Pflichtfeld');
        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['geburt' => '1990-02-03'])->currentStep);
    }

    /** Wer das Feld mitschickt, kann es berichtigen; bis dahin bleibt der alte Wert für das Formular stehen. */
    public function testAStoredValueStaysWhileTheFieldIsSentInvalid(): void
    {
        $id = $this->start(self::FIELDS, ['geburt' => '3.2.1990']);

        self::assertSame(['geburt' => FieldValueCheck::DATE], $this->reject($id, ['geburt' => '3.2.1990']));
        self::assertSame('3.2.1990', $this->context($id)['geburt']);
    }

    /** «Abbrechen» prüft nichts und verändert nichts. */
    public function testSkipRequiredLeavesStoredValuesAlone(): void
    {
        $id = $this->start(self::FIELDS, ['geburt' => 'bald', 'betrag' => '5']);

        self::assertSame('abbruch', $this->h->engine->handleEvent($id, 'abbrechen')->currentStep);
        self::assertSame(['bald', '5'], [$this->context($id)['geburt'], $this->context($id)['betrag']]);
    }

    /** Null und «Nein» sind Angaben. */
    public function testZeroAndFalseCountAsFilled(): void
    {
        $id = $this->start([
            ['name' => 'zahl', 'type' => 'number', 'required' => true],
            ['name' => 'art', 'type' => 'select', 'required' => true, 'options' => [['value' => false, 'label' => 'Nein']]],
        ]);

        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['zahl' => '0', 'art' => 'false'])->currentStep);
        self::assertSame([0, false], array_values(array_intersect_key($this->context($id), ['zahl' => 1, 'art' => 1])));
    }

    /** Ein Bestätigungscode darf mit 0 beginnen. */
    public function testACodeStaysText(): void
    {
        $id = $this->start([['name' => 'otpCode', 'type' => 'number']]);
        $this->h->engine->handleEvent($id, 'weiter', ['otpCode' => '012345']);

        self::assertSame('012345', $this->context($id)['otpCode']);
    }

    public function testDisplayAndUndeclaredFieldsAreNotChecked(): void
    {
        $id = $this->start([['name' => 'x', 'type' => 'display'], ['type' => 'number'], 'kaputt', ['name' => 'y', 'type' => ['number']]]);

        self::assertSame('ok', $this->h->engine->handleEvent($id, 'weiter', ['x' => 'a', 'z' => 'b', 'y' => 'c'])->currentStep);
        self::assertSame('c', $this->context($id)['y']);
    }

    /**
     * @param list<mixed>          $fields
     * @param array<string, mixed> $context
     */
    private function start(array $fields, array $context = []): string
    {
        $this->h->define(['id' => 'f', 'startStep' => 'frage', 'steps' => [
            'frage' => ['type' => 'interactive', 'ui' => ['fields' => $fields], 'transitions' => [
                ['to' => 'ok', 'event' => 'weiter'],
                ['to' => 'abbruch', 'event' => 'abbrechen', 'skipRequired' => true],
            ]],
            'ok' => [],
            'abbruch' => [],
        ]]);

        return $this->h->engine->start('f', $context)->id;
    }

    /**
     * @param array<string, mixed> $payload
     *
     * @return array<string, string>
     */
    private function reject(string $id, array $payload): array
    {
        try {
            $this->h->engine->handleEvent($id, 'weiter', $payload);
        } catch (InputRejectedException $e) {
            return $e->fields;
        }
        self::fail('Hätte abgelehnt werden müssen.');
    }

    /**
     * @return array<string, mixed>
     */
    private function context(string $id): array
    {
        return $this->h->reload($id)->context;
    }
}
