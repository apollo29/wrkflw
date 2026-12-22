<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Sperrt einen Durchlauf, damit gleichzeitige Aufrufe nacheinander wirken. */
interface InstanceLockInterface
{
    /**
     * Führt `$work` in einer Transaktion aus, in der dieser Durchlauf gesperrt ist: andere
     * Aufrufe für denselben Durchlauf warten. `$work` liest seinen Stand selbst (erst nach
     * der Sperre; auch in einer Transaktion des Hosts muss es der neueste sein) und kann bei einem Deadlock wiederholt werden.
     *
     * Aufrufe dürfen ineinander liegen, für denselben und für verschiedene Durchläufe; die
     * Sperren gelten bis zum Ende des äussersten. Die Engine sperrt den Eltern-Ablauf stets
     * vor dem Kind (#62).
     *
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function exclusively(string $instanceId, \Closure $work): mixed;
}
