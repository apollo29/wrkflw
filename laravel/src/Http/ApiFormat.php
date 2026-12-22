<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Symfony\Component\HttpFoundation\Response as AnyResponse;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiResult;

/**
 * Äusserste Middleware der API: Auch was Laravel oder die App davor beantwortet (Anmeldung, CSRF),
 * kommt im Fehlerformat der Engine an statt als Umleitung oder HTML-Seite.
 *
 * @internal
 */
final class ApiFormat
{
    private const string WRITTEN = 'X-Wrkflw-Written';

    /**
     * @param \Closure(Request): AnyResponse $next
     */
    public function handle(Request $request, \Closure $next): AnyResponse
    {
        // Laravel antwortet damit als JSON, und die Sitzung merkt sich die Adresse nicht als letzte Seite.
        $request->headers->set('Accept', 'application/json');
        $request->headers->set('X-Requested-With', 'XMLHttpRequest');

        $response = $next($request);
        if ($response->headers->has(self::WRITTEN)) {
            $response->headers->remove(self::WRITTEN);

            return $response;
        }
        $status = $response->getStatusCode();
        $error = match (true) {
            // Die API leitet nie um. Hier wollte eine Middleware zur Anmeldung.
            $response->isRedirection(), $status === 401 => ApiError::unauthorized(),
            $status === 403 => ApiError::forbidden(),
            $status === 404 => ApiError::notFound(),
            $status === 419 => new ApiError(419, 'session_expired', 'Die Sitzung ist abgelaufen. Bitte die Seite neu laden.'),
            $status === 429 => new ApiError(429, 'too_many_requests', 'Zu viele Anfragen. Bitte später nochmals versuchen.'),
            $status === 500 => new ApiError(500, 'internal_error', 'Interner Serverfehler.'),
            default => null,
        };
        if ($error === null) {
            return $response;
        }

        $formatted = self::write($error);
        $formatted->headers->remove(self::WRITTEN);
        // Neues Token und neue Sitzung müssen beim Browser ankommen.
        foreach ($response->headers->getCookies() as $cookie) {
            $formatted->headers->setCookie($cookie);
        }
        if ($response->headers->has('Retry-After')) {
            $formatted->headers->set('Retry-After', $response->headers->get('Retry-After'));
        }

        return $formatted;
    }

    public static function write(ApiResult|ApiError $out): Response|JsonResponse
    {
        $result = $out instanceof ApiError ? $out->toResult() : $out;
        // Angaben aus Formularen gehören in keinen Zwischenspeicher, auch nicht in den des Browsers.
        $headers = $result->headers + ['Cache-Control' => 'no-store, private', self::WRITTEN => '1'];

        return $result->payload === null
            ? new Response('', $result->status, $headers)
            : new JsonResponse($result->payload, $result->status, $headers, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }
}
