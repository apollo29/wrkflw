<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Contracts\Auth\Authenticatable;
use Illuminate\Contracts\Routing\ResponseFactory;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Routing\Route;
use Illuminate\Routing\UrlGenerator;
use Illuminate\Support\HtmlString;
use Symfony\Component\HttpKernel\Exception\HttpException;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Form\FormResult;
use WorkflowEngine\Form\StepForms;
use WorkflowEngine\Laravel\Access\WorkflowAccess;
use WorkflowEngine\Laravel\Support\Settings;

/**
 * Der offene Schritt als gewöhnliches Formular im Layout der Host-App (`forms.view`), mit denselben
 * Rechten wie über die API.
 *
 * @internal
 */
final readonly class FormPages
{
    private const string ID = ApiRoutes::PARAMETER_PREFIX . 'id';
    private const string SENT = 'wrkflw.sent';

    public function __construct(
        private StepForms $forms,
        private WorkflowAccess $access,
        private Settings $settings,
        private ResponseFactory $responses,
        private UrlGenerator $urls,
    ) {
    }

    public function show(Request $request): Response|RedirectResponse
    {
        $id = self::id($request);
        $user = self::user($request);

        $denied = InstanceGuard::view($this->access, $user, $id);
        if ($denied !== null && $request->hasSession() && $request->session()->get(self::SENT) === $id) {
            return $this->respond($request, $id, $this->forms->sent($this->url($request, $id)));
        }

        return $this->respond($request, $id, $denied ?? $this->forms->show($id, $this->of($user), $this->url($request, $id)));
    }

    public function submit(Request $request): Response|RedirectResponse
    {
        $id = self::id($request);
        $user = self::user($request);
        // Laravel macht aus einem geleerten Feld null; damit bliebe der alte Wert stehen.
        $post = array_map(static fn (mixed $value): mixed => $value ?? '', $request->request->all());

        $denied = InstanceGuard::continue($this->access, $user, $id);
        if ($denied !== null && $this->forms->wasSent($id, $post)) {
            return $this->accepted($request, $id); // der zweite Klick eines Doppelklicks
        }

        return $this->respond($request, $id, $denied ?? $this->forms->submit($id, $this->of($user), $post, $request->allFiles(), $this->url($request, $id)));
    }

    /** Für `uploadFile` von `<wf-runner>`; das CSRF-Token prüft die Middleware wie bei der API. */
    public function upload(Request $request): Response|JsonResponse
    {
        $id = self::id($request);
        $user = $request->user();
        if (!$user instanceof Authenticatable) {
            return ApiFormat::write(ApiError::unauthorized());
        }
        $step = $request->request->get('step');
        $field = $request->request->get('field');
        $result = InstanceGuard::continue($this->access, $user, $id) ?? $this->forms->upload(
            $id,
            $this->of($user),
            is_string($step) ? $step : '',
            is_string($field) ? $field : '',
            $request->file('file'),
        );

        return ApiFormat::write($result instanceof ApiError ? $result : new ApiResult(200, $result->value !== null
            ? ['value' => $result->value]
            : ['rejected' => $result->rejection]));
    }

    private function respond(Request $request, string $id, FormResult|ApiError $result): Response|RedirectResponse
    {
        if ($result instanceof ApiError) {
            throw new HttpException($result->status, $result->message);
        }
        if ($result->accepted) {
            return $this->accepted($request, $result->instanceId ?? $id);
        }
        $view = $this->settings->text('forms.view')
            ?? throw new HttpException(404); // Diese Seite hat die App nicht eingerichtet.

        return $this->responses->view($view, ['form' => new HtmlString($result->html), 'instanceId' => $id], $result->status, FormResult::HEADERS);
    }

    /** Merkt es sich für die nächste Seite: Darf die Person den Durchlauf nicht mehr sehen, steht dort die Bestätigung. */
    private function accepted(Request $request, string $id): RedirectResponse
    {
        if ($request->hasSession()) {
            $request->session()->flash(self::SENT, $id);
        }

        return new RedirectResponse($this->url($request, $id), 303);
    }

    private function of(Authenticatable $user): Access
    {
        return $this->access->of($user);
    }

    /**
     * Dieselbe Route samt Angaben einer eigenen Gruppe, etwa dem Mandanten. Ohne Host: Hinter einem Proxy,
     * den Laravel nicht kennt, stimmte dessen Schema oft nicht.
     */
    private function url(Request $request, string $id): string
    {
        $route = self::route($request);

        $url = $this->urls->toRoute($route, [...$route->originalParameters(), self::ID => $id], true);

        return (string) parse_url($url, PHP_URL_PATH);
    }

    private static function user(Request $request): Authenticatable
    {
        $user = $request->user();

        return $user instanceof Authenticatable ? $user : throw new HttpException(401);
    }

    private static function id(Request $request): string
    {
        $id = self::route($request)->originalParameter(self::ID);

        return is_string($id) ? $id : '';
    }

    private static function route(Request $request): Route
    {
        $route = $request->route();

        return $route instanceof Route ? $route : throw new \LogicException('Diese Seiten laufen nur über FormRoutes.');
    }
}
