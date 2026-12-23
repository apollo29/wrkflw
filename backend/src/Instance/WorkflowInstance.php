<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

use WorkflowEngine\Definition\ApprovalChain;

/**
 * Ein Durchlauf einer Definition. Steht immer auf genau einem Schritt (5.4) und trägt
 * seinen eigenen Kontext. Bewusst veränderlich: die Engine schaltet ihn weiter, die
 * Ablage speichert ihn.
 */
final class WorkflowInstance
{
    /** @var list<string> in diesem Aufruf dazugekommene Einreichende, noch nicht gespeichert */
    private array $newSubmitters = [];

    private bool $stored = false;

    /**
     * @param array<string, mixed> $context
     * @param bool                 $unread  Der Inhalt liess sich nicht entschlüsseln (ADR 22). `context` ist dann
     *                                      nicht der Kontext; ausführen und speichern lässt sich das nicht.
     */
    public function __construct(
        public readonly string $id,
        public readonly string $definitionId,
        public readonly int $definitionVersion,
        public string $currentStep,
        public InstanceStatus $status,
        public array $context = [],
        public ?\DateTimeImmutable $wakeAt = null,
        public readonly ?string $subjectType = null,
        public readonly ?string $subjectId = null,
        public ?string $lastError = null,
        public int $attempts = 0,
        public readonly bool $unread = false,
    ) {
    }

    public function isFinished(): bool
    {
        return $this->status->isFinished();
    }

    /** Seine Inhalte wurden über das Subjekt gelöscht (ADR 23); er läuft nie mehr weiter. */
    public function isErased(): bool
    {
        return isset($this->context[ContextKeys::ERASED]);
    }

    /**
     * Gibt es ihn in der Ablage schon? Dann legt ein späteres Speichern ihn nicht neu an, wenn er
     * unterdessen gelöscht wurde.
     *
     * @internal
     */
    public function isStored(): bool
    {
        return $this->stored;
    }

    /** @internal für die Ablage, nach dem Anlegen und beim Laden */
    public function markStored(): self
    {
        $this->stored = true;

        return $this;
    }

    /**
     * @param array<string, mixed> $data
     */
    public function mergeContext(array $data): void
    {
        $this->context = array_replace($this->context, $data);
    }

    /**
     * Der Kontext ohne engine-interne Schlüssel.
     *
     * @return array<string, mixed>
     */
    public function publicContext(): array
    {
        return ContextKeys::stripInternal($this->context);
    }

    /** Die Instanz-ID des wartenden Eltern-Ablaufs, falls dieser Durchlauf ein Kind ist. */
    public function parentId(): ?string
    {
        $link = $this->context[ContextKeys::PARENT_LINK] ?? null;
        $id = is_array($link) ? ($link['instanceId'] ?? null) : null;

        return is_string($id) && $id !== '' ? $id : null;
    }

    /** Der Kind-Durchlauf, auf den dieser Durchlauf gerade wartet. */
    public function awaitedChildId(): ?string
    {
        $id = $this->context[ContextKeys::AWAIT_WORKFLOW] ?? null;

        return is_string($id) && $id !== '' ? $id : null;
    }

    /**
     * Actor-ID der Person, die den Durchlauf gestartet hat. Null beim Start durch die Host-App ohne
     * Person, durch einen Trigger oder einen anderen Ablauf und bei Durchläufen aus 3.x.
     */
    public function startedBy(): ?string
    {
        $id = $this->context[ContextKeys::STARTED_BY] ?? null;

        return is_string($id) && $id !== '' ? $id : null;
    }

    /** Wer abgelehnt hat, wenn die Ablehnung einen eigenen Weg nahm (ADR 29); sonst null. */
    public function rejectedBy(): ?string
    {
        $id = $this->context[ContextKeys::REJECTED_BY] ?? null;

        return is_string($id) && $id !== '' ? $id : null;
    }

    /**
     * Die Ablehnung nimmt einen eigenen Weg: Der Grund steht den folgenden Schritten zur Verfügung, die
     * REST-API gibt ihn nicht aus. Ohne die Person; der Kommentar kann trotzdem Namen enthalten.
     *
     * @internal für die Engine
     *
     * @param array<string, mixed> $reason
     */
    public function markRejected(string $actorId, array $reason): void
    {
        $this->context[ApprovalChain::REJECTION] = $reason;
        $this->context[ContextKeys::REJECTED_BY] = $actorId;
        $this->addSensitiveFields(ApprovalChain::REJECTION);
    }

    /** Leert die Kopie des Kommentars; jener an der Freigabe gehört der Ablage der Freigaben. */
    public function clearRejectionComment(): void
    {
        $reason = $this->context[ApprovalChain::REJECTION] ?? null;
        if (is_array($reason) && isset($reason['comment'])) {
            $this->context[ApprovalChain::REJECTION] = ['comment' => null] + $reason;
        }
    }

    /**
     * Actor-IDs aller, die Angaben eingereicht haben; sie dürfen nicht freigeben (ADR 18).
     *
     * @return list<string>
     */
    public function submitters(): array
    {
        $ids = $this->context[ContextKeys::SUBMITTED_BY] ?? [];

        return is_array($ids) ? array_values(array_filter($ids, is_string(...))) : [];
    }

    public function addSubmitters(string ...$actorIds): void
    {
        $known = $this->submitters();
        $new = array_values(array_unique(array_diff($actorIds, $known)));
        $this->newSubmitters = [...$this->newSubmitters, ...$new];
        $this->setActors($this->startedBy(), [...$known, ...$new]);
    }

    /**
     * Entfernt eine Person (ADR 21): als startende entfällt sie, unter den Einreichenden steht das
     * Pseudonym. Aufruf nur unter der Sperre des Durchlaufs.
     */
    public function replaceActor(#[\SensitiveParameter] string $actorId, string $pseudonym): void
    {
        $this->setActors(
            $this->startedBy() === $actorId ? null : $this->startedBy(),
            array_map(static fn (string $id): string => $id === $actorId ? $pseudonym : $id, $this->submitters()),
        );
        if ($this->rejectedBy() === $actorId) {
            $this->context[ContextKeys::REJECTED_BY] = $pseudonym;
        }
    }

    /**
     * Übernimmt vor dem Speichern die Personen aus dem gespeicherten Stand. Wurde während einer
     * langsamen Aktion jemand entfernt (ADR 21), schriebe dieser Stand die ID sonst zurück. Wer
     * erst in diesem Aufruf eingereicht hat, bleibt, ausser gerade diese Person wurde entfernt.
     *
     * @internal für die Engine, unter der Sperre des Durchlaufs
     */
    public function followActors(self $saved): void
    {
        $before = [...array_diff($this->submitters(), $this->newSubmitters), ...array_filter([$this->startedBy()])];
        $erased = array_diff($before, $saved->submitters(), array_filter([$saved->startedBy()]));
        $this->newSubmitters = array_values(array_diff($this->newSubmitters, $erased));
        $this->setActors($saved->startedBy(), [...$saved->submitters(), ...$this->newSubmitters]);
        if ($this->rejectedBy() !== null && $saved->rejectedBy() !== null && $this->rejectedBy() !== $saved->rejectedBy()) {
            $this->context[ContextKeys::REJECTED_BY] = $saved->rejectedBy();
            $reason = $saved->context[ApprovalChain::REJECTION] ?? null;
            if (is_array($reason) && !isset($reason['comment'])) {
                $this->clearRejectionComment();
            }
        }
    }

    /**
     * Die Einreichenden dieses Aufrufs sind gespeichert.
     *
     * @internal für die Engine, nach dem Commit
     */
    public function actorsSaved(): void
    {
        $this->newSubmitters = [];
    }

    /**
     * @param array<string> $submitters
     */
    private function setActors(?string $startedBy, array $submitters): void
    {
        unset($this->context[ContextKeys::STARTED_BY], $this->context[ContextKeys::SUBMITTED_BY]);
        if ($startedBy !== null) {
            $this->context[ContextKeys::STARTED_BY] = $startedBy;
        }
        if ($submitters !== []) {
            $this->context[ContextKeys::SUBMITTED_BY] = array_values(array_unique($submitters));
        }
    }

    /**
     * Namen heikler Felder (`sensitive: true`), eigene und die verknüpfter Abläufe (ADR 18).
     *
     * @return list<string>
     */
    public function sensitiveFields(): array
    {
        $names = $this->context[ContextKeys::SENSITIVE] ?? [];

        return is_array($names) ? array_values(array_filter($names, is_string(...))) : [];
    }

    public function addSensitiveFields(string ...$names): void
    {
        $all = array_values(array_unique([...$this->sensitiveFields(), ...array_values($names)]));
        if ($all !== []) {
            $this->context[ContextKeys::SENSITIVE] = $all;
        }
    }

    /**
     * Der öffentliche Kontext ohne heikle Werte, auch nicht in verschachtelten Werten wie
     * `subWorkflow.context`. So darf er die Engine Richtung Oberfläche verlassen.
     *
     * @param list<string> $except heikle Felder, die auf der obersten Ebene bleiben
     *
     * @return array<string, mixed>
     */
    public function visibleContext(array $except = []): array
    {
        $hidden = array_fill_keys($this->sensitiveFields(), true);
        $public = $this->publicContext();
        $visible = array_diff_key($public, array_diff_key($hidden, array_flip($except)));

        return array_map(static fn (mixed $value): mixed => self::without($value, $hidden), $visible);
    }

    /**
     * @param array<string, true> $hidden
     */
    private static function without(mixed $value, array $hidden): mixed
    {
        return is_array($value) && $hidden !== []
            ? array_map(static fn (mixed $v): mixed => self::without($v, $hidden), array_diff_key($value, $hidden))
            : $value;
    }
}
