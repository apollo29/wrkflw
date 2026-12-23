<?php

declare(strict_types=1);

namespace WorkflowEngine\Instance;

/**
 * Engine-interne Kontext-Schlüssel beginnen mit `__`. Sie lassen sich nie über ein
 * Ereignis setzen und verlassen die Engine nicht (F-101, ADR 6).
 */
final class ContextKeys
{
    public const string INTERNAL_PREFIX = '__';

    /** Verweis eines Kind-Ablaufs auf den wartenden Eltern-Ablauf. */
    public const string PARENT_LINK = '__parent';

    /** Der Eltern-Ablauf wartet auf diesen Kind-Durchlauf. */
    public const string AWAIT_WORKFLOW = '__awaitWorkflow';

    /** Verschachtelungstiefe verknüpfter Abläufe. */
    public const string SUB_DEPTH = '__subDepth';

    /** Bereits angewendete Ereignis-IDs (Idempotenz, Q-04). */
    public const string APPLIED_EVENTS = '__appliedEventIds';

    /** Actor-IDs aller, die in diesem Durchlauf Angaben eingereicht haben (Vier-Augen, ADR 18). */
    public const string SUBMITTED_BY = '__submittedBy';

    /** Actor-ID der Person, die den Durchlauf gestartet hat; fehlt, wenn es niemand war (#46). */
    public const string STARTED_BY = '__startedBy';

    /** Namen heikler Felder, eigene und die verknüpfter Abläufe; die API gibt sie nicht aus (ADR 18). */
    public const string SENSITIVE = '__sensitive';

    /** Angelegt, aber noch nicht gelaufen; wer den Durchlauf startet, entfernt den Eintrag (#46). */
    public const string START_PENDING = '__startPending';

    /** Durchlauf, dessen Aktion diesen gestartet hat, auch wenn er nicht wartet (ADR 23). */
    public const string STARTED_FROM = '__startedFrom';

    /**
     * Der Unter-Ablauf ist zu Ende: Der Eltern-Ablauf geht vom selben Schritt weiter, ohne die Aktion zu
     * wiederholen. Eine Liste mit `id`, `definitionId`, `status` steht für ein Ergebnis ohne Inhalt.
     */
    public const string SUB_WORKFLOW_DONE = '__subWorkflowDone';

    /** Die Inhalte wurden über das Subjekt gelöscht (ADR 23); nennt die bekannten Unter-Abläufe. */
    public const string ERASED = '__erased';

    /**
     * Actor-ID der Person, deren Ablehnung einen eigenen Weg genommen hat (ADR 29). Der Durchlauf endet darum
     * als abgelehnt, und mit den Kommentaren dieser Person geht auch die Kopie des Grunds.
     */
    public const string REJECTED_BY = '__rejectedBy';

    /** Seit wann ihn der Hintergrundlauf nicht lesen oder speichern kann (ADR 25); nur für die Übersicht. */
    public const string BLOCKED = '__blocked';

    private function __construct()
    {
    }

    public static function isInternal(string $key): bool
    {
        return str_starts_with($key, self::INTERNAL_PREFIX);
    }

    /**
     * @param array<string, mixed> $context
     *
     * @return array<string, mixed>
     */
    public static function stripInternal(array $context): array
    {
        return array_filter($context, static fn (string $key): bool => !self::isInternal($key), ARRAY_FILTER_USE_KEY);
    }
}
