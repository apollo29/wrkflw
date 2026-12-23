<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Routing\Route;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Instance\ContextKeys;
use WorkflowEngine\Laravel\Access\WorkflowAccess;
use WorkflowEngine\Laravel\Access\WorkflowStart;

/**
 * Übersetzt zwischen Laravel und der Anwendungsschicht der Engine (ADR 16) und fragt vorher die
 * Regeln der Host-App (ADR 20).
 *
 * @internal
 */
final class ApiController
{
    public function __invoke(Request $request, WorkflowApi $api, WorkflowAccess $access): Response|JsonResponse
    {
        $route = $request->route();
        $key = $route instanceof Route ? $route->getAction('wrkflw') : null;
        if (!$route instanceof Route || !is_string($key)) {
            throw new \LogicException('Dieser Controller läuft nur über ApiRoutes.');
        }

        $user = $request->user();
        $user = $user instanceof Authenticatable ? $user : null;
        $idempotencyKey = $request->header('Idempotency-Key');
        $args = self::args($route);
        $in = new ApiRequest(
            $user === null ? null : self::rights($key, $args, $user, $access),
            $args,
            $request->query->all(),
            // Aus dem rohen Inhalt: Laravel kürzt in `$request->input()` Texte und macht aus '' null.
            ApiRequest::decodeBody(
                $request->getContent(),
                $request->headers->get('Content-Type') ?? '',
                !$request->isJson() && ($request->request->count() > 0 || $request->files->count() > 0),
            ),
            is_string($idempotencyKey) ? $idempotencyKey : null,
        );
        $out = $user === null ? ApiError::unauthorized() : self::denied($key, $in, $user, $access) ?? $api->handle($key, $in);

        return ApiFormat::write($out);
    }

    /**
     * Fortsetzen hat eine eigene Regel (ADR 25). Für die Engine ist es Verwaltung; darum steht ihr Ergebnis
     * bei dieser Route an der Stelle des Admin-Rechts.
     *
     * @param array<string, mixed> $args
     */
    private static function rights(string $route, array $args, Authenticatable $user, WorkflowAccess $access): Access
    {
        $rights = $access->of($user);
        if ($route !== 'POST /instances/{id}/resume') {
            return $rights;
        }
        $id = $args['id'] ?? null;

        return new Access($rights->actor, is_string($id) && $access->mayResume($user, $id));
    }

    /**
     * Die Regel je Route. Was hier fehlt, ist Verwaltung, auch jede neue Route der Engine.
     */
    private static function denied(string $route, ApiRequest $in, Authenticatable $user, WorkflowAccess $access): ?ApiError
    {
        $id = $in->arg('id');

        return match ($route) {
            'POST /workflows/{def}/instances' => $access->mayStart($user, new WorkflowStart(
                $in->arg('def'),
                $in->string('subjectType'),
                $in->string('subjectId'),
                ContextKeys::stripInternal($in->object('context')),
            )) ? null : ApiError::forbidden(),
            // Ohne heikle Werte; die Verwaltung sieht den Durchlauf auch in Liste und Verlauf.
            'GET /instances/{id}' => $in->access()->admin || $access->mayView($user, $id) ? null : InstanceGuard::unknown($id),
            'GET /instances/{id}/current-step' => InstanceGuard::view($access, $user, $id),
            'POST /instances/{id}/events',
            'POST /instances/{id}/back' => InstanceGuard::continue($access, $user, $id),
            // Nur Seitenvorlagen, dafür sorgt die Engine.
            'GET /templates/{id}',
            // Freigaben und Aufgaben hängen an der Rolle, die prüft die Engine.
            'GET /approvals',
            'GET /approvals/{id}',
            'POST /approvals/{id}/approve',
            'POST /approvals/{id}/reject',
            'GET /tasks',
            'GET /instances/{id}/tasks',
            'POST /tasks/{id}/complete' => null,
            default => $in->access()->admin ? null : ApiError::forbidden(),
        };
    }

    /**
     * @return array<string, mixed>
     */
    private static function args(Route $route): array
    {
        $args = [];
        foreach ($route->parameters() as $name => $value) {
            if (is_string($name) && str_starts_with($name, ApiRoutes::PARAMETER_PREFIX)) {
                $args[substr($name, strlen(ApiRoutes::PARAMETER_PREFIX))] = $value;
            }
        }

        return $args;
    }
}
