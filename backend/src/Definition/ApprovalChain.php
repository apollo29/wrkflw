<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Freigabeschritte als Stufen (ADR 18): die erste folgt auf einen Formularschritt, jede
 * weitere direkt auf die vorangehende. So ist nie mehr als eine Stufe offen, und niemand
 * entscheidet, bevor das Formular eingereicht ist. Der eigene Weg nach einer Ablehnung (ADR 29) zählt
 * nicht als Stufe, und auf ihm folgt keine Freigabe mehr.
 */
final class ApprovalChain
{
    public const int ROLE_MAX = 64;

    public const int DUE_DAYS_MAX = 365;

    /** Hier steht im Kontext der Grund einer Ablehnung, wenn sie einen eigenen Weg nimmt. */
    public const string REJECTION = 'rejection';

    private function __construct()
    {
    }

    /**
     * Stufe je Freigabeschritt, ab 1; bei mehreren Wegen zählt der längste.
     *
     * @return array<string, int>
     */
    public static function levels(WorkflowDefinition $def): array
    {
        $previous = [];
        foreach ($def->steps as $step) {
            foreach (self::nextApprovals($def, $step) as $next) {
                if ($step->isApproval()) {
                    $previous[$next][] = $step->name;
                }
            }
        }

        $levels = [];
        $visit = static function (string $name, array $path) use (&$visit, &$levels, $previous): int {
            if (isset($levels[$name])) {
                return $levels[$name];
            }
            $level = 1;
            foreach ($previous[$name] ?? [] as $before) {
                if (!isset($path[$before])) { // ein Kreis ist ein Fehler, den check() meldet
                    $level = max($level, 1 + $visit($before, $path + [$name => true]));
                }
            }

            return $levels[$name] = $level;
        };
        $out = [];
        foreach ($def->steps as $step) {
            if ($step->isApproval()) {
                $out[$step->name] = $visit($step->name, [$step->name => true]);
            }
        }

        return $out;
    }

    /**
     * @param int $maxLevels höchstens so viele Stufen; 0 = keine Freigaben erlaubt
     *
     * @return list<ValidationError>
     */
    public static function check(WorkflowDefinition $def, int $maxLevels): array
    {
        $approvals = array_filter($def->steps, static fn (Step $s): bool => $s->isApproval());
        if ($approvals === []) {
            return [];
        }
        if ($maxLevels < 1) {
            return array_values(array_map(
                static fn (Step $s): ValidationError => self::error($s, 'Freigaben sind in dieser Anwendung nicht eingeschaltet.'),
                $approvals,
            ));
        }

        $errors = [];
        $levels = self::levels($def);
        $withoutForm = self::reachable($def, [$def->startStep], static fn (Step $s): bool => !self::isForm($s) && !$s->isApproval());
        $detached = [];
        $sameRole = [];
        $rejections = false;
        foreach ($approvals as $approval) {
            array_push($errors, ...self::checkStep($approval));

            $others = [];
            $afterRejection = [];
            foreach ($approval->transitions as $t) {
                if ($t->isRejection()) {
                    $afterRejection[] = $t->to;
                } elseif ($def->hasStep($t->to) && !$def->step($t->to)->isApproval()) {
                    $others[] = $t->to;
                }
            }
            $detached += array_intersect_key(self::reachable($def, $others), $approvals);

            $path = self::reachable($def, $afterRejection);
            if (array_intersect_key($path, $approvals) !== []) {
                $errors[] = self::error($approval, 'nach einer Ablehnung darf keine Freigabe mehr folgen, auch nicht über ein Formular davor.');
            }
            if ($afterRejection !== []) {
                $rejections = true;
            }

            $chain = self::laterApprovals($def, $approval);
            if (isset($chain[$approval->name])) {
                // Jeder Schritt des Kreises erreicht sich selbst; gemeldet wird der erste.
                return [...$errors, self::error($approval, 'die Freigaben verweisen im Kreis aufeinander.')];
            }
            foreach (array_keys($chain) as $later) {
                if ($approval->role !== null && trim($approval->role) !== '' && $def->step($later)->role === $approval->role) {
                    $sameRole[$later] = true;
                }
            }
        }

        foreach ($rejections ? $def->steps : [] as $step) {
            if (in_array(self::REJECTION, $step->inputFieldNames(), true)) {
                $errors[] = self::error($step, "ein Feld darf nicht 'rejection' heissen; dort steht der Grund einer Ablehnung.");
            }
        }

        foreach ($approvals as $name => $approval) {
            if (isset($withoutForm[$name])) {
                $errors[] = self::error($approval, 'vor der ersten Freigabe muss auf jedem Weg ein Formularschritt (interaktiv, mit Eingabefeld) stehen.');
            }
            if (isset($detached[$name])) {
                $errors[] = self::error($approval, 'eine weitere Freigabe muss direkt auf die vorangehende folgen, ohne Schritte dazwischen.');
            }
            if (isset($sameRole[$name])) {
                $errors[] = self::error($approval, 'jede Stufe braucht eine andere Rolle.');
            }
            if ($levels[$name] > $maxLevels) {
                $errors[] = self::error($approval, "es sind höchstens {$maxLevels} Freigabestufen erlaubt.");
            }
        }

        return $errors;
    }

    /** Ein Formularschritt: interaktiv und mit mindestens einem Eingabefeld. */
    public static function isForm(Step $step): bool
    {
        return $step->isInteractive() && $step->inputFieldNames() !== [];
    }

    /**
     * @return list<ValidationError>
     */
    private static function checkStep(Step $step): array
    {
        $errors = [];
        $role = trim($step->role ?? '');
        if ($role === '') {
            $errors[] = self::error($step, 'eine Freigabe braucht eine Rolle.');
        } elseif (mb_strlen($role) > self::ROLE_MAX) {
            $errors[] = self::error($step, sprintf('die Rolle darf höchstens %d Zeichen haben.', self::ROLE_MAX));
        }
        if ($step->dueDays !== null && ($step->dueDays < 0 || $step->dueDays > self::DUE_DAYS_MAX)) {
            $errors[] = self::error($step, sprintf('die Frist muss 0 bis %d Tage sein.', self::DUE_DAYS_MAX));
        }
        if ($step->action !== null) {
            $errors[] = self::error($step, 'eine Freigabe hat keine Aktion; sie gehört in den Schritt danach.');
        }
        foreach ($step->transitions as $t) {
            if ($t->event !== null && !$t->isRejection()) {
                $errors[] = self::error($step, 'an einer Freigabe gibt es nur das Ereignis «reject» für den Weg nach einer Ablehnung; nach dem Freigeben hat ein Übergang keines.');
                break;
            }
        }

        return $errors;
    }

    /**
     * @return list<string>
     */
    private static function nextApprovals(WorkflowDefinition $def, Step $step): array
    {
        $next = [];
        foreach ($step->transitions as $t) {
            if (!$t->isRejection() && $def->hasStep($t->to) && $def->step($t->to)->isApproval()) {
                $next[] = $t->to;
            }
        }

        return $next;
    }

    /**
     * Die Stufen, die nach dieser noch folgen.
     *
     * @return array<string, true>
     */
    private static function laterApprovals(WorkflowDefinition $def, Step $approval): array
    {
        $seen = [];
        $queue = self::nextApprovals($def, $approval);
        while ($queue !== []) {
            $name = array_shift($queue);
            if (!isset($seen[$name])) {
                $seen[$name] = true;
                array_push($queue, ...self::nextApprovals($def, $def->step($name)));
            }
        }

        return $seen;
    }

    /**
     * Alle Schritte, die ab `$from` erreichbar sind (diese eingeschlossen).
     *
     * @param list<string>               $from
     * @param (\Closure(Step): bool)|null $passes ob es über diesen Schritt weitergeht
     *
     * @return array<string, true>
     */
    private static function reachable(WorkflowDefinition $def, array $from, ?\Closure $passes = null): array
    {
        $seen = [];
        $queue = $from;
        while ($queue !== []) {
            $name = array_shift($queue);
            if (isset($seen[$name]) || !$def->hasStep($name)) {
                continue;
            }
            $seen[$name] = true;
            $step = $def->step($name);
            if ($passes === null || $passes($step)) {
                foreach ($step->transitions as $t) {
                    $queue[] = $t->to;
                }
            }
        }

        return $seen;
    }

    private static function error(Step $step, string $message): ValidationError
    {
        return new ValidationError(ValidationCode::ApprovalInvalid, "Schritt '{$step->name}': {$message}", $step->name);
    }
}
