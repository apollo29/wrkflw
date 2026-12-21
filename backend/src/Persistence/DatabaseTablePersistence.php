<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use WorkflowEngine\Contracts\PersistenceInterface;
use WorkflowEngine\Model\ChangeOrigin;
use WorkflowEngine\Model\Condition;
use WorkflowEngine\Model\ConditionOperator;
use WorkflowEngine\Model\DataModel;
use WorkflowEngine\Model\DataModelException;
use WorkflowEngine\Model\Field;
use WorkflowEngine\Model\FieldType;

/**
 * Persistenz für eine Tabelle der Host-App über den Query-Builder (F-129, ADR 17).
 *
 * - Tabelle = `DataModel::sourceName()`, Spalten = `Field::storageName()`.
 * - Bezeichner kommen aus Datenmodellen (Code der Host-App oder geprüfte Admin-Eingabe);
 *   sie werden gegen ein einfaches Muster geprüft, der Builder quotiert sie. Werte laufen
 *   ausschliesslich über gebundene Parameter.
 * - Die Teilmenge des Modells gilt bei jedem Vorgang; beim Anlegen wird sie gesetzt.
 * - Ja/Nein wird 0/1, ein Zeitpunkt `Y-m-d H:i:s` in der eingestellten Zeitzone.
 */
readonly class DatabaseTablePersistence implements PersistenceInterface
{
    private const string IDENTIFIER = '/^[A-Za-z_][A-Za-z0-9_]*$/';

    private \DateTimeZone $timezone;

    public function __construct(private Connection $db, ?\DateTimeZone $timezone = null)
    {
        $this->timezone = $timezone ?? new \DateTimeZone(date_default_timezone_get());
    }

    public function load(DataModel $model, string $id): ?array
    {
        $row = $this->scope($model, $id)->first($this->selectList($model));

        return $row === null ? null : $this->fromStorage($model, Rows::of($row));
    }

    public function find(DataModel $model, array $conditions, int $limit): array
    {
        $query = $this->subset($model);
        foreach ($conditions as $condition) {
            $this->condition($query, $model->field($condition->field), $condition);
        }

        return array_map(
            fn (array $row): array => $this->fromStorage($model, $row),
            Rows::all($query
                ->orderBy($this->column($model->idFieldDefinition()->storageName()))
                ->limit(max(1, $limit))
                ->get($this->selectList($model))),
        );
    }

    public function update(DataModel $model, string $id, array $values, ChangeOrigin $origin): bool
    {
        return $this->db->transaction(function () use ($model, $id, $values): bool {
            $idColumn = $this->column($model->idFieldDefinition()->storageName());
            if ($this->scope($model, $id)->lockForUpdate()->first([$idColumn]) === null) {
                return false;
            }

            if ($values !== []) {
                $sets = [];
                foreach ($values as $name => $value) {
                    $field = $model->field($name);
                    $sets[$this->column($field->storageName())] = $this->toStorage($field, $value);
                }
                $this->scope($model, $id)->update($sets);
            }

            return true;
        });
    }

    public function create(DataModel $model, ?string $id, array $values, ChangeOrigin $origin): string
    {
        $row = [];
        if ($id !== null) {
            $row[$this->column($model->idFieldDefinition()->storageName())] = $id;
        }
        foreach ($values as $name => $value) {
            $field = $model->field($name);
            $row[$this->column($field->storageName())] = $this->toStorage($field, $value);
        }
        foreach ($model->subset as $column => $value) {
            $row[$this->column($column)] = $this->plainValue($value);
        }

        if ($id !== null) {
            $this->table($model)->insert($row);

            return $id;
        }

        return (string) $this->table($model)->insertGetId($row);
    }

    private function table(DataModel $model): Builder
    {
        return $this->db->table($this->column($model->sourceName()));
    }

    /** Alle Datensätze der Teilmenge. */
    private function subset(DataModel $model): Builder
    {
        $query = $this->table($model);
        foreach ($model->subset as $column => $value) {
            $query->where($this->column($column), $this->plainValue($value));
        }

        return $query;
    }

    /** Genau ein Datensatz in der Teilmenge. */
    private function scope(DataModel $model, string $id): Builder
    {
        return $this->subset($model)->where($this->column($model->idFieldDefinition()->storageName()), $id);
    }

    private function condition(Builder $query, Field $field, Condition $condition): void
    {
        $column = $this->column($field->storageName());
        if (!$condition->operator->needsValue()) {
            match ($condition->operator) {
                ConditionOperator::Empty => $query->where(static fn (Builder $q) => $q->whereNull($column)->orWhere($column, '')),
                default => $query->where(static fn (Builder $q) => $q->whereNotNull($column)->where($column, '<>', '')),
            };

            return;
        }

        $value = $this->toStorage($field, $field->normalize($condition->value));
        if ($value === null) {
            // Wie SQL mit `? = NULL` (3.x): Ein Vergleich mit NULL trifft nichts, «ungleich»
            // (`IS NULL OR <> NULL`) nur Zeilen ohne Wert. Der Builder würde `= null` zu
            // `IS NULL` machen und bei `<` usw. werfen; `whereIn([])` ergibt «trifft nichts».
            $condition->operator === ConditionOperator::Ne
                ? $query->whereNull($column)
                : $query->whereIn($column, []);

            return;
        }

        $condition->operator === ConditionOperator::Ne
            ? $query->where(static fn (Builder $q) => $q->whereNull($column)->orWhere($column, '<>', $value))
            : $query->where($column, $condition->operator->value, $value);
    }

    /**
     * Spalten mit dem Feldnamen als Alias.
     *
     * @return list<string>
     */
    private function selectList(DataModel $model): array
    {
        return array_values(array_map(
            fn (Field $f): string => $this->column($f->storageName()) . ' as ' . $this->column($f->name),
            $model->fields,
        ));
    }

    /**
     * @param array<array-key, mixed> $row
     *
     * @return array<string, mixed>
     */
    private function fromStorage(DataModel $model, array $row): array
    {
        $values = [];
        foreach ($model->fields as $name => $field) {
            $value = $row[$name] ?? null;
            if ($field->type === FieldType::DateTime && is_string($value) && $value !== '') {
                $value = (new \DateTimeImmutable($value, $this->timezone))->format(\DATE_ATOM);
            }
            $values[$name] = $value;
        }

        return $values;
    }

    private function toStorage(Field $field, mixed $value): mixed
    {
        if ($value === null) {
            return null;
        }

        return match ($field->type) {
            FieldType::Bool => $value ? 1 : 0,
            FieldType::DateTime => is_string($value)
                ? (new \DateTimeImmutable($value))->setTimezone($this->timezone)->format('Y-m-d H:i:s')
                : $value,
            default => $value,
        };
    }

    private function plainValue(string|int|float|bool|null $value): string|int|float|null
    {
        return is_bool($value) ? (int) $value : $value;
    }

    /** Prüft einen Bezeichner aus dem Datenmodell; quotieren tut der Builder. */
    private function column(string $identifier): string
    {
        if (preg_match(self::IDENTIFIER, $identifier) !== 1) {
            throw new DataModelException("Ungültiger Bezeichner '{$identifier}'.");
        }

        return $identifier;
    }
}
