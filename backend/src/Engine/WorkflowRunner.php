<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Psr\Clock\ClockInterface;
use Psr\Log\LoggerInterface;
use Psr\Log\NullLogger;
use WorkflowEngine\Contracts\BlockedInstancesInterface;
use WorkflowEngine\Contracts\InstanceQueueInterface;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Contracts\TriggerLockInterface;
use WorkflowEngine\Contracts\TriggerSourceInterface;
use WorkflowEngine\Contracts\WaitingParentsInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Trigger\RegisteredTrigger;
use WorkflowEngine\Trigger\TriggerStart;

/**
 * Der Hintergrundlauf, vom Cron aufgerufen (ADR 2, Q-07):
 *
 * 1. fällige Durchläufe belegen und weiterschalten (Timer, Wiederholungen, hängende Läufe
 *    nach Ablauf der Lease),
 * 2. Eltern-Abläufe wecken, deren Unter-Ablauf beendet ist, ohne dass die Rückgabe ankam (ADR 25),
 * 3. Trigger abfragen und Durchläufe starten, mit Sperrfrist je Datensatz.
 *
 * Ein Fehler betrifft nur seinen Durchlauf oder Start; der Lauf geht weiter.
 */
final class WorkflowRunner
{
    /** So lange belegt ein Lauf weitere Durchläufe, wenn sich belegte nicht entschlüsseln lassen (ADR 22), und weckt er Eltern-Abläufe. */
    private const int UNREADABLE_SECONDS = 20;

    /** @var list<RegisteredTrigger> */
    private array $triggers = [];

    /** @var list<TriggerSourceInterface> */
    private array $sources = [];

    public function __construct(
        private readonly WorkflowEngine $engine,
        private readonly WorkflowRepositoryInterface&InstanceQueueInterface $repo,
        private readonly TriggerLockInterface $lock,
        private readonly ClockInterface $clock = new SystemClock(),
        private readonly LoggerInterface $logger = new NullLogger(),
        private readonly int $batchSize = 50,
        private readonly int $leaseSeconds = 300,
    ) {
    }

    /**
     * @param string   $key         Name des Triggers, Teil des Sperrschlüssels
     * @param int|null $lockSeconds Sperrfrist je Datensatz; null = jeder Lauf darf starten
     */
    public function addTrigger(TriggerInterface $trigger, string $key, ?int $lockSeconds = null): void
    {
        $this->triggers[] = new RegisteredTrigger($trigger, $key, $lockSeconds);
    }

    /** Eine Quelle, die vor jedem Durchgang die fälligen Trigger liefert (Admin-Trigger). */
    public function addTriggerSource(TriggerSourceInterface $source): void
    {
        $this->sources[] = $source;
    }

    public function tick(): RunnerStats
    {
        $woken = 0;
        $started = 0;
        $locked = 0;
        $errors = 0;

        /** @var list<string> $unreadable */
        $unreadable = [];
        $reason = '';
        $run = function (string|WorkflowInstance $instance, \Closure $work) use (&$woken, &$errors, &$unreadable, &$reason): void {
            try {
                if ($work()) {
                    ++$woken;
                }
            } catch (ContentCipherException $e) {
                $id = is_string($instance) ? $instance : $instance->id;
                // Mit einem falschen Schlüssel wäre auch ein Eintrag im Verlauf falsch verschlüsselt und nach
                // der Korrektur unlesbar. Darum steht dieser Fehler nur im Log und als Zeichen in der Übersicht.
                ++$errors;
                $unreadable[] = $id;
                $reason = $e->getMessage();
                $this->markBlocked($id);
            } catch (\Throwable $e) {
                ++$errors;
                $this->reportFailure($instance, $e);
            }
        };

        $began = hrtime(true);
        do {
            $before = count($unreadable);
            foreach ($this->repo->claimDue($this->clock->now(), $this->batchSize, $this->leaseSeconds) as $instance) {
                $run($instance, function () use ($instance): bool {
                    $this->engine->advance($instance);

                    return true;
                });
            }
            // Unlesbare belegen den Lauf nur: gleich weiter, sonst kämen bei vielen die gesunden nie dran.
        } while (count($unreadable) > $before && self::within($began));
        try {
            $this->wakeParents($run);
        } catch (\Throwable $e) {
            ++$errors; // die Suche selbst; Fehler eines Durchlaufs behandelt $run
            $this->logger->error('workflow.waiting_parents_failed', ['error' => DatabaseFailure::messageOf($e)]);
        }
        if ($unreadable !== []) {
            $this->logger->error('workflow.unreadable', [
                'count' => count($unreadable),
                'instanceIds' => array_slice($unreadable, 0, 10),
                'error' => $reason,
            ]);
        }

        $triggers = $this->triggers;
        foreach ($this->sources as $source) {
            try {
                array_push($triggers, ...$source->triggers($this->clock->now()));
            } catch (\Throwable $e) {
                $errors++;
                $this->logger->error('workflow.trigger_source_failed', ['error' => DatabaseFailure::messageOf($e)]);
            }
        }

        foreach ($triggers as $registered) {
            $key = $registered->key;
            $lockSeconds = $registered->lockSeconds;
            try {
                $starts = $registered->trigger->poll();
            } catch (\Throwable $e) {
                $errors++;
                $this->logger->error('workflow.trigger_poll_failed', ['trigger' => $key, 'error' => DatabaseFailure::messageOf($e)]);
                continue;
            }

            foreach ($starts as $start) {
                $subject = self::subjectKey($start);
                if ($lockSeconds !== null && $subject !== null) {
                    $now = $this->clock->now();
                    if (!$this->lock->acquire($key, $subject, $now, $now->modify("+{$lockSeconds} seconds"))) {
                        $locked++;
                        continue;
                    }
                }

                try {
                    $this->engine->start($start->definitionId, $start->context, $start->subjectType, $start->subjectId);
                    $started++;
                } catch (\Throwable $e) {
                    $errors++;
                    // Ist der Durchlauf schon angelegt, bleibt die Sperre: sonst entstünde jedes Mal ein weiterer.
                    $created = $e instanceof ContentCipherException && $e->createdInstanceId !== null;
                    if ($lockSeconds !== null && $subject !== null && !$created) {
                        $this->lock->release($key, $subject);
                    }
                    $this->logger->error('workflow.trigger_start_failed', [
                        'trigger' => $key,
                        'definition' => $start->definitionId,
                        'subject' => $subject,
                        'error' => DatabaseFailure::messageOf($e),
                    ]);
                }
            }
        }

        $stats = new RunnerStats($woken, $started, $locked, $errors);
        $this->logger->info('workflow.tick', $stats->toArray());

        return $stats;
    }

    /**
     * Höchstens so viele wie fällige Durchläufe; der Rest kommt im nächsten Lauf. Unlesbare zählen nicht
     * mit, damit sie die übrigen nicht aufhalten.
     *
     * @param \Closure(string, \Closure(): bool): void $run
     */
    private function wakeParents(\Closure $run): void
    {
        if (!$this->repo instanceof WaitingParentsInterface) {
            return;
        }
        $began = hrtime(true);
        $left = $this->batchSize;
        foreach ($this->repo->parentsOfFinishedChildren() as $id) {
            $run($id, function () use ($id, &$left): bool {
                $woken = $this->engine->wakeParent($id);
                $left -= $woken ? 1 : 0;

                return $woken;
            });
            if ($left <= 0 || !self::within($began)) {
                return;
            }
        }
    }

    private static function within(int|float $began): bool
    {
        return hrtime(true) - $began < self::UNREADABLE_SECONDS * 1_000_000_000;
    }

    /** Steht im Log und im Verlauf; scheitert auch das, gehen die übrigen Durchläufe vor. */
    private function reportFailure(string|WorkflowInstance $instance, \Throwable $e): void
    {
        [$id, $step] = is_string($instance) ? [$instance, null] : [$instance->id, $instance->currentStep];
        $message = DatabaseFailure::messageOf($e);
        $this->logger->error('workflow.advance_failed', ['instanceId' => $id, 'step' => $step, 'error' => $message]);
        try {
            $this->repo->logHistory($id, HistoryKind::Error, $step, ['message' => $message]);
        } catch (\Throwable $failure) {
            $this->logger->error('workflow.history_failed', ['instanceId' => $id, 'error' => DatabaseFailure::messageOf($failure)]);
        }
    }

    private function markBlocked(string $id): void
    {
        try {
            if ($this->repo instanceof BlockedInstancesInterface) {
                $this->repo->markBlocked($id);
            }
        } catch (\Throwable $e) {
            $this->logger->error('workflow.mark_failed', ['instanceId' => $id, 'error' => DatabaseFailure::messageOf($e)]);
        }
    }

    private static function subjectKey(TriggerStart $start): ?string
    {
        if ($start->subjectId === null || $start->subjectId === '') {
            return null;
        }

        return ($start->subjectType ?? '') . ':' . $start->subjectId;
    }
}
