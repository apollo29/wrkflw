<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use WorkflowEngine\Contracts\TriggerLockInterface;
use WorkflowEngine\Persistence\Schema\TableNames;

/**
 * Sperrfrist für Trigger in `wf_trigger_lock` (F-143), über den Query-Builder (ADR 17).
 *
 * Belegt, ohne dass zwei parallele Läufe beide starten können: zuerst eine neue Zeile
 * einfügen (`insertOrIgnore`, scheitert still am Primärschlüssel), sonst die bestehende
 * erneuern, aber nur, wenn ihre Frist abgelaufen ist (Bedingung in derselben Anweisung).
 * Ob belegt wurde, zeigt die Zahl der betroffenen Zeilen. Wurde die Zeile dazwischen
 * freigegeben, folgt ein zweiter Versuch.
 */
readonly class DatabaseTriggerLock implements TriggerLockInterface
{
    private const string FORMAT = 'Y-m-d H:i:s';

    public function __construct(private Connection $db, private TableNames $names = new TableNames())
    {
    }

    public function acquire(string $triggerKey, string $subjectKey, \DateTimeImmutable $now, \DateTimeImmutable $until): bool
    {
        $row = [
            'trigger_key' => $triggerKey,
            'subject_key' => $subjectKey,
            'locked_until' => $until->setTimezone($now->getTimezone())->format(self::FORMAT),
        ];
        // Zweiter Versuch nur, wenn die Zeile zwischen Einfügen und Erneuern freigegeben wurde.
        for ($attempt = 0; $attempt < 2; ++$attempt) {
            if ($this->table()->insertOrIgnore($row) > 0) {
                return true;
            }
            $renewed = $this->lock($triggerKey, $subjectKey)
                ->where('locked_until', '<=', $now->format(self::FORMAT))
                ->update(['locked_until' => $row['locked_until']]);
            if ($renewed > 0) {
                return true;
            }
            if ($this->lock($triggerKey, $subjectKey)->exists()) {
                return false; // noch gesperrt
            }
        }

        return false;
    }

    public function release(string $triggerKey, string $subjectKey): void
    {
        $this->lock($triggerKey, $subjectKey)->delete();
    }

    private function lock(string $triggerKey, string $subjectKey): Builder
    {
        return $this->table()->where('trigger_key', $triggerKey)->where('subject_key', $subjectKey);
    }

    private function table(): Builder
    {
        return $this->db->table($this->names->of('wf_trigger_lock'));
    }
}
