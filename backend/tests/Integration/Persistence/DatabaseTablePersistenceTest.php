<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use Illuminate\Database\Schema\Blueprint;
use WorkflowEngine\Model\ChangeOrigin;
use WorkflowEngine\Model\Condition;
use WorkflowEngine\Model\ConditionOperator;
use WorkflowEngine\Model\DataGateway;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Model\DataModelRegistry;
use WorkflowEngine\Model\Field;
use WorkflowEngine\Model\FieldType;
use WorkflowEngine\Model\Record;
use WorkflowEngine\Model\StaticDataModelSource;
use WorkflowEngine\Persistence\DatabaseTablePersistence;
use WorkflowEngine\Persistence\PersistenceRegistry;
use WorkflowEngine\Persistence\Rows;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

/** Datenmodelle über eine echte Tabelle der Host-App (F-129). */
final class DatabaseTablePersistenceTest extends IntegrationTestCase
{
    private DataModel $model;

    private DatabaseTablePersistence $persistence;

    private DataGateway $gateway;

    private ChangeOrigin $origin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->schema()->create('test_antrag', static function (Blueprint $t): void {
            $t->increments('antrag_id');
            $t->string('status', 40)->default('offen');
            $t->decimal('betrag', 10, 2)->nullable();
            $t->string('kontakt_mail', 200)->nullable();
            $t->date('geprueft_am')->nullable();
            $t->dateTime('geaendert_um')->nullable();
            $t->boolean('dringend')->default(false);
            $t->boolean('archiviert')->default(false);
            $t->string('iban', 40)->nullable();
        });
        $this->connection()->table('test_antrag')->insert([
            ['antrag_id' => 1, 'status' => 'offen', 'betrag' => '1250.00', 'kontakt_mail' => 'p@example.org', 'geprueft_am' => null, 'dringend' => 1, 'archiviert' => 0, 'iban' => 'CH00 0000'],
            ['antrag_id' => 2, 'status' => 'offen', 'betrag' => '500.50', 'kontakt_mail' => '', 'geprueft_am' => '2026-10-01', 'dringend' => 0, 'archiviert' => 0, 'iban' => null],
            ['antrag_id' => 3, 'status' => 'offen', 'betrag' => '9000.00', 'kontakt_mail' => 'x@example.org', 'geprueft_am' => null, 'dringend' => 0, 'archiviert' => 1, 'iban' => null],
        ]);

        $this->model = new DataModel(
            name: 'antrag',
            label: 'Anträge',
            idField: 'id',
            fields: [
                new Field('id', 'ID', FieldType::Number, 'antrag_id'),
                Field::text('status', 'Status')->asWritable(),
                Field::number('betrag', 'Betrag'),
                Field::text('mail', 'E-Mail', 'kontakt_mail'),
                Field::date('geprueft_am', 'Geprüft am')->asWritable(),
                Field::datetime('geaendert_um', 'Geändert um')->asWritable(),
                Field::bool('dringend', 'Dringend')->asWritable(),
            ],
            source: 'test_antrag',
            subset: ['archiviert' => 0],
            canUpdate: true,
            canCreate: true,
        );
        $this->persistence = new DatabaseTablePersistence($this->connection(), new \DateTimeZone('Europe/Zurich'));
        $this->gateway = new DataGateway(
            new DataModelRegistry([new StaticDataModelSource([$this->model])]),
            new PersistenceRegistry(['db' => $this->persistence]),
        );
        $this->origin = new ChangeOrigin('antrag-pruefung', 3, 'inst-1', 'speichern');
    }

    public function testLoadMapsColumnsAndTypesAndHidesUndescribedColumns(): void
    {
        $record = $this->gateway->load('antrag', '1');

        self::assertNotNull($record);
        self::assertSame([
            'id' => '1',
            'status' => 'offen',
            'betrag' => 1250,
            'mail' => 'p@example.org',
            'geprueft_am' => null,
            'geaendert_um' => null,
            'dringend' => true,
        ], $record->values);
        self::assertArrayNotHasKey('iban', $record->values);
        self::assertNull($this->gateway->load('antrag', '3'), 'ausserhalb der Teilmenge');
        self::assertNull($this->gateway->load('antrag', '99'));
    }

    public function testFindWithConditions(): void
    {
        $ids = fn (Condition ...$conditions): array => array_map(
            static fn (Record $r): string => $r->id,
            $this->gateway->find('antrag', array_values($conditions)),
        );

        self::assertSame(['1', '2'], $ids(new Condition('status', ConditionOperator::Eq, 'offen')));
        self::assertSame(['1'], $ids(new Condition('betrag', ConditionOperator::Gt, 1000)));
        self::assertSame(['2'], $ids(new Condition('mail', ConditionOperator::Empty)));
        self::assertSame(['2'], $ids(new Condition('geprueft_am', ConditionOperator::Le, '2026-10-31')));
        self::assertSame(['1'], $ids(new Condition('dringend', ConditionOperator::Eq, true)));
        self::assertCount(1, $this->gateway->find('antrag', [], limit: 1));
    }

    /**
     * Ohne Wert gilt die Semantik von SQL wie in 3.x: Ein Vergleich mit NULL trifft nichts,
     * «ungleich» nur Zeilen ohne Wert (`IS NULL OR <> NULL`).
     */
    public function testConditionsWithoutValueKeepTheSemanticsOf3x(): void
    {
        $ids = fn (Condition $condition): array => array_map(
            static fn (Record $r): string => $r->id,
            $this->gateway->find('antrag', [$condition]),
        );

        self::assertSame([], $ids(new Condition('geprueft_am', ConditionOperator::Eq)));
        self::assertSame(['1'], $ids(new Condition('geprueft_am', ConditionOperator::Ne)));
        foreach ([ConditionOperator::Lt, ConditionOperator::Le, ConditionOperator::Gt, ConditionOperator::Ge] as $operator) {
            self::assertSame([], $ids(new Condition('geprueft_am', $operator)), $operator->value);
            self::assertSame([], $ids(new Condition('betrag', $operator)), $operator->value);
        }
    }

    public function testUpdateWritesOnlyChangedFieldsAndConvertsTypes(): void
    {
        $record = $this->gateway->load('antrag', '1');
        self::assertNotNull($record);

        $result = $this->gateway->save(
            $record->with('status', 'freigegeben')
                ->with('geprueft_am', '2026-10-31')
                ->with('geaendert_um', '2026-10-31T14:32:05+01:00')
                ->with('dringend', false),
            $this->origin,
        );

        self::assertTrue($result->written);
        $row = $this->row(1);
        self::assertSame('freigegeben', $row['status']);
        self::assertSame('2026-10-31', $row['geprueft_am']);
        self::assertSame('2026-10-31 14:32:05', $row['geaendert_um']);
        self::assertSame('0', (string) self::scalar($row['dringend']));
        self::assertSame('CH00 0000', $row['iban'], 'nicht beschriebene Spalten bleiben unberührt');

        $again = $this->gateway->load('antrag', '1');
        self::assertNotNull($again);
        self::assertSame('2026-10-31T14:32:05+01:00', $again->get('geaendert_um'));
        self::assertFalse($this->gateway->save($again->with('status', 'freigegeben'), $this->origin)->written);
    }

    public function testRecordsOutsideTheSubsetCannotBeUpdated(): void
    {
        self::assertFalse($this->persistence->update($this->model, '3', ['status' => 'x'], $this->origin));
        self::assertSame('offen', $this->row(3)['status']);
    }

    public function testCreateSetsTheSubsetAndReturnsTheGeneratedId(): void
    {
        $result = $this->gateway->save(Record::create('antrag')->with('status', 'neu')->with('dringend', true), $this->origin);

        self::assertTrue($result->created);
        self::assertMatchesRegularExpression('/^\d+$/', $result->id);
        $row = $this->row((int) $result->id);
        self::assertSame('neu', $row['status']);
        self::assertSame('0', (string) self::scalar($row['archiviert']));
        self::assertSame('1', (string) self::scalar($row['dringend']));
    }

    private static function scalar(mixed $value): string|int|float|bool|null
    {
        self::assertTrue($value === null || is_scalar($value));

        return $value;
    }

    /**
     * @return array<string, mixed>
     */
    private function row(int $id): array
    {
        $row = $this->connection()->table('test_antrag')->where('antrag_id', $id)->first();
        self::assertNotNull($row);

        return Rows::of($row);
    }
}
