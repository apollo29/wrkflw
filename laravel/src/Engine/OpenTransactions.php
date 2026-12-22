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
     * @param \Closure(): list<string> $queues Verbindungen, in denen die Queue ihre Jobs ablegt
     */
    public function __construct(
        private ?string $engine,
        private \Closure $queues,
        private DatabaseTransactionsManager $manager,
    ) {
    }

    public function onEngine(): bool
    {
        return $this->innermost([$this->engine]) !== null;
    }

    /** Name der Verbindung, wenn nur die Queue betroffen ist. */
    public function onQueue(): ?string
    {
        if ($this->manager->callbackApplicableTransactions()->isEmpty()) {
            return null;
        }

        return $this->innermost(array_diff(($this->queues)(), [$this->engine]))?->connection;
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
        $transaction = $this->innermost([$this->engine, ...($this->queues)()]);
        $transaction === null ? $work() : $transaction->addCallback(fn () => $this->afterCommit($work));
    }

    /**
     * @param array<array-key, string|null> $connections
     */
    private function innermost(array $connections): ?DatabaseTransactionRecord
    {
        return $this->manager->callbackApplicableTransactions()
            ->last(static fn (DatabaseTransactionRecord $t): bool => in_array($t->connection, $connections, true));
    }
}
