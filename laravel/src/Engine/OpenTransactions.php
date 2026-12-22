<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Engine;

use Illuminate\Database\DatabaseTransactionRecord;
use Illuminate\Database\DatabaseTransactionsManager;

/**
 * Ob eine Transaktion der Host-App offen ist, die zählt: auf der Verbindung der Engine oder dort,
 * wo die Queue der Mails ihre Jobs ablegt. Deren Rollback nähme eingereihte Mails still mit.
 *
 * Fragt den Verwalter von Laravel statt `transactionLevel()`: So zählt die Transaktion nicht, die
 * `RefreshDatabase` um jeden Test der Host-App legt.
 *
 * @internal
 */
final readonly class OpenTransactions
{
    /**
     * @param \Closure(): list<string> $connections Namen der Verbindungen, die zählen
     */
    public function __construct(private \Closure $connections, private DatabaseTransactionsManager $manager)
    {
    }

    public function any(): bool
    {
        return $this->innermost() !== null;
    }

    /**
     * Führt `$work` aus, wenn keine Transaktion mehr offen ist, die zählt; nach dem Rollback einer
     * davon nicht. Ohne offene Transaktion sofort. Anders als bei `DB::afterCommit()` stört es
     * nicht, wenn zuletzt auf einer unbeteiligten Verbindung eine Transaktion begann.
     *
     * @param \Closure(): void $work
     */
    public function afterCommit(\Closure $work): void
    {
        $transaction = $this->innermost();
        $transaction === null ? $work() : $transaction->addCallback(fn () => $this->afterCommit($work));
    }

    private function innermost(): ?DatabaseTransactionRecord
    {
        $open = $this->manager->callbackApplicableTransactions();
        if ($open->isEmpty()) {
            return null;
        }
        $names = ($this->connections)();

        return $open->last(static fn (DatabaseTransactionRecord $t): bool => in_array($t->connection, $names, true));
    }
}
