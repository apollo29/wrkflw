<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use WorkflowEngine\Contracts\InstanceLockInterface;

/**
 * Sperre über die Zeile des Durchlaufs, siehe {@see InstanceLockInterface}. Alle Ablagen auf
 * derselben Verbindung sperren damit gegeneinander.
 *
 * @internal
 */
trait LocksInstances
{
    /**
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    public function exclusively(string $instanceId, \Closure $work): mixed
    {
        // Drei Versuche bei Deadlock; `$work` liest seinen Stand jedes Mal neu.
        return $this->db->transaction(function () use ($instanceId, $work): mixed {
            // Schreiben statt `lockForUpdate()`: sperrt auf InnoDB die Zeile und nimmt auf
            // SQLite die Schreibsperre gleich zu Beginn (dort sperrt ein SELECT nichts).
            $this->db->table($this->names->of('wf_instance'))->where('id', $instanceId)->update(['id' => $instanceId]);

            return HeldInstances::on($this->db)->during($instanceId, $work);
        }, 3);
    }
}
