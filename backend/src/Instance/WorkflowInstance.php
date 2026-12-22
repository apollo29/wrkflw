<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

/**
 * Ein Durchlauf einer Definition. Steht immer auf genau einem Schritt (5.4) und trägt
 * seinen eigenen Kontext. Bewusst veränderlich: die Engine schaltet ihn weiter, die
 * Ablage speichert ihn.
 */
final class WorkflowInstance
{
    /**
     * @param array<string, mixed> $context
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
    ) {
    }

    public function isFinished(): bool
    {
        return $this->status->isFinished();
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
        $all = array_values(array_unique([...$this->submitters(), ...array_values($actorIds)]));
        if ($all !== []) {
            $this->context[ContextKeys::SUBMITTED_BY] = $all;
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
