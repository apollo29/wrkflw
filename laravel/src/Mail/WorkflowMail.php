<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Mail;

use Illuminate\Bus\Queueable;
use Illuminate\Container\Container;
use Illuminate\Contracts\Events\Dispatcher;
use Illuminate\Contracts\Queue\ShouldBeEncrypted;
use Illuminate\Contracts\Queue\ShouldQueue;
use Illuminate\Mail\Mailable;
use Symfony\Component\Mime\Address;

/**
 * Eine Mail aus einem Ablauf, als Job in der Queue. Der Inhalt kann einen Bestätigungscode
 * enthalten, darum ist der Job verschlüsselt. Er trägt nur die fertige Mail, nicht den Kontext
 * des Durchlaufs.
 *
 * Eingereiht wird sofort, nie erst nach einem Commit: Aktionen laufen ohnehin ausserhalb der
 * Transaktionen, die zählen (`OpenTransactions`). Mit `ShouldQueueAfterCommit` nähme der Rollback
 * einer unbeteiligten Transaktion die Mail still mit.
 */
final class WorkflowMail extends Mailable implements ShouldQueue, ShouldBeEncrypted
{
    use Queueable;

    public int $tries;

    /** @var list<int> */
    public array $backoff;

    /** @var bool false bei der Queue `sync`: dort wiederholt die Engine, und der Durchlauf zeigt den Fehler */
    private bool $announceFailure;

    /**
     * @param list<Address> $recipients
     * @param list<Address> $copies
     * @param list<Address> $blindCopies
     * @param list<int>     $backoff     Sekunden vor dem 2., 3., … Versuch
     */
    public function __construct(
        array $recipients,
        string $subject,
        string $body,
        ?Address $sender = null,
        array $copies = [],
        array $blindCopies = [],
        int $tries = 1,
        array $backoff = [],
        bool $announceFailure = true,
    ) {
        $this->subject = $subject;
        $this->html = $body;
        if ($sender !== null) {
            $this->from($sender->getAddress(), self::name($sender));
        }
        foreach ($recipients as $a) {
            $this->to($a->getAddress(), self::name($a));
        }
        foreach ($copies as $a) {
            $this->cc($a->getAddress(), self::name($a));
        }
        foreach ($blindCopies as $a) {
            $this->bcc($a->getAddress(), self::name($a));
        }
        $this->tries = $tries;
        $this->backoff = $backoff;
        $this->announceFailure = $announceFailure;
        $this->beforeCommit(); // auch wenn die Queue der App `after_commit` setzt
    }

    /** Ruft die Queue auf, wenn alle Versuche gescheitert sind. */
    public function failed(\Throwable $e): void
    {
        if ($this->announceFailure) {
            Container::getInstance()->make(Dispatcher::class)->dispatch(new WorkflowMailFailed($this->addresses(), $e));
        }
    }

    /**
     * @return list<string>
     */
    private function addresses(): array
    {
        $out = [];
        foreach ([$this->to, $this->cc, $this->bcc] as $list) {
            foreach ($list as $entry) {
                if (is_array($entry) && is_string($entry['address'] ?? null)) {
                    $out[] = $entry['address'];
                }
            }
        }

        return $out;
    }

    private static function name(Address $address): ?string
    {
        return $address->getName() === '' ? null : $address->getName();
    }
}
