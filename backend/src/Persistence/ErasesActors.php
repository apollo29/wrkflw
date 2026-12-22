<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Query\Builder;
use Illuminate\Database\QueryException;
use WorkflowEngine\Exception\DatabaseFailure;

/**
 * Gemeinsames beim Entfernen einer Person (ADR 21).
 *
 * @internal
 */
trait ErasesActors
{
    /** Zeilen je Portion. */
    private const int ERASE_PORTION = 200;

    /**
     * Geht passende Zeilen nach `id` in Portionen durch; was unterdessen dazukommt, findet der
     * nächste Durchgang.
     *
     * @param list<string>               $columns samt `id`
     * @param \Closure(Builder): Builder $where
     *
     * @return \Generator<int, non-empty-list<array<string, mixed>>>
     */
    private function portions(string $table, array $columns, \Closure $where): \Generator
    {
        $last = null;
        do {
            $query = $where($this->db->table($this->names->of($table))->select($columns))
                ->when($last !== null, static fn (Builder $q): Builder => $q->where('id', '>', $last))
                ->orderBy('id')
                ->limit(self::ERASE_PORTION)
                // In einer Transaktion des Hosts sähe ein gewöhnliches Lesen einen alten Stand (#62).
                ->when($this->db->transactionLevel() > 0, static fn (Builder $q): Builder => $q->lockForUpdate());
            $rows = Rows::all($query->get());
            if ($rows === []) {
                return;
            }
            yield $rows;
            $last = $rows[count($rows) - 1]['id'];
        } while (count($rows) === self::ERASE_PORTION);
    }

    /**
     * `QueryException` nennt in der Meldung alle Werte der Abfrage, hier also ID und Name, und
     * auch der Treiber nennt manchmal welche.
     *
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    private function withoutValues(\Closure $work): mixed
    {
        try {
            return $work();
        } catch (QueryException $e) {
            throw DatabaseFailure::of($e);
        }
    }
}
