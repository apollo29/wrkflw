<?php

declare(strict_types=1);

namespace WorkflowEngine\Engine;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Action\ActionRegistry;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalDenial;
use WorkflowEngine\Approval\ApprovalGate;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Contracts\DefinitionLockInterface;
use WorkflowEngine\Contracts\ExpressionEvaluatorInterface;
use WorkflowEngine\Contracts\InstanceLockInterface;
use WorkflowEngine\Contracts\PermanentFailureInterface;
use WorkflowEngine\Contracts\TaskListenerInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Contracts\WorkflowStarterInterface;
use WorkflowEngine\Definition\ApprovalChain;
use WorkflowEngine\Definition\SensitiveFields;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Definition\Transition;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Exception\ActionFailedException;
use WorkflowEngine\Exception\ApprovalDeniedException;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\DatabaseFailure;
use WorkflowEngine\Exception\ExpressionException;
use WorkflowEngine\Exception\InputRejectedException;
use WorkflowEngine\Exception\InvalidStateException;
use WorkflowEngine\Exception\MissingInputException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\TaskDeniedException;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Instance\HistoryKind;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Rest\Actor;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskGate;
use WorkflowEngine\Task\TaskProgress;
use WorkflowEngine\Task\TaskState;

/**
 * Die Engine. Operationen:
 *
 * - `start()`       neuen Durchlauf anlegen und bis zum ersten Halt laufen lassen
 * - `prepareStart()`, `continueStart()`  derselbe Start in zwei Teilen, für eine Host-App mit
 *                   offener Transaktion (#46)
 * - `advance()`     automatische und fällige Schritte abarbeiten (auch vom Cron-Lauf)
 * - `handleEvent()` ein Ereignis (Knopfdruck) auf einen wartenden Durchlauf anwenden
 * - `goBack()`      «Ein Schritt zurück» (F-56)
 * - `cancel()`      Durchlauf von Hand abbrechen (offener Punkt 4)
 * - `approve()`, `reject()`  eine Freigabe entscheiden (ADR 18)
 *
 * Ein Halt ist ein interaktiver Schritt, ein Warteschritt, eine Freigabe, das Warten auf einen
 * Kind-Ablauf oder ein Endzustand.
 *
 * Nicht `final`, weil das Laravel-Paket die öffentlichen Methoden vor offenen Transaktionen
 * schützt (ADR 20). Eigenes Verhalten ergänzt eine Host-App über Aktionen und Ports, nicht über
 * eine Unterklasse.
 */
class WorkflowEngine implements WorkflowStarterInterface
{
    private readonly TransitionSelector $transitions;

    private readonly EventPayloadFilter $payloadFilter;

    private readonly RetryPolicy $retry;

    private readonly IdempotencyGuard $idempotency;

    private readonly WakeTimeCalculator $wakeTimes;

    private readonly BackTargetFinder $backTargets;

    public function __construct(
        private readonly WorkflowRepositoryInterface $repo,
        private readonly ActionRegistry $actions,
        ExpressionEvaluatorInterface $expressions,
        private readonly ClockInterface $clock = new SystemClock(),
        private readonly EngineOptions $options = new EngineOptions(),
        private readonly ?ApprovalGate $approvals = null,
        private readonly ?TaskGate $tasks = null,
    ) {
        $this->transitions = new TransitionSelector($expressions, $clock);
        $this->payloadFilter = new EventPayloadFilter($options->payloadPolicy);
        $this->retry = new RetryPolicy($options->maxAttempts, $options->baseRetryDelaySeconds);
        $this->idempotency = new IdempotencyGuard();
        $this->wakeTimes = new WakeTimeCalculator($expressions, $clock);
        $this->backTargets = new BackTargetFinder($repo);
    }

    /** Freigaben dieser Engine; null, wenn die Host-App keine eingerichtet hat. */
    public function approvals(): ?ApprovalGate
    {
        return $this->approvals;
    }

    /** Aufgaben, falls eingerichtet (ADR 26). */
    public function tasks(): ?TaskGate
    {
        return $this->tasks;
    }

    /**
     * Der Zeitpunkt nach der Uhr der Engine, etwa für «überfällig».
     *
     * @internal
     */
    public function now(): \DateTimeImmutable
    {
        return $this->clock->now();
    }

    /**
     * Startet einen Ablauf in der aktiven Version, auch neben einem neueren Entwurf (F-12, ADR 3). Fehlen Pflichtwerte, entsteht
     * kein Durchlauf (F-21).
     *
     * @param array<string, mixed> $context
     * @param Actor|null           $startedBy für {@see WorkflowInstance::startedBy()}; die Engine leitet
     *                                        daraus keine Rechte ab, das kann die Host-App
     */
    public function start(
        string $definitionId,
        array $context = [],
        ?string $subjectType = null,
        ?string $subjectId = null,
        ?Actor $startedBy = null,
    ): WorkflowInstance {
        [$instance, $def] = $this->create($definitionId, $context, $subjectType, $subjectId, $startedBy);
        $created = clone $instance;
        try {
            $this->advance($instance, $def);
        } catch (ContentCipherException $e) {
            // Der Durchlauf ist angelegt, und der Hintergrundlauf versucht ihn erneut. Ginge der Fehler eines
            // Unter-Ablaufs an den Eltern-Ablauf, startete dieser jedes Mal einen weiteren (ADR 22).
            if (!isset($created->context[ContextKeys::SUB_DEPTH])) {
                $e->createdInstanceId = $created->id;

                throw $e;
            }

            // Nie den bearbeiteten Stand: Er kann «beendet» heissen, ohne dass das gespeichert ist.
            return $created;
        }

        return $instance;
    }

    /**
     * Erster Teil eines Starts: Legt den Durchlauf an, ohne eine Aktion auszuführen. Gedacht für
     * eine offene Transaktion der Host-App; bei einem Rollback ist nichts geschehen. Nach dem
     * Commit folgt {@see continueStart()}. Bleibt das aus, etwa nach einem Absturz, übernimmt der
     * Hintergrundlauf den Durchlauf nach Ablauf der Lease.
     *
     * @param array<string, mixed> $context
     *
     * @throws NotFoundException
     * @throws MissingInputException
     */
    public function prepareStart(
        string $definitionId,
        array $context = [],
        ?string $subjectType = null,
        ?string $subjectId = null,
        ?Actor $startedBy = null,
    ): WorkflowInstance {
        $context[ContextKeys::START_PENDING] = true;

        return $this->create($definitionId, $context, $subjectType, $subjectId, $startedBy)[0];
    }

    /**
     * Zweiter Teil: Lässt einen mit {@see prepareStart()} angelegten Durchlauf bis zum ersten Halt
     * laufen. Ist er schon gelaufen oder abgebrochen, ändert sich nichts. Nicht in einer offenen
     * Transaktion aufrufen, sonst wirken Aktionen vor dem Commit nach aussen.
     *
     * @throws NotFoundException auch nach einem Rollback
     */
    public function continueStart(string $instanceId): WorkflowInstance
    {
        $instance = $this->load($instanceId);
        if (self::startPending($instance)) {
            $this->advance($instance);
        }

        return $instance;
    }

    /**
     * @param array<string, mixed> $context
     *
     * @return array{WorkflowInstance, WorkflowDefinition}
     */
    private function create(string $definitionId, array $context, ?string $subjectType, ?string $subjectId, ?Actor $startedBy): array
    {
        // Nur dieser Weg setzt die Person, nie der Kontext des Aufrufers.
        unset($context[ContextKeys::STARTED_BY]);
        if ($startedBy !== null) {
            $context[ContextKeys::STARTED_BY] = $startedBy->id;
        }

        $parentId = $context[ContextKeys::STARTED_FROM] ?? null;
        if (!is_string($parentId) || $parentId === '') {
            return $this->insertStartable($definitionId, $context, $subjectType, $subjectId);
        }

        // Eine Aktion läuft ohne Sperre. Wurde ihr Durchlauf unterdessen geleert oder gelöscht (ADR 23), brächte ein
        // Unter-Ablauf die Inhalte zurück. Sein Subjekt ist das des gespeicherten Eltern-Ablaufs.
        // Überall zuerst der Durchlauf, dann die Definition: So warten zwei Starts nie aufeinander.
        return $this->exclusively($parentId, function () use ($parentId, $definitionId, $context): array {
            $parent = $this->repo->findInstance($parentId);
            if ($parent === null || $parent->isErased()) {
                throw new InvalidStateException('Der Durchlauf, der diesen Unter-Ablauf starten wollte, wurde unterdessen gelöscht.');
            }

            return $this->insertStartable($definitionId, $context, $parent->subjectType, $parent->subjectId);
        });
    }

    /**
     * Legt den Durchlauf mit der Version an, die in diesem Moment startet (#113).
     *
     * @param array<string, mixed> $context
     *
     * @return array{WorkflowInstance, WorkflowDefinition}
     */
    private function insertStartable(string $definitionId, array $context, ?string $subjectType, ?string $subjectId): array
    {
        $insert = function (WorkflowDefinition $def) use ($context, $subjectType, $subjectId): array {
            $missing = $def->missingInputs($context);
            if ($missing !== []) {
                throw new MissingInputException($def->id, $missing);
            }

            return [$this->insert($def, $context, $subjectType, $subjectId), $def];
        };

        return $this->repo instanceof DefinitionLockInterface
            ? $this->repo->withStartable($definitionId, $insert)
            : $insert($this->repo->findDefinition($definitionId));
    }

    /**
     * @param array<string, mixed> $context
     */
    private function insert(WorkflowDefinition $def, array $context, ?string $subjectType, ?string $subjectId): WorkflowInstance
    {
        $instance = new WorkflowInstance(
            id: self::uuid(),
            definitionId: $def->id,
            definitionVersion: $def->version,
            currentStep: $def->startStep,
            status: InstanceStatus::Running,
            context: $context,
            subjectType: $subjectType,
            subjectId: $subjectId,
        );
        $instance->addSensitiveFields(...SensitiveFields::of($def));

        $this->repo->saveInstance($instance);
        $this->repo->logHistory($instance->id, HistoryKind::Start, $def->startStep, [
            'contextKeys' => array_keys(ContextKeys::stripInternal($context)),
        ]);

        return $instance;
    }

    /**
     * Arbeitet automatische und fällige Warteschritte ab, bis ein Halt erreicht ist.
     * Ein Durchlauf, dessen Weckzeit noch nicht erreicht ist, bleibt unverändert.
     */
    public function advance(WorkflowInstance $instance, ?WorkflowDefinition $def = null): void
    {
        if ($instance->unread) {
            // Wirft, wenn er sich weiterhin nicht lesen oder nicht speichern lässt.
            $instance = $this->exclusively($instance->id, function () use ($instance): WorkflowInstance {
                $saved = $this->load($instance->id);
                if (!$saved->isFinished()) {
                    $this->repo->saveInstance($saved);
                }

                return $saved;
            });
        }
        if ($instance->isFinished() || $this->notYetDue($instance)) {
            return;
        }
        if (self::startPending($instance) && !$this->takeStart($instance)) {
            return;
        }
        // Der Hintergrundlauf belegt mehrere auf einmal; unterdessen kann einer abgebrochen sein.
        $saved = $this->repo->findInstance($instance->id);
        if ($saved?->isFinished() === true) {
            self::adopt($instance, $saved);

            return;
        }
        if ($saved === null && $instance->isStored()) {
            $instance->status = InstanceStatus::Cancelled; // unterdessen gelöscht

            return;
        }
        $def ??= $this->definitionOf($instance);

        for ($steps = 1; !$instance->isFinished(); $steps++) {
            if ($steps > $this->options->stepLimit) {
                $this->fail($instance, "Schritt-Limit von {$this->options->stepLimit} automatischen Schritten erreicht (mögliche Endlosschleife).");

                return;
            }

            $step = $def->step($instance->currentStep);

            if ($step->isInteractive()) {
                $this->halt($instance, InstanceStatus::WaitingEvent, null, HistoryKind::WaitEvent, $step->name);

                return;
            }

            if ($step->isApproval()) {
                $this->requestApproval($instance, $def, $step);

                return;
            }

            if ($step->isTasks()) {
                $this->openTasks($instance, $step);

                return;
            }

            if ($step->isTimer() && $instance->wakeAt === null) {
                try {
                    $wakeAt = $this->wakeTimes->wakeAt($step, $instance);
                } catch (\Throwable $e) {
                    $this->fail($instance, DatabaseFailure::messageOf($e));

                    return;
                }
                $this->halt($instance, InstanceStatus::WaitingTimer, $wakeAt, HistoryKind::WaitTimer, $step->name, [
                    'wakeAt' => $wakeAt->format(\DATE_ATOM),
                ]);

                return;
            }

            if ($step->isAutomatic() && $step->action !== null && !self::subWorkflowDone($instance) && !$this->runAction($instance, $step)) {
                return;
            }

            try {
                $next = $this->transitions->select($step, $instance, null);
            } catch (ExpressionException $e) {
                $this->fail($instance, $e->getMessage());

                return;
            }
            if ($next === null) {
                $this->finishStep($instance, $step);

                return;
            }

            $this->moveTo($instance, $step, $next);
        }
    }

    /**
     * Wendet ein Ereignis auf einen Durchlauf an, der an einem interaktiven Schritt wartet.
     * Die Eingaben werden gefiltert (ADR 6) und in den Kontext übernommen.
     *
     * @param array<array-key, mixed> $payload
     * @param Actor|null              $actor   wer einreicht. Nur so greift das Vier-Augen-Prinzip
     *                                         der Freigaben (ADR 18); null = unbekannt
     */
    public function handleEvent(string $instanceId, string $event, array $payload = [], ?string $eventId = null, ?Actor $actor = null): WorkflowInstance
    {
        $instance = $this->load($instanceId);

        // Zuerst: ein bereits angewendetes Ereignis ist ein No-op, auch wenn der Durchlauf
        // inzwischen beendet ist (der zweite Klick eines Doppelklicks kommt oft später an).
        if ($eventId !== null && $this->idempotency->isApplied($instance, $eventId)) {
            $this->repo->logHistory($instance->id, HistoryKind::EventDuplicate, $instance->currentStep, [
                'event' => $event,
                'eventId' => $eventId,
            ]);

            return $instance;
        }

        if ($instance->isFinished()) {
            throw new InvalidStateException('Der Durchlauf ist bereits beendet.');
        }

        $def = $this->definitionOf($instance);
        $step = $def->step($instance->currentStep);
        if (!$step->isInteractive() || $instance->status !== InstanceStatus::WaitingEvent || $instance->awaitedChildId() !== null) {
            throw new InvalidStateException("Der Durchlauf wartet bei Schritt '{$step->name}' auf kein Ereignis.");
        }

        $filtered = $this->payloadFilter->filter($step, $payload);
        if ($filtered->dropped !== [] || $filtered->wouldDrop !== []) {
            $this->repo->logHistory($instance->id, HistoryKind::EventPayloadRejected, $step->name, [
                'event' => $event,
                'dropped' => $filtered->dropped,
                'wouldDrop' => $filtered->wouldDrop,
            ]);
        }

        // Ungültiges gelangt nie in den Kontext; der frühere Wert bleibt (ADR 27).
        $checked = FieldValueCheck::of($step, $filtered->payload);
        $instance->mergeContext($checked->payload);
        if ($actor !== null) {
            // Auch bei einer Ablehnung weiter unten: die Eingaben bleiben im Kontext.
            $instance->addSubmitters($actor->id);
        }

        // Werte (ADR 27) und Pflichtfelder (ADR 15): vor der Aktion, damit sie nie mit fehlenden Angaben läuft.
        // Abgelehnt ist nicht angewendet: kein Idempotenz-Eintrag, derselbe Schlüssel darf
        // es erneut versuchen.
        $rejected = [];
        if (RequiredFieldCheck::appliesTo($step, $event)) {
            $stored = FieldValueCheck::stored($step, $instance->context, $filtered->payload);
            $instance->mergeContext($stored->payload);
            $rejected = self::inFieldOrder($step, $checked->errors + $stored->errors + RequiredFieldCheck::missing($step, $instance->context));
        }
        if ($rejected !== []) {
            $this->repo->logHistory($instance->id, HistoryKind::Event, $step->name, [
                'event' => $event,
                'payloadKeys' => array_keys($filtered->payload),
                'rejected' => array_keys($rejected),
            ]);
            $duplicate = $this->whileWaiting($instance, $step, $event, $eventId, fn () => $this->repo->saveInstance($instance));
            if ($duplicate !== null) {
                return $duplicate;
            }

            throw new InputRejectedException($rejected);
        }

        $result = $step->runsActionOn($event) ? $this->runInteractiveAction($instance, $step) : null;

        $this->repo->logHistory($instance->id, HistoryKind::Event, $step->name, [
            'event' => $event,
            'payloadKeys' => array_keys($filtered->payload),
        ]);
        if ($result !== null) {
            $instance->mergeContext($result->context);
            $detail = ['action' => (string) $step->action, 'resultKeys' => self::publicKeys($result->context)];
            if ($result->isRejected()) {
                $detail['rejected'] = array_keys($result->fieldErrors);
            }
            $this->repo->logHistory($instance->id, HistoryKind::Action, $step->name, $detail);

            // Abgelehnt ist nicht angewendet: derselbe Schlüssel darf es erneut versuchen.
            if ($result->isRejected()) {
                $duplicate = $this->whileWaiting($instance, $step, $event, $eventId, fn () => $this->repo->saveInstance($instance));
                if ($duplicate !== null) {
                    return $duplicate;
                }

                throw new InputRejectedException($result->fieldErrors);
            }
        }
        if ($eventId !== null) {
            $this->idempotency->markApplied($instance, $eventId);
        }

        $next = $this->transitions->select($step, $instance, $event);
        $duplicate = $this->whileWaiting(
            $instance,
            $step,
            $event,
            $eventId,
            fn () => $next === null ? $this->repo->saveInstance($instance) : $this->moveTo($instance, $step, $next),
        );
        if ($duplicate !== null) {
            return $duplicate;
        }
        if ($next !== null) {
            $this->advance($instance, $def);
        }

        return $instance;
    }

    /**
     * @param array<string, string> $errors
     *
     * @return array<string, string>
     */
    private static function inFieldOrder(Step $step, array $errors): array
    {
        $sorted = [];
        foreach ($step->inputFieldNames() as $name) {
            if (isset($errors[$name])) {
                $sorted[$name] = $errors[$name];
            }
        }

        return $sorted;
    }

    /**
     * Speichert das Ergebnis eines Ereignisses nur, wenn der Durchlauf noch am selben Schritt
     * wartet. Während einer langsamen Formular-Aktion kann eine zweite Einreichung ihn schon
     * weitergeführt haben; ein Entscheid oder Abbruch danach ginge sonst verloren (ADR 18).
     *
     * @param \Closure(): void $save
     *
     * @return WorkflowInstance|null der gespeicherte Stand, wenn dasselbe Ereignis unterdessen
     *                               schon angewendet wurde (Doppelklick); null = gespeichert
     */
    private function whileWaiting(WorkflowInstance $instance, Step $step, string $event, ?string $eventId, \Closure $save): ?WorkflowInstance
    {
        $work = function () use ($instance, $step, $save): ?WorkflowInstance {
            $saved = $this->load($instance->id);
            if ($saved->status !== InstanceStatus::WaitingEvent || $saved->currentStep !== $step->name || $saved->awaitedChildId() !== null) {
                return $saved;
            }
            $instance->followActors($saved);
            $save();

            return null;
        };
        $moved = $this->exclusively($instance->id, $work);
        if ($moved === null) {
            $instance->actorsSaved();

            return null;
        }

        if ($eventId !== null && $this->idempotency->isApplied($moved, $eventId)) {
            $this->repo->logHistory($instance->id, HistoryKind::EventDuplicate, $step->name, ['event' => $event, 'eventId' => $eventId]);

            return $moved;
        }
        $this->repo->logHistory($instance->id, HistoryKind::Error, $step->name, [
            'message' => "Ereignis '{$event}' nicht übernommen: der Schritt war unterdessen abgeschlossen.",
        ]);

        throw new InvalidStateException("Schritt '{$step->name}' ist unterdessen bereits abgeschlossen.");
    }

    /**
     * Gibt es von hier aus ein Zurück? Der Schritt muss es erlauben, und es muss ein Ziel
     * geben, im eigenen Ablauf oder im wartenden Eltern-Ablauf. Der Knopf erscheint nur,
     * wenn dies zutrifft (F-56).
     */
    public function canGoBack(WorkflowInstance $instance): bool
    {
        if ($instance->isFinished()) {
            return false;
        }
        try {
            $def = $this->definitionOf($instance);
            if (!$def->step($instance->currentStep)->allowsBack()) {
                return false;
            }
        } catch (NotFoundException) {
            return false;
        }

        if ($this->backTargets->find($instance, $def) !== null) {
            return true;
        }

        if ($this->backTargets->hasPassedDecision($instance)) {
            return false; // ein Kind mit Freigabe oder erledigter Aufgabe wird nicht mehr verworfen (ADR 18, 26)
        }
        $parent = $this->parentOf($instance);

        return $parent !== null && $this->backTargets->find($parent, $this->definitionOf($parent)) !== null;
    }

    /**
     * Führt «Ein Schritt zurück» aus und gibt den Durchlauf zurück, der danach wartet.
     * Das kann der Eltern-Ablauf sein, wenn dieser Kind-Ablauf kein Ziel mehr hat: das
     * Kind wird dann abgebrochen, ohne den Eltern-Ablauf über sein Ende zu wecken.
     *
     * @param string|null $eventId derselbe Schlüssel wirkt einmal (Doppelklick), wie bei
     *                             {@see handleEvent()}
     */
    public function goBack(string $instanceId, ?string $eventId = null): WorkflowInstance
    {
        return $this->exclusivelyAll($this->ancestry($instanceId), function () use ($instanceId, $eventId): WorkflowInstance {
            $instance = $this->load($instanceId);
            if ($eventId !== null && $this->idempotency->isApplied($instance, $eventId)) {
                return $this->continuingFrom($instance);
            }
            if (!$this->canGoBack($instance)) {
                throw new InvalidStateException("Von Schritt '{$instance->currentStep}' aus gibt es kein Zurück.");
            }

            if ($eventId !== null) {
                $this->idempotency->markApplied($instance, $eventId);
            }

            return $this->stepBack($instance);
        });
    }

    /**
     * Der Durchlauf, bei dem es nach einem abgebrochenen Unter-Ablauf weitergeht, auch über
     * mehrere Ebenen; ist inzwischen alles abgebrochen, der oberste.
     */
    private function continuingFrom(WorkflowInstance $instance): WorkflowInstance
    {
        while ($instance->status === InstanceStatus::Cancelled && ($parentId = $instance->parentId()) !== null) {
            $parent = $this->repo->findInstance($parentId);
            if ($parent === null) {
                break;
            }
            $instance = $parent;
        }

        return $instance;
    }

    /**
     * Sperrt den Durchlauf, wenn die Ablage es kann. Mit Freigaben über deren Ablage, damit
     * Entscheid und Abbruch gegeneinander sperren (ADR 18).
     *
     * @template T
     *
     * @param \Closure(): T $work
     *
     * @return T
     */
    private function exclusively(string $instanceId, \Closure $work): mixed
    {
        $lock = $this->approvals->repository ?? ($this->repo instanceof InstanceLockInterface ? $this->repo : $this->tasks?->repository);

        return $lock === null ? $work() : $lock->exclusively($instanceId, $work);
    }

    /**
     * Sperrt mehrere Durchläufe, bevor `$work` den ersten liest: danach gälte auf MySQL der
     * Stand des ersten Lesens auch für die später gesperrten. Die Reihenfolge ist überall
     * dieselbe, der Eltern-Ablauf vor dem Kind; so warten zwei Aufrufe nie aufeinander (#62).
     *
     * @template T
     *
     * @param non-empty-list<string> $instanceIds von oben nach unten
     * @param \Closure(): T          $work
     *
     * @return T
     */
    private function exclusivelyAll(array $instanceIds, \Closure $work): mixed
    {
        $first = array_shift($instanceIds);

        return $this->exclusively($first, $instanceIds === [] ? $work : fn (): mixed => $this->exclusivelyAll($instanceIds, $work));
    }

    /**
     * Der Durchlauf und alle Eltern-Abläufe, der oberste zuerst.
     *
     * @return non-empty-list<string>
     */
    private function ancestry(string $instanceId): array
    {
        $ids = [$instanceId];
        while (($parentId = $this->repo->findInstance($ids[0])?->parentId()) !== null) {
            array_unshift($ids, $parentId);
        }

        return $ids;
    }

    /**
     * Der Durchlauf und die Kinder, auf die er wartet, auch über mehrere Ebenen.
     *
     * @return non-empty-list<string>
     */
    private function awaitedLine(string $instanceId): array
    {
        $ids = [$instanceId];
        while (($childId = $this->repo->findInstance($ids[array_key_last($ids)])?->awaitedChildId()) !== null) {
            $ids[] = $childId;
        }

        return $ids;
    }

    /**
     * Speichert das Ergebnis eines Schritts, ausser der Durchlauf wurde unterdessen beendet,
     * etwa während einer Aktion abgebrochen (#62). Dann gilt der gespeicherte Stand.
     *
     * @param \Closure(): void $save
     *
     * @return bool gespeichert?
     */
    private function unlessFinished(WorkflowInstance $instance, \Closure $save): bool
    {
        return $this->exclusively($instance->id, function () use ($instance, $save): bool {
            $saved = $this->repo->findInstance($instance->id);
            if ($saved?->isFinished() === true) {
                self::adopt($instance, $saved);

                return false;
            }
            if ($saved === null && $instance->isStored()) {
                $instance->status = InstanceStatus::Cancelled; // gelöscht: nichts mehr speichern, nicht weitergehen

                return false;
            }
            if ($saved !== null) {
                $instance->followActors($saved);
            }
            $save();

            return true;
        });
    }

    /**
     * Ist der Unter-Ablauf dieses Schritts zu Ende, geht es ohne die Aktion weiter. Nach dem Löschen über das
     * Subjekt (ADR 23) steht sein Endzustand nur in der Marke, denn die Ablage kennt den Kontext nicht.
     */
    private static function subWorkflowDone(WorkflowInstance $instance): bool
    {
        $done = $instance->context[ContextKeys::SUB_WORKFLOW_DONE] ?? null;
        if (is_array($done)) {
            $instance->mergeContext(['subWorkflow' => $done + ['context' => []], ContextKeys::SUB_WORKFLOW_DONE => true]);
        }

        return $done !== null;
    }

    private static function startPending(WorkflowInstance $instance): bool
    {
        return isset($instance->context[ContextKeys::START_PENDING]);
    }

    /**
     * Übernimmt einen angelegten Start (#46). Nach einer langen Transaktion ist die Lease beim
     * Commit schon abgelaufen; dann wollen ihn die Host-App und der Hintergrundlauf zugleich
     * starten. Nur wer den Eintrag unter der Sperre entfernt, führt die Aktionen aus.
     */
    private function takeStart(WorkflowInstance $instance): bool
    {
        [$saved, $taken] = $this->exclusively($instance->id, function () use ($instance): array {
            $saved = $this->load($instance->id);
            if ($saved->isFinished() || !self::startPending($saved)) {
                return [$saved, false];
            }
            unset($saved->context[ContextKeys::START_PENDING]);
            $this->repo->saveInstance($saved); // beginnt auch die Lease neu

            return [$saved, true];
        });
        self::adopt($instance, $saved);

        return $taken;
    }

    private static function adopt(WorkflowInstance $instance, WorkflowInstance $saved): void
    {
        $instance->currentStep = $saved->currentStep;
        $instance->status = $saved->status;
        $instance->context = $saved->context;
        $instance->wakeAt = $saved->wakeAt;
        $instance->lastError = $saved->lastError;
        $instance->attempts = $saved->attempts;
    }

    /**
     * Setzt einen fehlgeschlagenen Durchlauf am selben Schritt fort (ADR 25). Dessen Aktion läuft
     * nochmals, mit frischer Zahl an Versuchen und unverändertem Kontext. Wartet der Eltern-Ablauf
     * nicht mehr, weil er den Fehler schon übernommen hat, läuft dieser Durchlauf für sich weiter.
     *
     * @param Actor|null $actor wer fortsetzt, für den Verlauf
     *
     * @throws NotFoundException     unbekannter Durchlauf
     * @throws InvalidStateException nicht fehlgeschlagen, geleert (ADR 23) oder ohne seine Definition
     */
    public function resume(string $instanceId, ?Actor $actor = null): WorkflowInstance
    {
        [$instance, $def] = $this->exclusively($instanceId, function () use ($instanceId, $actor): array {
            $instance = $this->load($instanceId);
            if ($instance->isErased()) {
                throw new InvalidStateException('Die Inhalte dieses Durchlaufs sind gelöscht; er lässt sich nicht fortsetzen.');
            }
            if ($instance->status !== InstanceStatus::Failed) {
                throw new InvalidStateException('Nur ein fehlgeschlagener Durchlauf lässt sich fortsetzen.');
            }
            try {
                $def = $this->definitionOf($instance);
                $def->step($instance->currentStep);
            } catch (NotFoundException) {
                throw new InvalidStateException('Den Ablauf oder den Schritt dieses Durchlaufs gibt es nicht mehr; er lässt sich nicht fortsetzen.');
            }

            $instance->status = InstanceStatus::Running;
            $instance->attempts = 0;
            $instance->lastError = null;
            $instance->wakeAt = null;
            $this->repo->saveInstance($instance);
            $this->repo->logHistory($instance->id, HistoryKind::Resumed, $instance->currentStep, $actor === null ? [] : ['actorId' => $actor->id]);

            return [$instance, $def];
        });
        $this->advance($instance, $def);

        return $instance;
    }

    /**
     * Bricht einen Durchlauf ab, auch einen fehlgeschlagenen. Ein erwartetes Kind wird mit abgebrochen;
     * ein wartender Eltern-Ablauf läuft mit dem Endzustand «abgebrochen» weiter.
     */
    public function cancel(string $instanceId): WorkflowInstance
    {
        $instance = $this->cancelLine($instanceId, 'manual', failedToo: true)
            ?? throw new InvalidStateException('Der Durchlauf ist bereits beendet.');
        $this->notifyParent($instance);

        return $instance;
    }

    /**
     * Bricht den Durchlauf mit seinen erwarteten Kindern ab. Mit derselben Sperre wie ein
     * Entscheid: es gilt, wer zuerst kommt (ADR 18).
     *
     * @return WorkflowInstance|null null = schon beendet
     */
    private function cancelLine(string $instanceId, string $reason, bool $failedToo = false): ?WorkflowInstance
    {
        do {
            $line = $this->awaitedLine($instanceId);
            $result = $this->exclusivelyAll($line, function () use ($instanceId, $line, $reason, $failedToo): WorkflowInstance|false|null {
                if ($this->awaitedLine($instanceId) !== $line) {
                    return false; // unterdessen kam ein Kind dazu oder weg: neu sperren
                }
                $instance = $this->load($instanceId);
                $open = !$instance->isFinished() || ($failedToo && $instance->status === InstanceStatus::Failed && !$instance->isErased());
                if (!$open) {
                    return null;
                }
                $this->cancelInstance($instance, $reason);

                return $instance;
            });
        } while ($result === false);

        return $result;
    }

    /**
     * Gibt eine Freigabe frei; der Durchlauf geht zur nächsten Stufe oder zum nächsten Schritt.
     * Entscheiden darf nur, wer die Rolle des Schritts hat, nichts eingereicht und keine
     * andere Stufe freigegeben hat (ADR 18). Derselbe Entscheid derselben Person ein zweites
     * Mal (Doppelklick) hat keine Wirkung.
     *
     * @throws NotFoundException       unbekannte Freigabe
     * @throws ApprovalDeniedException Rolle fehlt oder Vier-Augen-Prinzip
     * @throws InvalidStateException   schon entschieden oder nicht mehr offen
     * @throws InputRejectedException  Kommentar zu lang
     */
    public function approve(int $approvalId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        return $this->decide($approvalId, ApprovalState::Approved, $actor, $comment);
    }

    /**
     * Lehnt eine Freigabe ab: der Durchlauf endet mit dem Status «abgelehnt», die restlichen
     * Schritte laufen nicht. Hat die Freigabe einen eigenen Weg für die Ablehnung (ADR 29), geht er
     * dort weiter und endet danach mit demselben Status. Sonst wie {@see approve()}.
     *
     * @throws NotFoundException|ApprovalDeniedException|InvalidStateException|InputRejectedException
     */
    public function reject(int $approvalId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        return $this->decide($approvalId, ApprovalState::Rejected, $actor, $comment);
    }

    private function decide(int $approvalId, ApprovalState $decision, Actor $actor, ?string $comment): WorkflowInstance
    {
        $gate = $this->approvals ?? throw new InvalidStateException('Freigaben sind in dieser Anwendung nicht eingerichtet.');
        $comment = trim($comment ?? '');
        if (mb_strlen($comment) > Approval::COMMENT_MAX) {
            throw new InputRejectedException(['comment' => sprintf('Höchstens %d Zeichen.', Approval::COMMENT_MAX)]);
        }
        $instanceId = self::approval($gate, $approvalId)->instanceId;

        // Entscheid und Übergang unter der Sperre des Durchlaufs: danach steht er schon am
        // nächsten Schritt, und nach einem Absturz macht der Hintergrundlauf dort weiter
        // (ADR 4). Aktionen, Mails und der Eltern-Ablauf folgen erst nach der Transaktion.
        [$instance, $decided] = $gate->repository->exclusively(
            $instanceId,
            /** @return array{WorkflowInstance, ?Approval} */
            function () use ($gate, $instanceId, $approvalId, $decision, $actor, $comment): array {
                $approval = self::approval($gate, $approvalId);
                $instance = $this->load($instanceId);
                if ($approval->state === $decision && $approval->actor?->id === $actor->id) {
                    return [$instance, null];
                }
                if (!$gate->hasRole($approval, $actor)) {
                    throw new ApprovalDeniedException(ApprovalDenial::Role);
                }
                if (!$approval->isOpen() || $instance->status !== InstanceStatus::WaitingEvent || $instance->currentStep !== $approval->step) {
                    throw new InvalidStateException('Diese Freigabe ist nicht mehr offen.');
                }
                $denial = $gate->denial($approval, $instance, $actor);
                if ($denial !== null) {
                    throw new ApprovalDeniedException($denial);
                }

                $decided = $approval->decided($decision, $actor, $comment === '' ? null : $comment, $this->clock->now());
                if (!$gate->repository->decide($decided)) {
                    throw new InvalidStateException('Diese Freigabe ist nicht mehr offen.');
                }
                $this->applyDecision($gate, $instance, $decided, $actor);

                return [$instance, $decided];
            },
        );

        if ($decided === null) {
            return $instance;
        }
        $this->tellListener($instance, $decided);
        $this->carryOn($instance);

        return $instance;
    }

    private function applyDecision(ApprovalGate $gate, WorkflowInstance $instance, Approval $decided, Actor $actor): void
    {
        $approved = $decided->state === ApprovalState::Approved;

        // Im Verlauf nur die ID der Person; Name und Kommentar stehen an der Freigabe (F-91).
        $detail = ['role' => $decided->role, 'level' => $decided->level];
        $this->repo->logHistory(
            $instance->id,
            $approved ? HistoryKind::Approved : HistoryKind::Rejected,
            $decided->step,
            ['approvalId' => $decided->id] + $detail + ['actorId' => $actor->id],
        );
        $gate->audit?->record(new AuditEntry(
            $this->clock->now(),
            $actor,
            $decided->state->value,
            'approval',
            (string) $decided->id,
            ['instanceId' => $instance->id, 'step' => $decided->step] + $detail + ($decided->comment === null ? [] : ['comment' => $decided->comment]),
        ));

        if ($approved) {
            $this->leave($instance, $this->definitionOf($instance)->step($decided->step));

            return;
        }
        $next = $this->afterRejection($instance, $decided, $actor);
        if ($next !== null) {
            $this->moveTo($instance, $this->definitionOf($instance)->step($decided->step), $next);

            return;
        }
        $instance->status = InstanceStatus::Rejected;
        $this->repo->saveInstance($instance);
    }

    /**
     * Der Weg nach einer Ablehnung (ADR 29). Seine Bedingungen kennen den Grund schon. Null = keiner, oder
     * keine Bedingung trifft zu: Dann endet der Durchlauf, und sein Kontext bleibt, wie er war.
     */
    private function afterRejection(WorkflowInstance $instance, Approval $rejected, Actor $actor): ?Transition
    {
        $step = $this->definitionOf($instance)->step($rejected->step);
        if (!$step->continuesAfterRejection()) {
            return null;
        }
        $before = $instance->context;
        $instance->markRejected($actor->id, [
            'step' => $rejected->step,
            'title' => $rejected->title,
            'role' => $rejected->role,
            'level' => $rejected->level,
            'comment' => $rejected->comment,
            'at' => $rejected->decidedAt?->format(\DATE_ATOM),
        ]);
        $next = $this->transitions->select($step, $instance, Transition::REJECT);
        if ($next === null) {
            $instance->context = $before;
        }

        return $next;
    }

    /** Verlässt einen Schritt, an dem Personen entschieden haben: Der Durchlauf steht danach am nächsten oder ist zu Ende. */
    private function leave(WorkflowInstance $instance, Step $step): void
    {
        $next = $this->transitions->select($step, $instance, null);
        $next === null ? $this->complete($instance, $step) : $this->moveTo($instance, $step, $next);
    }

    /** Nach {@see leave()}, ausserhalb der Transaktion: weiterlaufen oder den Eltern-Ablauf wecken. */
    private function carryOn(WorkflowInstance $instance): void
    {
        $instance->isFinished() ? $this->notifyParent($instance) : $this->advance($instance);
    }

    /** Hält am Freigabeschritt an; eine frühere, noch offene Anfrage gilt nicht mehr. */
    private function requestApproval(WorkflowInstance $instance, WorkflowDefinition $def, Step $step): void
    {
        $gate = $this->approvals;
        if ($gate === null) {
            $this->fail($instance, "Schritt '{$step->name}': Freigaben sind in dieser Anwendung nicht eingerichtet.");

            return;
        }

        $title = $step->ui['title'] ?? null;
        $now = $this->clock->now();
        $new = new Approval(
            id: 0,
            instanceId: $instance->id,
            step: $step->name,
            title: is_string($title) && trim($title) !== '' ? mb_substr(trim($title), 0, 255) : $step->name,
            role: (string) $step->role,
            level: ApprovalChain::levels($def)[$step->name],
            state: ApprovalState::Open,
            requestedAt: $now,
            dueAt: $step->dueDays === null ? null : $now->modify("+{$step->dueDays} days"),
        );
        $approval = $gate->repository->exclusively($instance->id, function () use ($gate, $instance, $new): ?Approval {
            $saved = $this->load($instance->id);
            if ($saved->isFinished()) {
                // Unterdessen abgebrochen: nichts mehr anfragen.
                self::adopt($instance, $saved);

                return null;
            }
            $gate->repository->skipOpen($instance->id);
            $approval = $gate->repository->request($new);
            $this->halt($instance, InstanceStatus::WaitingEvent, null, HistoryKind::WaitApproval, $approval->step, [
                'approvalId' => $approval->id,
                'role' => $approval->role,
                'level' => $approval->level,
            ]);

            return $approval;
        });
        if ($approval !== null) {
            $this->tellListener($instance, $approval);
        }
    }

    /** Ein Fehler beim Benachrichtigen hält den Ablauf nicht auf; sein Text könnte Daten enthalten. */
    private function tellListener(WorkflowInstance $instance, Approval $approval): void
    {
        $listener = $this->approvals?->listener;
        try {
            $approval->isOpen() ? $listener?->requested($approval, $instance) : $listener?->decided($approval, $instance);
        } catch (\Throwable) {
            $this->repo->logHistory($instance->id, HistoryKind::Error, $approval->step, ['message' => 'Benachrichtigung zur Freigabe fehlgeschlagen.']);
        }
    }

    private static function approval(ApprovalGate $gate, int $id): Approval
    {
        return $gate->repository->findApproval($id) ?? throw NotFoundException::approval($id);
    }

    /**
     * Erledigt eine Aufgabe (ADR 26). Nach der letzten geht der Durchlauf weiter, genau einmal. Erledigen darf, wer
     * die Rolle der Aufgabe hat; Ausnahmen nennt die Host-App. Dieselbe Person ein zweites Mal (Doppelklick)
     * hat keine Wirkung.
     *
     * @throws NotFoundException      unbekannte Aufgabe
     * @throws TaskDeniedException    Rolle fehlt
     * @throws InvalidStateException  schon erledigt oder nicht mehr offen
     * @throws InputRejectedException Kommentar zu lang
     */
    public function completeTask(int $taskId, Actor $actor, ?string $comment = null): WorkflowInstance
    {
        $gate = $this->tasks ?? throw new InvalidStateException('Aufgaben sind in dieser Anwendung nicht eingerichtet.');
        $comment = trim($comment ?? '');
        if (mb_strlen($comment) > Task::COMMENT_MAX) {
            throw new InputRejectedException(['comment' => sprintf('Höchstens %d Zeichen.', Task::COMMENT_MAX)]);
        }
        $instanceId = ($gate->repository->findTask($taskId) ?? throw NotFoundException::task($taskId))->instanceId;

        // Erledigen und Übergang unter der Sperre des Durchlaufs, wie ein Entscheid: Von zwei Personen mit den
        // letzten zwei Aufgaben findet nur die zweite keine offene mehr.
        [$instance, $done, $progress] = $this->exclusively(
            $instanceId,
            /** @return array{WorkflowInstance, ?Task, ?TaskProgress} */
            function () use ($gate, $instanceId, $taskId, $actor, $comment): array {
                // Erst unter der Sperre lesen: In einer Transaktion des Hosts gälte sonst ein alter Stand.
                $tasks = array_column($gate->repository->tasksOf($instanceId), null, 'id');
                $task = $tasks[$taskId] ?? throw NotFoundException::task($taskId);
                $instance = $this->load($instanceId);
                if ($task->state === TaskState::Done && $task->actor?->id === $actor->id) {
                    return [$instance, null, null];
                }
                if (!$gate->mayComplete($task, $actor)) {
                    throw new TaskDeniedException();
                }
                $done = $task->done($actor, $comment === '' ? null : $comment, $this->clock->now());
                if ($instance->status !== InstanceStatus::WaitingEvent || $instance->currentStep !== $task->step || !$gate->repository->complete($done)) {
                    throw new InvalidStateException('Diese Aufgabe ist nicht mehr offen.');
                }
                $tasks[$taskId] = $done;
                $progress = TaskProgress::of($tasks) ?? throw new \LogicException('Stand der Aufgaben fehlt.');
                $this->recordTask($gate, $done, $progress, $actor);
                if ($progress->isComplete()) {
                    $this->leave($instance, $this->definitionOf($instance)->step($task->step));
                }

                return [$instance, $done, $progress];
            },
        );

        if ($done === null || $progress === null) {
            return $instance;
        }
        $this->tellTaskListener($instance, $done->step, static fn (TaskListenerInterface $l) => $l->completed($done, $progress, $instance));
        if ($progress->isComplete()) {
            $this->carryOn($instance);
        }

        return $instance;
    }

    /** Im Verlauf nur die ID der Person, im Protokoll auch der Name; der Kommentar steht nur an der Aufgabe. */
    private function recordTask(TaskGate $gate, Task $task, TaskProgress $progress, Actor $actor): void
    {
        $detail = ['task' => $task->key, 'role' => $task->role];
        $this->repo->logHistory($task->instanceId, HistoryKind::TaskDone, $task->step, ['taskId' => $task->id] + $detail + [
            'round' => $task->round,
            'done' => $progress->done,
            'total' => $progress->total,
            'actorId' => $actor->id,
        ]);
        $gate->audit?->record(new AuditEntry(
            $this->clock->now(),
            $actor,
            'completed',
            'task',
            (string) $task->id,
            ['instanceId' => $task->instanceId, 'step' => $task->step] + $detail,
        ));
    }

    /** Legt alle Aufgaben des Schritts an und hält; offene aus einer früheren Runde gelten nicht mehr. */
    private function openTasks(WorkflowInstance $instance, Step $step): void
    {
        $gate = $this->tasks;
        if ($gate === null) {
            $this->fail($instance, "Schritt '{$step->name}': Aufgaben sind in dieser Anwendung nicht eingerichtet.");

            return;
        }
        if ($step->tasks === []) {
            $this->fail($instance, "Schritt '{$step->name}' hat keine Aufgaben."); // nur ohne die Prüfung möglich

            return;
        }

        $tasks = $this->exclusively($instance->id, function () use ($gate, $instance, $step): array {
            $saved = $this->load($instance->id);
            if ($saved->isFinished()) {
                // Unterdessen abgebrochen: nichts mehr öffnen.
                self::adopt($instance, $saved);

                return [];
            }
            $earlier = $gate->repository->tasksOf($instance->id);
            if (array_any($earlier, static fn (Task $t): bool => $t->isOpen())) {
                $gate->repository->skipOpen($instance->id);
            }
            $round = 1 + (TaskProgress::of($earlier)->round ?? 0);
            $now = $this->clock->now();
            $new = [];
            foreach ($step->tasks as $index => $task) {
                $new[] = new Task(
                    id: 0,
                    instanceId: $instance->id,
                    step: $step->name,
                    round: $round,
                    position: $index + 1,
                    key: $task->key,
                    title: $task->title,
                    role: $task->role,
                    state: TaskState::Open,
                    openedAt: $now,
                    dueAt: $task->dueDays === null ? null : $now->modify("+{$task->dueDays} days"),
                );
            }
            $tasks = $gate->repository->open($new);
            $this->halt($instance, InstanceStatus::WaitingEvent, null, HistoryKind::WaitTasks, $step->name, ['round' => $round, 'total' => count($tasks)]);

            return $tasks;
        });
        if ($tasks !== []) {
            $this->tellTaskListener($instance, $step->name, static fn (TaskListenerInterface $l) => $l->opened($tasks, $instance));
        }
    }

    /**
     * Wie {@see tellListener()}.
     *
     * @param \Closure(TaskListenerInterface): void $tell
     */
    private function tellTaskListener(WorkflowInstance $instance, string $step, \Closure $tell): void
    {
        if ($this->tasks?->listener === null) {
            return;
        }
        try {
            $tell($this->tasks->listener);
        } catch (\Throwable) {
            $this->repo->logHistory($instance->id, HistoryKind::Error, $step, ['message' => 'Benachrichtigung zu einer Aufgabe fehlgeschlagen.']);
        }
    }

    /**
     * Aktion eines interaktiven Schritts (ADR 13). Ein technischer Fehler ändert den
     * gespeicherten Durchlauf nicht: die Person wartet gerade auf eine Antwort, ein
     * Wiederholungs-Timer hälfe ihr nicht. Im Verlauf steht nur, dass es scheiterte; die
     * Meldung des Fehlers kann Daten enthalten.
     */
    private function runInteractiveAction(WorkflowInstance $instance, Step $step): ActionResult
    {
        try {
            return $this->actions->get((string) $step->action)->execute($instance, $step);
        } catch (\Throwable $e) {
            $this->repo->logHistory($instance->id, HistoryKind::Error, $step->name, [
                'message' => "Aktion '{$step->action}' fehlgeschlagen.",
            ]);

            throw new ActionFailedException($step->name, $e);
        }
    }

    /**
     * Namen der Ergebnis-Werte für den Verlauf, ohne interne (F-91).
     *
     * @param array<string, mixed> $context
     *
     * @return list<string>
     */
    private static function publicKeys(array $context): array
    {
        return array_keys(ContextKeys::stripInternal($context));
    }

    /**
     * Führt die Aktion aus. Gibt false zurück, wenn der Durchlauf danach anhält
     * (Wiederholung geplant, Fehlschlag oder Warten auf ein Kind).
     */
    private function runAction(WorkflowInstance $instance, Step $step): bool
    {
        $action = (string) $step->action;
        try {
            $result = $this->actions->get($action)->execute($instance, $step);
        } catch (ContentCipherException $e) {
            // Falscher Schlüssel, kein Fehler der Aktion: kein Versuch verbraucht, kein `failed`. Der
            // Hintergrundlauf versucht es nach Ablauf der Lease erneut (ADR 22).
            throw $e;
        } catch (\Throwable $e) {
            $this->handleActionFailure($instance, $step, $e);

            return false;
        }

        $instance->mergeContext($result->context);
        $instance->lastError = null;
        $this->repo->logHistory($instance->id, HistoryKind::Action, $step->name, [
            'action' => $action,
            'resultKeys' => self::publicKeys($result->context),
        ]);

        if ($result->awaitChildId !== null) {
            $instance->context[ContextKeys::AWAIT_WORKFLOW] = $result->awaitChildId;
            $halted = $this->halt($instance, InstanceStatus::WaitingEvent, null, HistoryKind::WaitSubWorkflow, $step->name, [
                'childId' => $result->awaitChildId,
            ]);
            if (!$halted) {
                // Abgebrochen, während das Kind startete: der Abbruch kannte es noch nicht.
                $this->cancelLine($result->awaitChildId, 'parent_cancelled');

                return false;
            }

            // Endete das Kind, bevor dieser Durchlauf wartete, hat es niemanden geweckt.
            $child = $this->repo->findInstance($result->awaitChildId);
            if ($child?->isFinished() === true) {
                $this->notifyParent($child);
                self::adopt($instance, $this->load($instance->id));
            }

            return false;
        }

        return true;
    }

    private function handleActionFailure(WorkflowInstance $instance, Step $step, \Throwable $e): void
    {
        $instance->attempts++;
        $message = DatabaseFailure::messageOf($e);
        $instance->lastError = $message;

        if ($e instanceof PermanentFailureInterface) {
            $this->fail($instance, "Aktion '{$step->action}' fehlgeschlagen: {$message}");

            return;
        }

        $delay = $this->retry->delayAfterAttempt($instance->attempts);
        if ($delay === null) {
            $this->fail($instance, "Aktion '{$step->action}' nach {$instance->attempts} Versuch(en) fehlgeschlagen: {$message}");

            return;
        }

        $wakeAt = Duration::elapsed($this->clock->now(), $delay);
        $this->halt($instance, InstanceStatus::WaitingTimer, $wakeAt, HistoryKind::Retry, $step->name, [
            'attempt' => $instance->attempts,
            'maxAttempts' => $this->retry->maxAttempts,
            'nextAttemptAt' => $wakeAt->format(\DATE_ATOM),
        ]);
    }

    /** Kein passender Übergang: entweder Ende oder eine Sackgasse. */
    private function finishStep(WorkflowInstance $instance, Step $step): void
    {
        if ($this->complete($instance, $step)) {
            $this->notifyParent($instance);
        }
    }

    /** Wie {@see finishStep()}, ohne den Eltern-Ablauf zu wecken. Gibt zurück, ob es gespeichert ist. */
    private function complete(WorkflowInstance $instance, Step $step): bool
    {
        if (TransitionSelector::isDeadEnd($step)) {
            return $this->markFailed($instance, "Schritt '{$step->name}' hat keinen Ausgang ohne Ereignis: jeder Übergang verlangt einen Knopfdruck, den ein nicht-interaktiver Schritt nie bekommt.");
        }

        return $this->unlessFinished($instance, function () use ($instance, $step): void {
            $rejected = $instance->rejectedBy() !== null;
            $instance->status = $rejected ? InstanceStatus::Rejected : InstanceStatus::Completed;
            $instance->wakeAt = null;
            unset($instance->context[ContextKeys::SUB_WORKFLOW_DONE]);
            $this->repo->saveInstance($instance);
            $this->repo->logHistory($instance->id, HistoryKind::Complete, $step->name, $rejected ? ['status' => InstanceStatus::Rejected->value] : []);
        });
    }

    private function moveTo(WorkflowInstance $instance, Step $from, Transition $transition): void
    {
        $this->unlessFinished($instance, function () use ($instance, $from, $transition): void {
            $this->repo->logHistory($instance->id, HistoryKind::Transition, $from->name, ['to' => $transition->to]);
            $instance->currentStep = $transition->to;
            unset($instance->context[ContextKeys::SUB_WORKFLOW_DONE]);
            $instance->status = InstanceStatus::Running;
            $instance->wakeAt = null;
            $instance->attempts = 0;
            $this->repo->saveInstance($instance);
        });
    }

    /**
     * @param array<string, mixed> $detail
     *
     * @return bool false = unterdessen beendet, nicht gespeichert
     */
    private function halt(
        WorkflowInstance $instance,
        InstanceStatus $status,
        ?\DateTimeImmutable $wakeAt,
        HistoryKind $kind,
        string $step,
        array $detail = [],
    ): bool {
        return $this->unlessFinished($instance, function () use ($instance, $status, $wakeAt, $kind, $step, $detail): void {
            $instance->status = $status;
            $instance->wakeAt = $wakeAt;
            $this->repo->saveInstance($instance);
            $this->repo->logHistory($instance->id, $kind, $step, $detail);
        });
    }

    private function fail(WorkflowInstance $instance, string $message): void
    {
        if ($this->markFailed($instance, $message)) {
            $this->notifyParent($instance);
        }
    }

    private function markFailed(WorkflowInstance $instance, string $message): bool
    {
        return $this->unlessFinished($instance, function () use ($instance, $message): void {
            // Die Marke `SUB_WORKFLOW_DONE` bleibt: Nach dem Fortsetzen entsteht so kein zweiter Unter-Ablauf.
            $instance->status = InstanceStatus::Failed;
            $instance->wakeAt = null;
            $instance->lastError = $message;
            $this->repo->saveInstance($instance);
            $this->repo->logHistory($instance->id, HistoryKind::Error, $instance->currentStep, ['message' => $message]);
        });
    }

    /** Nur unter der Sperre von {@see awaitedLine()} oder {@see ancestry()}. */
    private function cancelInstance(WorkflowInstance $instance, string $reason): void
    {
        $childId = $instance->awaitedChildId();
        if ($childId !== null) {
            $child = $this->repo->findInstance($childId);
            if ($child !== null && !$child->isFinished()) {
                $this->cancelInstance($child, 'parent_cancelled');
            }
            unset($instance->context[ContextKeys::AWAIT_WORKFLOW]);
        }

        $this->approvals?->repository->skipOpen($instance->id);
        $this->tasks?->repository->skipOpen($instance->id);
        $instance->status = InstanceStatus::Cancelled;
        $instance->wakeAt = null;
        $this->repo->saveInstance($instance);
        $this->repo->logHistory($instance->id, HistoryKind::Cancelled, $instance->currentStep, ['reason' => $reason]);
    }

    private function stepBack(WorkflowInstance $instance): WorkflowInstance
    {
        $def = $this->definitionOf($instance);
        $target = $this->backTargets->find($instance, $def);
        if ($target !== null) {
            $from = $instance->currentStep;
            $instance->currentStep = $target;
            $instance->status = InstanceStatus::WaitingEvent;
            $instance->wakeAt = null;
            $instance->attempts = 0;
            $this->repo->saveInstance($instance);
            $this->repo->logHistory($instance->id, HistoryKind::Back, $from, ['to' => $target]);

            return $instance;
        }

        $parent = $this->parentOf($instance)
            ?? throw new InvalidStateException("Von Schritt '{$instance->currentStep}' aus gibt es kein Zurück.");

        // Zuerst lösen, dann abbrechen: das Ende dieses Kindes darf den Eltern-Ablauf,
        // der zurückgeht, nicht wecken.
        unset($parent->context[ContextKeys::AWAIT_WORKFLOW]);
        $this->repo->saveInstance($parent);
        $this->cancelInstance($instance, 'back');

        return $this->stepBack($parent);
    }

    /** Weckt den Eltern-Ablauf, falls er noch auf dieses beendete Kind wartet. */
    private function notifyParent(WorkflowInstance $child): void
    {
        $parentId = $child->parentId();
        if ($parentId !== null) {
            $this->handOver($parentId, $child->id, $child->definitionId);
        }
    }

    /**
     * Holt eine verlorene Rückgabe nach: Der Unter-Ablauf ist beendet oder gelöscht, aber der Prozess
     * brach ab, bevor der wartende Eltern-Ablauf davon erfuhr (ADR 25). Wirkt genau einmal.
     *
     * @internal für den {@see WorkflowRunner}
     *
     * @return bool geweckt?
     */
    public function wakeParent(string $parentId): bool
    {
        $parent = $this->repo->findInstance($parentId);
        $childId = $parent?->awaitedChildId();
        if ($parent === null || $childId === null) {
            return false;
        }
        $started = $parent->context['startedWorkflow'] ?? null;
        $definitionId = is_array($started) ? $started['definitionId'] ?? null : null;

        return $this->handOver($parentId, $childId, is_string($definitionId) ? $definitionId : '');
    }

    /**
     * Weckt einen Eltern-Ablauf, der genau auf dieses Kind wartet. Er erhält Ergebnis und Endzustand und
     * geht über seinen Übergang ohne Ereignis weiter, ohne den Schritt erneut auszuführen.
     *
     * @param string $definitionId Ablauf des Kindes, falls es gelöscht ist
     */
    private function handOver(string $parentId, string $childId, string $definitionId): bool
    {
        $parent = $this->exclusively($parentId, function () use ($parentId, $childId, $definitionId): ?WorkflowInstance {
            $parent = $this->repo->findInstance($parentId); // erst unter der Sperre lesen (#62)
            if ($parent === null || $parent->isFinished() || $parent->awaitedChildId() !== $childId) {
                return null;
            }
            // Neu lesen: Unterdessen kann jemand aus dem Kind entfernt (ADR 21), das Kind gelöscht (ADR 23)
            // oder fortgesetzt worden sein (ADR 25).
            $child = $this->repo->findInstance($childId);
            if ($child !== null && !$child->isFinished()) {
                return null;
            }

            unset($parent->context[ContextKeys::AWAIT_WORKFLOW]);
            $parent->addSubmitters(...$child?->submitters() ?? []);
            $parent->addSensitiveFields(...$child?->sensitiveFields() ?? []);
            // Gelöscht oder geleert heisst «abgebrochen»: Sein Ergebnis gibt es nicht mehr.
            $status = $child === null || $child->isErased() ? InstanceStatus::Cancelled : $child->status;
            $parent->mergeContext(['subWorkflow' => [
                'id' => $childId,
                'definitionId' => $child->definitionId ?? $definitionId,
                'status' => $status->value,
                'context' => $child?->publicContext() ?? [],
            ]]);
            // Bricht es vor dem Übergang ab, wiederholt der Hintergrundlauf die Aktion nicht.
            $parent->context[ContextKeys::SUB_WORKFLOW_DONE] = true;
            $parent->status = InstanceStatus::Running;
            $this->repo->saveInstance($parent);
            $this->repo->logHistory($parent->id, HistoryKind::SubWorkflowDone, $parent->currentStep, [
                'childId' => $childId,
                'status' => $status->value,
            ]);

            return $parent;
        });
        if ($parent === null) {
            return false;
        }
        $parent->actorsSaved();

        $def = $this->definitionOf($parent);
        $step = $def->step($parent->currentStep);
        try {
            $next = $this->transitions->select($step, $parent, null);
        } catch (ExpressionException $e) {
            // Das Kind ist beendet und gespeichert: Der Fehler gehört dem Eltern-Ablauf, nicht dem Aufruf am Kind.
            $this->fail($parent, $e->getMessage());

            return true;
        }
        if ($next === null) {
            $this->finishStep($parent, $step);

            return true;
        }

        $this->moveTo($parent, $step, $next);
        $this->advance($parent, $def);

        return true;
    }

    private function notYetDue(WorkflowInstance $instance): bool
    {
        return $instance->status === InstanceStatus::WaitingTimer
            && $instance->wakeAt !== null
            && $instance->wakeAt > $this->clock->now();
    }

    private function parentOf(WorkflowInstance $instance): ?WorkflowInstance
    {
        $parentId = $instance->parentId();
        $parent = $parentId === null ? null : $this->repo->findInstance($parentId);

        return $parent !== null && !$parent->isFinished() ? $parent : null;
    }

    private function definitionOf(WorkflowInstance $instance): WorkflowDefinition
    {
        return $this->repo->findDefinition($instance->definitionId, $instance->definitionVersion);
    }

    private function load(string $instanceId): WorkflowInstance
    {
        return $this->repo->findInstance($instanceId) ?? throw NotFoundException::instance($instanceId);
    }

    private static function uuid(): string
    {
        $bytes = random_bytes(16);
        $bytes[6] = \chr((\ord($bytes[6]) & 0x0F) | 0x40);
        $bytes[8] = \chr((\ord($bytes[8]) & 0x3F) | 0x80);

        return vsprintf('%s%s-%s-%s-%s-%s%s%s', str_split(bin2hex($bytes), 4));
    }
}
