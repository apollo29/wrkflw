<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Access;

use Illuminate\Contracts\Auth\Access\Gate;
use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Database\QueryException;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Instance\WorkflowInstance;
use WorkflowEngine\Laravel\Support\Reportable;

/**
 * Fragt die Regeln der Host-App (ADR 20). Für eigene Seiten mit einem Durchlauf: Anders als
 * `Gate::allows()` nimmt diese Klasse die ID und prüft bei einem Unter-Ablauf den obersten.
 */
final readonly class WorkflowAccess
{
    /** Workflows, Vorlagen, Datenquellen und die Liste der Durchläufe verwalten; ohne Regel niemand. */
    public const string ADMIN = 'wrkflw.admin';

    /** Einen Ablauf starten, mit {@see WorkflowStart}; ohne Regel niemand. */
    public const string START = 'wrkflw.start';

    /** Einen Durchlauf samt offenem Formular sehen, mit {@see WorkflowInstance}; ohne Regel, wer ihn gestartet hat. */
    public const string VIEW = 'wrkflw.view';

    /** Absenden und zurückgehen, setzt {@see VIEW} voraus; ohne Regel, wer ihn gestartet hat. */
    public const string CONTINUE = 'wrkflw.continue';

    /** Einen fehlgeschlagenen Durchlauf fortsetzen (ADR 25), mit {@see WorkflowInstance}; ohne Regel, wer verwaltet. */
    public const string RESUME = 'wrkflw.resume';

    public function __construct(
        private Gate $gate,
        private ActorResolverInterface $actors,
        private WorkflowRepositoryInterface $workflows,
    ) {
    }

    /** Person und Admin-Recht, wie sie die Anwendungsschicht der Engine erwartet. */
    public function of(Authenticatable $user): Access
    {
        return new Access($this->actors->actor($user), $this->gate->forUser($user)->allows(self::ADMIN));
    }

    public function mayStart(Authenticatable $user, WorkflowStart $start): bool
    {
        return $this->gate->forUser($user)->allows(self::START, [$start]);
    }

    /** Auch `false`, wenn es den Durchlauf nicht gibt. */
    public function mayView(Authenticatable $user, string $instanceId): bool
    {
        $root = $this->root($instanceId);

        return $root !== null && $this->gate->forUser($user)->allows(self::VIEW, [$root]);
    }

    public function mayContinue(Authenticatable $user, string $instanceId): bool
    {
        $root = $this->root($instanceId);

        return $root !== null && $this->gate->forUser($user)->check([self::VIEW, self::CONTINUE], [$root]);
    }

    /** Fehlt der Durchlauf, entscheidet das Recht zur Verwaltung, ob die Engine «unbekannt» melden darf. */
    public function mayResume(Authenticatable $user, string $instanceId): bool
    {
        // Fehlt ein Eltern-Ablauf, entscheidet der Durchlauf selbst: Auch dann muss er sich fortsetzen lassen.
        $instance = $this->root($instanceId) ?? $this->find($instanceId);

        return $instance === null
            ? $this->gate->forUser($user)->allows(self::ADMIN)
            : $this->gate->forUser($user)->allows(self::RESUME, [$instance]);
    }

    /** Der oberste Ablauf; null, wenn er oder einer dazwischen fehlt. */
    private function root(string $instanceId): ?WorkflowInstance
    {
        $instance = $this->find($instanceId);
        while (($parentId = $instance?->parentId()) !== null) {
            $instance = $this->find($parentId);
        }

        return $instance;
    }

    private function find(string $instanceId): ?WorkflowInstance
    {
        try {
            return $this->workflows->findInstance($instanceId);
        } catch (QueryException $e) {
            throw Reportable::of($e);
        }
    }
}
