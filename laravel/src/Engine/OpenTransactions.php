<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Engine;

use Illuminate\Database\Connection;
use Illuminate\Database\DatabaseTransactionRecord;
use Illuminate\Database\DatabaseTransactionsManager;

/**
 * Ob auf der Verbindung der Engine eine Transaktion der Host-App offen ist. Fragt den
 * Verwalter von Laravel statt `transactionLevel()`: So zählt die Transaktion nicht, die
 * `RefreshDatabase` um jeden Test der Host-App legt.
 *
 * @internal
 */
final readonly class OpenTransactions
{
    public function __construct(private Connection $connection, private DatabaseTransactionsManager $manager)
    {
    }

    public function any(): bool
    {
        return $this->innermost() !== null;
    }

    /**
     * Führt `$work` nach dem Commit der äussersten Transaktion aus; nach einem Rollback nie.
     * Ohne offene Transaktion sofort. Anders als `DB::afterCommit()` nur nach dieser
     * Verbindung, auch wenn zuletzt auf einer anderen eine Transaktion begann.
     *
     * @param \Closure(): void $work
     */
    public function afterCommit(\Closure $work): void
    {
        $transaction = $this->innermost();
        $transaction === null ? $work() : $transaction->addCallback($work);
    }

    private function innermost(): ?DatabaseTransactionRecord
    {
        $name = $this->connection->getName();

        return $this->manager->callbackApplicableTransactions()
            ->last(static fn (DatabaseTransactionRecord $t): bool => $t->connection === $name);
    }
}
