<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/** Prüft Schritte mit Aufgaben (ADR 26). */
final class TaskSteps
{
    public const int TASKS_MAX = 50;

    public const int KEY_MAX = 64;

    public const int TITLE_MAX = 255;

    private function __construct()
    {
    }

    /**
     * @return list<ValidationError>
     */
    public static function check(Step $step): array
    {
        if (!$step->isTasks()) {
            return [];
        }
        $messages = [];
        $count = count($step->tasks);
        if ($count === 0 || $count > self::TASKS_MAX) {
            $messages[] = sprintf('es braucht 1 bis %d Aufgaben.', self::TASKS_MAX);
        }
        $keys = [];
        foreach ($step->tasks as $index => $task) {
            $name = $task->title !== '' ? "Aufgabe «{$task->title}»" : 'Aufgabe ' . ($index + 1);
            array_push($messages, ...array_map(static fn (string $problem): string => "{$name}: {$problem}", self::problems($task)));
            if ($task->key !== '' && in_array($task->key, $keys, true)) {
                $messages[] = "der Schlüssel '{$task->key}' kommt mehrfach vor.";
            }
            $keys[] = $task->key;
        }
        if ($step->action !== null) {
            $messages[] = 'ein Schritt mit Aufgaben hat keine Aktion; sie gehört in den Schritt danach.';
        }
        if (array_any($step->transitions, static fn (Transition $t): bool => $t->event !== null)) {
            $messages[] = 'ein Übergang nach den Aufgaben hat kein Ereignis; es geht weiter, sobald alle erledigt sind.';
        }

        return array_map(
            static fn (string $message): ValidationError => new ValidationError(ValidationCode::TasksInvalid, "Schritt '{$step->name}': {$message}", $step->name),
            $messages,
        );
    }

    /**
     * @return list<string>
     */
    private static function problems(TaskDefinition $task): array
    {
        $problems = [];
        foreach ([['der Schlüssel', $task->key, self::KEY_MAX], ['der Titel', $task->title, self::TITLE_MAX], ['die Rolle', $task->role, ApprovalChain::ROLE_MAX]] as [$what, $value, $max]) {
            if ($value === '') {
                $problems[] = "{$what} fehlt.";
            } elseif (mb_strlen($value) > $max) {
                $problems[] = "{$what} darf höchstens {$max} Zeichen haben.";
            }
        }
        if (str_contains($task->title, '{{')) {
            $problems[] = 'der Titel ist fester Text; Platzhalter gibt es darin nicht.';
        }
        if ($task->dueDays !== null && ($task->dueDays < 0 || $task->dueDays > ApprovalChain::DUE_DAYS_MAX)) {
            $problems[] = sprintf('die Frist muss 0 bis %d Tage sein.', ApprovalChain::DUE_DAYS_MAX);
        }

        return $problems;
    }
}
