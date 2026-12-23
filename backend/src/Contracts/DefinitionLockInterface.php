<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Exception\NotFoundException;

/**
 * Freiwillige Ergänzung zu {@see WorkflowRepositoryInterface} (seit 4.1): Ein Start und eine Änderung
 * am selben Ablauf wirken nacheinander. Ohne sie liest die Engine die Definition und legt den Durchlauf
 * danach an; dazwischen kann der Ablauf ausgeschaltet, überschrieben oder gelöscht werden.
 */
interface DefinitionLockInterface
{
    /**
     * Führt `$work` in einer Transaktion mit der Version aus, die jetzt startet. Speichern und Löschen
     * dieses Ablaufs warten bis zu deren Ende, andere Starts nicht. Bei einem Deadlock kann `$work`
     * nochmals laufen; es darf nur in diese Ablage schreiben.
     *
     * @template T
     *
     * @param \Closure(WorkflowDefinition): T $work
     *
     * @return T
     *
     * @throws NotFoundException wie {@see WorkflowRepositoryInterface::findDefinition()} ohne Version
     */
    public function withStartable(string $id, \Closure $work): mixed;
}
