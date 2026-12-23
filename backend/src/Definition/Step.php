<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Instance\ContextKeys;

/**
 * Ein Knoten im Ablauf. `ui` beschreibt bei interaktiven Schritten die Oberfläche
 * (Titel, Felder, Knöpfe) und bleibt ein offenes Array, weil der Client es generisch
 * darstellt (F-50).
 */
final readonly class Step
{
    /** Feldtyp für reine Anzeige: nimmt keine Eingabe entgegen (F-51). */
    public const string FIELD_DISPLAY = 'display';

    /**
     * @param array<string, mixed> $config
     * @param list<Transition>     $transitions
     * @param array<string, mixed> $ui
     * @param list<string>|null    $actionOn nur interaktiv: Ereignisse, bei denen die Aktion
     *                                       läuft; null = bei jedem (ADR 13)
     * @param string|null          $role     nur Freigabe: wer diese Rolle hat, entscheidet (ADR 18)
     * @param int|null             $dueDays  nur Freigabe: Frist in Tagen ab der Anfrage
     * @param list<TaskDefinition> $tasks    nur Aufgaben (ADR 26)
     */
    public function __construct(
        public string $name,
        public StepType $type,
        public ?string $action = null,
        public array $config = [],
        public array $transitions = [],
        public ?int $delaySeconds = null,
        public ?string $untilExpr = null,
        public array $ui = [],
        public ?array $actionOn = null,
        public ?string $role = null,
        public ?int $dueDays = null,
        public array $tasks = [],
    ) {
    }

    /**
     * @param array<mixed> $d
     */
    public static function fromArray(string $name, array $d): self
    {
        $rawType = $d['type'] ?? StepType::Automatic->value;
        $type = is_string($rawType) ? StepType::tryFrom($rawType) : null;
        if ($type === null) {
            throw InvalidDefinitionException::single(sprintf(
                "Schritt '%s' hat einen unbekannten Typ. Erlaubt: %s.",
                $name,
                implode(', ', array_map(static fn (StepType $t): string => $t->value, StepType::cases())),
            ));
        }

        $action = $d['action'] ?? null;
        if ($action !== null && (!is_string($action) || $action === '')) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat eine ungültige Aktion.");
        }

        $delay = $d['delaySeconds'] ?? null;
        if ($delay !== null && !is_int($delay)) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat eine ungültige Wartezeit.");
        }

        $until = $d['until'] ?? null;
        if ($until !== null && !is_string($until)) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat einen ungültigen Zeitpunkt.");
        }

        $actionOn = $d['actionOn'] ?? null;
        if ($actionOn !== null) {
            if (!is_array($actionOn) || !array_is_list($actionOn)) {
                throw InvalidDefinitionException::single("Schritt '{$name}' hat ein ungültiges 'actionOn'.");
            }
            foreach ($actionOn as $event) {
                if (!is_string($event) || $event === '') {
                    throw InvalidDefinitionException::single("Schritt '{$name}' hat ein ungültiges 'actionOn'.");
                }
            }
        }

        // Nur an Freigaben; anderswo bleiben die Angaben unbeachtet wie jede unbekannte.
        $role = $type === StepType::Approval ? ($d['role'] ?? null) : null;
        if ($role !== null && !is_string($role)) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat eine ungültige Rolle.");
        }
        $dueDays = $type === StepType::Approval ? ($d['dueDays'] ?? null) : null;
        if ($dueDays !== null && !is_int($dueDays)) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat eine ungültige Frist.");
        }

        $tasks = $type === StepType::Tasks ? TaskDefinition::listFrom($d['tasks'] ?? [], $name) : [];

        $rawTransitions = $d['transitions'] ?? [];
        if (!is_array($rawTransitions)) {
            throw InvalidDefinitionException::single("Schritt '{$name}' hat ungültige Übergänge.");
        }
        $transitions = [];
        foreach ($rawTransitions as $entry) {
            if (!is_array($entry)) {
                throw InvalidDefinitionException::single("Schritt '{$name}' enthält einen Übergang, der kein Objekt ist.");
            }
            $transitions[] = Transition::fromArray($entry, $name);
        }

        return new self(
            name: $name,
            type: $type,
            action: $action,
            config: self::map($d['config'] ?? [], 'config', $name),
            transitions: $transitions,
            delaySeconds: $delay,
            untilExpr: $until,
            ui: self::map($d['ui'] ?? [], 'ui', $name),
            actionOn: $actionOn,
            role: $role === null ? null : trim($role),
            dueDays: $dueDays,
            tasks: $tasks,
        );
    }

    /** Läuft die Aktion dieses interaktiven Schritts bei diesem Ereignis? */
    public function runsActionOn(string $event): bool
    {
        return $this->action !== null && ($this->actionOn === null || in_array($event, $this->actionOn, true));
    }

    public function isInteractive(): bool
    {
        return $this->type === StepType::Interactive;
    }

    public function isTimer(): bool
    {
        return $this->type === StepType::Timer;
    }

    public function isAutomatic(): bool
    {
        return $this->type === StepType::Automatic;
    }

    /** Wartet auf den Entscheid einer Person mit der Rolle `role` (ADR 18). */
    /** Ob es nach einer Ablehnung dieser Freigabe einen eigenen Weg gibt (ADR 29). */
    public function continuesAfterRejection(): bool
    {
        return $this->isApproval() && array_any($this->transitions, static fn (Transition $t): bool => $t->isRejection());
    }

    public function isApproval(): bool
    {
        return $this->type === StepType::Approval;
    }

    /** Wartet, bis alle Aufgaben erledigt sind (ADR 26). */
    public function isTasks(): bool
    {
        return $this->type === StepType::Tasks;
    }

    /** Ohne Übergänge ist hier Schluss. */
    public function isTerminal(): bool
    {
        return $this->transitions === [];
    }

    /**
     * «Ein Schritt zurück» ist nur erlaubt, wenn der Autor es eingeschaltet hat (F-56), und
     * nie an einer Freigabe oder an Aufgaben: Was eingereicht ist, bleibt bis zum Entscheid (ADR 18),
     * und Erledigtes gilt (ADR 26).
     */
    public function allowsBack(): bool
    {
        return !$this->isApproval() && !$this->isTasks() && ($this->ui['back'] ?? null) === true;
    }

    /**
     * Die Namen der Eingabefelder, die dieser Schritt tatsächlich anbietet. Anzeigefelder
     * und intern benannte Felder zählen nicht (ADR 6): sonst liesse sich über sie ein
     * Kontextwert überschreiben.
     *
     * @return list<string>
     */
    public function inputFieldNames(): array
    {
        $fields = $this->ui['fields'] ?? null;
        if (!is_array($fields)) {
            return [];
        }

        $names = [];
        foreach ($fields as $field) {
            if (!is_array($field)) {
                continue;
            }
            $name = $field['name'] ?? null;
            if (!is_string($name) || $name === '' || ContextKeys::isInternal($name)) {
                continue;
            }
            if (($field['type'] ?? null) === self::FIELD_DISPLAY) {
                continue;
            }
            $names[] = $name;
        }

        return $names;
    }

    /**
     * @return array<string, mixed>
     */
    public function toArray(): array
    {
        $out = ['type' => $this->type->value];
        if ($this->action !== null) {
            $out['action'] = $this->action;
        }
        if ($this->config !== []) {
            $out['config'] = $this->config;
        }
        if ($this->delaySeconds !== null) {
            $out['delaySeconds'] = $this->delaySeconds;
        }
        if ($this->untilExpr !== null) {
            $out['until'] = $this->untilExpr;
        }
        if ($this->ui !== []) {
            $out['ui'] = $this->ui;
        }
        if ($this->actionOn !== null) {
            $out['actionOn'] = $this->actionOn;
        }
        if ($this->role !== null) {
            $out['role'] = $this->role;
        }
        if ($this->dueDays !== null) {
            $out['dueDays'] = $this->dueDays;
        }
        if ($this->isTasks()) {
            $out['tasks'] = array_map(static fn (TaskDefinition $t): array => $t->toArray(), $this->tasks);
        }
        $out['transitions'] = array_map(static fn (Transition $t): array => $t->toArray(), $this->transitions);

        return $out;
    }

    /**
     * @return array<string, mixed>
     */
    private static function map(mixed $raw, string $field, string $stepName): array
    {
        if (!is_array($raw)) {
            throw InvalidDefinitionException::single("Schritt '{$stepName}' hat ein ungültiges '{$field}'.");
        }

        $out = [];
        foreach ($raw as $key => $value) {
            $out[(string) $key] = $value;
        }

        return $out;
    }
}
