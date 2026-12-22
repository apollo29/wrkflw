<?php

declare(strict_types=1);

/*
 * Demo ohne Framework (#45): eine kleine Host-App mit den Web Components, wie sie auch in
 * Blade oder Hotwire stehen. Seiten, API und Bundles kommen vom selben Ursprung:
 *
 *   php -S 127.0.0.1:8081 demo/host/index.php
 *
 * Zeigt, was der Host beiträgt: Anmeldung (hier nur eine Auswahl ohne Passwort), CSRF-Schutz,
 * strenge Content-Security-Policy, Rechte je Seite und je Route, und wem ein
 * Durchlauf gehört. Nur für die Entwicklung, nie erreichbar betreiben.
 *
 * Umgebung wie `demo/services.php`, dazu:
 *   WF_DEMO_ELEMENTS   Ordner der Bundles (Standard: frontend/dist/workflow-elements)
 */

use Psr\Http\Message\ResponseInterface as Response;
use Psr\Http\Message\ServerRequestInterface as Request;
use Psr\Http\Server\RequestHandlerInterface;
use Slim\Exception\HttpNotFoundException;
use Slim\Factory\AppFactory;
use Slim\Routing\RouteContext;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Form\FormCsrfInterface;
use WorkflowEngine\Form\StepForms;
use WorkflowEngine\Http\AccessResolverInterface;
use WorkflowEngine\Http\ApiFactory;
use WorkflowEngine\Http\ErrorMapper;
use WorkflowEngine\Rest\Actor;

require_once dirname(__DIR__) . '/services.php';

/** Die gewählte Person aus der Sitzung. Hier stünde die Anmeldung der Host-App. */
final readonly class DemoSession implements AccessResolverInterface, FormCsrfInterface
{
    public string $csrf;

    public function __construct()
    {
        session_name('wrkflw_demo');
        session_start(['cookie_httponly' => true, 'cookie_samesite' => 'Lax', 'use_strict_mode' => true]);
        $csrf = $_SESSION['csrf'] ?? null;
        $this->csrf = is_string($csrf) ? $csrf : bin2hex(random_bytes(32));
        $_SESSION['csrf'] = $this->csrf;
    }

    public function fieldName(): string
    {
        return 'csrf';
    }

    public function token(): string
    {
        return $this->csrf;
    }

    public function isValid(string $token): bool
    {
        return hash_equals($this->csrf, $token);
    }

    public function personId(): string
    {
        $id = $_SESSION['person'] ?? null;

        return is_string($id) && isset(DemoApprovers::PEOPLE[$id]) ? $id : 'team';
    }

    public function change(string $personId): void
    {
        session_regenerate_id(true);
        unset($_SESSION['csrf']); // neue Person, neues Token
        $_SESSION['person'] = isset(DemoApprovers::PEOPLE[$personId]) ? $personId : 'team';
    }

    public function access(): Access
    {
        $person = DemoApprovers::PEOPLE[$this->personId()];

        return new Access(new Actor($this->personId(), $person['name']), $person['admin']);
    }

    public function resolve(Request $request): Access
    {
        return $this->access();
    }
}

function wf_host_e(string $text): string
{
    return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE, 'UTF-8');
}

/**
 * Ein Element mit seinen Attributen; leere Werte entfallen.
 *
 * @param array<string, string> $attributes
 */
function wf_host_element(string $tag, array $attributes): string
{
    $html = '';
    foreach (array_filter($attributes, static fn (string $value): bool => $value !== '') as $name => $value) {
        $html .= ' ' . $name . '="' . wf_host_e($value) . '"';
    }

    return "<{$tag} api-base=\"/api\"{$html}></{$tag}>";
}

/** Platzhalter aus der Adresse; Slim hat ihn schon dekodiert. */
function wf_host_arg(Request $request, string $name): string
{
    $value = $request->getAttribute($name);

    return is_string($value) ? $value : '';
}

$session = new DemoSession();
$services = wf_demo_services()['services'];

/**
 * Gehört der Durchlauf der angemeldeten Person? Das prüft die Engine nicht, nur der Host kennt die
 * Personen. Bei einem Unter-Ablauf zählt, wem der oberste Ablauf gehört.
 */
$owns = static function (string $instanceId) use ($services, $session): bool {
    $instance = $services->workflows->findInstance($instanceId);
    while (($parentId = $instance?->parentId()) !== null) {
        $instance = $services->workflows->findInstance($parentId);
    }

    return $instance?->subjectType === 'person' && $instance->subjectId === $session->personId();
};
$app = AppFactory::create();

$page = static function (Response $response, string $title, string $body, int $status = 200) use ($session): Response {
    $nonce = base64_encode(random_bytes(16));
    $people = '';
    foreach (DemoApprovers::PEOPLE as $id => $person) {
        $people .= '<option value="' . wf_host_e($id) . '"' . ($id === $session->personId() ? ' selected' : '') . '>' . wf_host_e($person['name']) . '</option>';
    }
    $links = ['/' => 'Start', '/freigaben' => 'Meine Freigaben'] + ($session->access()->admin ? ['/workflows' => 'Verwaltung'] : []);
    $nav = '';
    foreach ($links as $url => $label) {
        $nav .= "<a href=\"{$url}\">{$label}</a>";
    }
    [$heading, $csrf] = [wf_host_e($title), wf_host_e($session->csrf)];
    $response->getBody()->write(<<<HTML
        <!doctype html>
        <html lang="de">
        <head>
          <meta charset="utf-8">
          <meta name="viewport" content="width=device-width, initial-scale=1">
          <meta name="csrf-token" content="{$csrf}">
          <title>{$heading} · wrkflw ohne Framework</title>
          <link rel="icon" href="/favicon.ico">
          <link rel="stylesheet" href="/host/tokens.css">
          <link rel="stylesheet" href="/host/host.css">
          <script type="importmap" nonce="{$nonce}">
            { "imports": { "@apollo29/workflow-elements": "/vendor/wrkflw/wf-elements.js" } }
          </script>
          <script type="module" src="/host/app.js"></script>
        </head>
        <body class="wf">
          <header>
            <nav aria-label="Hauptnavigation">{$nav}</nav>
            <form method="post" action="/person">
              <input type="hidden" name="csrf" value="{$csrf}">
              <label>Angemeldet als <select name="person">{$people}</select></label>
              <button>Wechseln</button>
            </form>
          </header>
          <main>
            <h1>{$heading}</h1>
            {$body}
          </main>
        </body>
        </html>
        HTML);

    return $response
        ->withStatus($status)
        ->withHeader('Content-Type', 'text/html; charset=utf-8')
        ->withHeader('Cache-Control', 'no-store')
        ->withHeader('X-Content-Type-Options', 'nosniff')
        ->withHeader('Content-Security-Policy', "default-src 'none'; script-src 'self' 'nonce-{$nonce}'; style-src 'self'; connect-src 'self'; img-src 'self' https:; form-action 'self'; base-uri 'none'; frame-ancestors 'none'");
};

$redirect = static fn (Response $response, string $url): Response => $response->withStatus(303)->withHeader('Location', $url);

// 1. Seiten für alle
$app->get('/', static fn (Request $request, Response $response): Response => $page($response, 'Spesen', '
    <p>Alex erfasst Spesen, Kim und danach Robin geben sie frei. Wechsle dafür oben die Person.</p>
    <form method="post" action="/durchlauf">
      <input type="hidden" name="csrf" value="' . wf_host_e($session->csrf) . '">
      <button class="primary">Spesen erfassen</button>
      <button name="art" value="formular">Ohne JavaScript erfassen</button>
    </form>'));

$app->post('/person', static function (Request $request, Response $response) use ($session, $redirect): Response {
    $form = $request->getParsedBody();
    $person = is_array($form) ? $form['person'] ?? null : null;
    $session->change(is_string($person) ? $person : '');

    return $redirect($response, '/');
});

$app->post('/durchlauf', static function (Request $request, Response $response) use ($redirect, $services, $session): Response {
    $form = $request->getParsedBody();
    $page = is_array($form) && ($form['art'] ?? null) === 'formular' ? '/formular/' : '/durchlauf/';

    // Die Person gehört als Bezug an den Durchlauf, siehe $owns.
    return $redirect($response, $page . rawurlencode($services->engine->start('spesen', [], 'person', $session->personId())->id));
});

$missing = static fn (Response $response): Response => $page($response, 'Nicht gefunden', '<p>Diesen Durchlauf gibt es nicht.</p>', 404);

$app->get('/durchlauf/{id}', static function (Request $request, Response $response) use ($missing, $owns, $page): Response {
    $id = wf_host_arg($request, 'id');
    if (!$owns($id)) {
        return $missing($response);
    }
    $fallback = '<noscript><p><a href="/formular/' . wf_host_e(rawurlencode($id)) . '">Ohne JavaScript weiter</a></p></noscript>';

    return $page($response, 'Durchlauf', wf_host_element('wf-runner', ['instance-id' => $id]) . $fallback);
});

// Derselbe Durchlauf als gewöhnliches Formular, ohne JavaScript (docs/formulare-ohne-javascript.md).
// Ein Ablauf mit Seitenvorlage bräuchte dazu einen HtmlSanitizer, einer mit Datei-Feld einen Upload.
$forms = new StepForms(new WorkflowApi($services), $session);
$app->map(['GET', 'POST'], '/formular/{id}', static function (Request $request, Response $response) use ($forms, $missing, $owns, $page, $redirect, $session): Response {
    $id = wf_host_arg($request, 'id');
    if (!$owns($id)) {
        return $missing($response);
    }
    $url = '/formular/' . rawurlencode($id);
    $post = $request->getParsedBody();
    $result = $request->getMethod() === 'POST'
        ? $forms->submit($id, $session->access(), is_array($post) ? $post : [], [], $url)
        : $forms->show($id, $session->access(), $url);
    if ($result instanceof ApiError) {
        return $page($response, 'Fehler', '<p>' . wf_host_e($result->message) . '</p>', $result->status);
    }

    return $result->accepted
        ? $redirect($response, '/formular/' . rawurlencode($result->instanceId ?? $id))
        : $page($response, 'Durchlauf ohne JavaScript', $result->html, $result->status);
});

$app->get('/freigaben', static fn (Request $request, Response $response): Response => $page(
    $response,
    'Freigaben',
    wf_host_element('wf-approvals', ['detail-url' => '/freigaben/{id}']),
));

$app->get('/freigaben/{id}', static fn (Request $request, Response $response): Response => $page(
    $response,
    'Freigabe',
    wf_host_element('wf-approval', ['approval-id' => wf_host_arg($request, 'id')]) . '<p><a href="/freigaben">Alle Freigaben</a></p>',
));

// 2. Seiten der Administration. Welche davon es gibt, sagt GET /capabilities; <wf-admin-nav> lässt die übrigen weg.
$adminNav = static fn (string $current): string => wf_host_element('wf-admin-nav', [
    'current' => $current,
    'overview-url' => '/workflows',
    'instances-url' => '/instanzen',
    'templates-url' => '/vorlagen',
    'publications-url' => '/oeffentlich',
    'data-sources-url' => '/datenquellen',
]);
/** Ein Wert aus der Adresse, sonst leer. */
$query = static function (Request $request, string $name): string {
    $value = $request->getQueryParams()[$name] ?? '';

    return is_string($value) ? $value : '';
};
$urls = ['editor-url' => '/workflows/{id}', 'version-url' => '/workflows/{id}/v/{version}'];
$adminPages = [
    ['/workflows', 'Workflows', 'overview', static fn (): string => wf_host_element('wf-overview', ['new-url' => '/workflows/neu'] + $urls)],
    ['/workflows/neu', 'Neuer Workflow', 'overview', static fn (): string => wf_host_element('wf-editor', ['overview-url' => '/workflows'])],
    ['/workflows/{id}', 'Workflow bearbeiten', 'overview', static fn (Request $request): string => wf_host_element('wf-editor', [
        'definition-id' => wf_host_arg($request, 'id'),
        'overview-url' => '/workflows',
    ])],
    ['/workflows/{id}/v/{version}', 'Ältere Version', 'overview', static fn (Request $request): string => wf_host_element('wf-editor', [
        'definition-id' => wf_host_arg($request, 'id'),
        'version' => wf_host_arg($request, 'version'),
        'overview-url' => '/workflows',
    ])],
    ['/instanzen', 'Instanzen', 'instances', static fn (Request $request): string => wf_host_element('wf-instances', [
        // Ohne `instance-url`: Fremde Durchläufe zeigt diese Host-App auch der Administration nicht.
        'status' => $query($request, 'status'),
    ])],
    ['/vorlagen', 'Vorlagen', 'templates', static fn (Request $request): string => wf_host_element('wf-templates', [
        'type' => $query($request, 'type'),
        'template-id' => $query($request, 'id'),
    ] + $urls)],
    ['/oeffentlich', 'Veröffentlichungen', 'publications', static fn (Request $request): string => wf_host_element('wf-publication-manager', [
        'publication' => $query($request, 'name'),
    ])],
    ['/datenquellen', 'Datenquellen', 'data-sources', static fn (Request $request): string => wf_host_element('wf-source-manager', [
        'area' => $query($request, 'area'),
        'source-id' => $query($request, 'id'),
    ])],
];
foreach ($adminPages as [$path, $title, $current, $body]) {
    $app->get($path, static fn (Request $request, Response $response): Response => $session->access()->admin
        ? $page($response, $title, $adminNav($current) . $body($request))
        : $page($response, 'Kein Zugriff', '<p>Diese Seite ist der Administration vorbehalten.</p>', 403));
}

// 3. Dateien: Bundles der Elemente, Tokens, Stil und Skript der Seite
$frontend = dirname(__DIR__, 3) . '/frontend';
$elements = getenv('WF_DEMO_ELEMENTS');
$elements = is_string($elements) && $elements !== '' ? $elements : $frontend . '/dist/workflow-elements';
$files = [
    '/vendor/wrkflw/wf-elements.js' => $elements . '/wf-elements.js',
    '/vendor/wrkflw/wf-templates.js' => $elements . '/wf-templates.js',
    '/vendor/wrkflw/wf-editor.js' => $elements . '/wf-editor.js',
    '/vendor/wrkflw/wf-admin.js' => $elements . '/wf-admin.js',
    '/favicon.ico' => $frontend . '/projects/demo/public/favicon.ico',
    '/host/tokens.css' => $frontend . '/projects/workflow-client/src/lib/styles/tokens.css',
    '/host/host.css' => __DIR__ . '/host.css',
    '/host/app.js' => __DIR__ . '/app.js',
];
foreach ($files as $url => $file) {
    $app->get($url, static function (Request $request, Response $response) use ($file): Response {
        if (!is_file($file)) {
            $response->getBody()->write(basename($file) . ' fehlt; zuerst in frontend/ «npm run build:elements» ausführen.');

            return $response->withStatus(404)->withHeader('Content-Type', 'text/plain; charset=utf-8');
        }
        $response->getBody()->write((string) file_get_contents($file));

        return $response->withHeader('X-Content-Type-Options', 'nosniff')->withHeader('Content-Type', match (pathinfo($file, PATHINFO_EXTENSION)) {
            'css' => 'text/css; charset=utf-8',
            'ico' => 'image/x-icon',
            default => 'text/javascript; charset=utf-8',
        });
    });
}

// 4. API: ohne Admin-Recht nur, was Durchlauf und Freigaben brauchen. Der Guard kennt nur die Route;
//    wem ein Durchlauf gehört und welche Vorlagen offen sind, prüft Punkt 5.
$allowed = [
    'GET /instances/{id}/current-step',
    'POST /instances/{id}/events',
    'POST /instances/{id}/back',
    'GET /templates/{id}',
    'GET /approvals',
    'GET /approvals/{id}',
    'POST /approvals/{id}/approve',
    'POST /approvals/{id}/reject',
];
ApiFactory::mount($app, '/api', $services, $session, static fn (string $route, Access $access): bool => $access->admin || in_array($route, $allowed, true));

// 5. Fremde Durchläufe und Vorlagen für Mails: 404, als gäbe es sie nicht. Das gilt auch für die
//    Administration, denn ein offenes Formular zeigt heikle Werte.
$app->add(static function (Request $request, RequestHandlerInterface $handler) use ($app, $owns, $services, $session): Response {
    $route = RouteContext::fromRequest($request)->getRoute();
    $id = $route?->getArgument('id') ?? '';
    $visible = match ($route?->getPattern()) {
        '/api/instances/{id}/current-step', '/api/instances/{id}/events', '/api/instances/{id}/back' => $owns($id),
        '/api/templates/{id}' => $session->access()->admin || $services->templates->findTemplate($id)?->type === TemplateType::Page,
        default => true,
    };

    return $visible ? $handler->handle($request) : ErrorMapper::respond(new NotFoundException('Nicht gefunden.'), $app->getResponseFactory()->createResponse());
});

// 6. CSRF-Schutz für Seiten und API: Feld im Formular oder Header der Elemente. 419 wie Laravel;
//    die Elemente bitten dann, die Seite neu zu laden.
$app->add(static function (Request $request, RequestHandlerInterface $handler) use ($app, $session): Response {
    if (!in_array($request->getMethod(), ['GET', 'HEAD'], true)) {
        $form = $request->getParsedBody();
        $field = is_array($form) ? $form['csrf'] ?? null : null;
        $token = $request->getHeaderLine('X-CSRF-Token') ?: $field;
        if (!is_string($token) || !hash_equals($session->csrf, $token)) {
            $response = $app->getResponseFactory()->createResponse(419);
            $response->getBody()->write('Die Sitzung ist abgelaufen. Bitte die Seite neu laden.');

            return $response->withHeader('Content-Type', 'text/plain; charset=utf-8');
        }
    }

    return $handler->handle($request);
});
$app->addBodyParsingMiddleware();
$app->addRoutingMiddleware();
$app->addErrorMiddleware(false, true, false)->setErrorHandler(
    HttpNotFoundException::class,
    static fn (): Response => $page($app->getResponseFactory()->createResponse(), 'Nicht gefunden', '<p>Diese Seite gibt es nicht.</p>', 404),
);
$app->run();
