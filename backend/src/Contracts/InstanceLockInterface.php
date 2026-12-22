<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Sperrt einen Durchlauf, damit gleichzeitige Aufrufe nacheinander wirken. */
interface InstanceLockInterface
{
    /**
     * Führt `$work` in einer Transaktion aus, in der dieser Durchlauf gesperrt ist: andere
     * Aufrufe für denselben Durchlauf warten. `$work` liest seinen Stand selbst (erst nach
     * der Sperre) und kann bei einem Deadlock wiederholt werden.
     *
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function exclusively(string $instanceId, \Closure $work): mixed;
}
