<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Psr\Clock\ClockInterface;
use Psr\Log\LoggerInterface;
use Psr\Log\NullLogger;
use WorkflowEngine\Contracts\InstanceQueueInterface;
use WorkflowEngine\Contracts\TriggerInterface;
use WorkflowEngine\Contracts\TriggerLockInterface;
use WorkflowEngine\Contracts\TriggerSourceInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Trigger\RegisteredTrigger;
use WorkflowEngine\Trigger\TriggerStart;

/**
 * Der Hintergrundlauf, vom Cron aufgerufen (ADR 2, Q-07):
 *
 * 1. fällige Durchläufe belegen und weiterschalten (Timer, Wiederholungen, hängende Läufe
 *    nach Ablauf der Lease),
 * 2. Trigger abfragen und Durchläufe starten, mit Sperrfrist je Datensatz.
 *
 * Ein Fehler betrifft nur seinen Durchlauf oder Start; der Lauf geht weiter.
 */
final class WorkflowRunner
{
    /** So lange belegt ein Lauf weitere Durchläufe, wenn sich belegte nicht entschlüsseln lassen (ADR 22). */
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
        $began = hrtime(true);
        do {
            $before = count($unreadable);
            foreach ($this->repo->claimDue($this->clock->now(), $this->batchSize, $this->leaseSeconds) as $instance) {
                try {
                    $this->engine->advance($instance);
                    $woken++;
                } catch (ContentCipherException $e) {
                    // Mit einem falschen Schlüssel wäre auch ein Eintrag im Verlauf falsch verschlüsselt und nach
                    // der Korrektur unlesbar. Darum steht dieser Fehler nur im Log.
                    $errors++;
                    $unreadable[] = $instance->id;
                    $reason = $e->getMessage();
                } catch (\Throwable $e) {
                    $errors++;
                    $message = DatabaseFailure::messageOf($e);
                    $this->logger->error('workflow.advance_failed', ['instanceId' => $instance->id, 'step' => $instance->currentStep, 'error' => $message]);
                    try {
                        $this->repo->logHistory($instance->id, HistoryKind::Error, $instance->currentStep, ['message' => $message]);
                    } catch (\Throwable $failure) {
                        // Der Fehler steht im Log; die übrigen Durchläufe gehen vor.
                        $this->logger->error('workflow.history_failed', ['instanceId' => $instance->id, 'error' => DatabaseFailure::messageOf($failure)]);
                    }
                }
            }
            // Unlesbare belegen den Lauf nur: gleich weiter, sonst kämen bei vielen die gesunden nie dran.
        } while (count($unreadable) > $before && hrtime(true) - $began < self::UNREADABLE_SECONDS * 1_000_000_000);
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

    private static function subjectKey(TriggerStart $start): ?string
    {
        if ($start->subjectId === null || $start->subjectId === '') {
            return null;
        }

        return ($start->subjectType ?? '') . ':' . $start->subjectId;
    }
}
