<?php

declare(strict_types=1);

/*
 * HTTP-Einstieg der Engine (Slim 4), z. B. `php -S 127.0.0.1:8080 -t api`.
 *
 * WF_API_BOOTSTRAP zeigt auf eine PHP-Datei der Host-App, die ein fertig verdrahtetes
 * WorkflowEngine\Http\ApiServices zurückgibt (Engine, Ablage, Aktionen, Datenmodelle,
 * optional Datenquellen). Die Engine kennt die Host-App nicht (ADR 1).
 *
 * Zugriff (ADR 11):
 *  - die Bootstrap-Datei gibt [ApiServices, WorkflowEngine\Http\AccessResolverInterface] zurück
 *    → nur dieser Resolver gilt; ist er ungültig, antwortet jede Anfrage mit 500
 *  - sonst WF_API_KEY gesetzt   → `Authorization: Bearer <key>`, Actor «api» mit Admin-Recht
 *  - WF_API_OPEN=1        → ohne Anmeldung (nur Entwicklung und Demo)
 *  - sonst                → 500, kein Zugriff eingerichtet
 */

use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Http\AccessResolverInterface;
use WorkflowEngine\Http\ApiFactory;
use WorkflowEngine\Http\ApiKeyAccessResolver;
use WorkflowEngine\Http\OpenAccessResolver;

foreach ([dirname(__DIR__) . '/vendor/autoload.php', dirname(__DIR__, 4) . '/autoload.php'] as $file) {
    if (is_file($file)) {
        require $file;
        break;
    }
}

$fail = static function (string $message): never {
    http_response_code(500);
    header('Content-Type: application/json');
    echo json_encode(['error' => ['code' => 'configuration', 'message' => $message]], JSON_UNESCAPED_UNICODE);
    error_log('wrkflw: ' . $message);
    exit;
};

$bootstrap = getenv('WF_API_BOOTSTRAP');
if (!is_string($bootstrap) || !is_file($bootstrap)) {
    $fail('WF_API_BOOTSTRAP muss auf eine PHP-Datei zeigen, die ApiServices zurückgibt.');
}

// Ausgaben der Bootstrap-Datei (eine Leerzeile vor `<?php`, Warnungen mit display_errors=1) gehören nicht in
// die Antwort: Danach liessen sich weder Statuscode noch Kopfzeilen setzen.
$level = ob_get_level();
ob_start();
$error = null;
try {
    $result = require $bootstrap;
} catch (Throwable $e) {
    $error = $e;
}
$output = '';
while (ob_get_level() > $level) {
    $output = ob_get_clean() . $output;
}
if ($output !== '') {
    error_log('wrkflw: Die Bootstrap-Datei hat etwas ausgegeben; es fehlt in der Antwort.');
}
if ($error !== null) {
    // Ohne Aufrufliste: Ihre Argumente können Zugangsdaten enthalten.
    error_log(sprintf('wrkflw: %s in %s:%d: %s', $error::class, $error->getFile(), $error->getLine(), $error->getMessage()));
    $fail('Die Bootstrap-Datei ist gescheitert. Der Grund steht im Log des Servers.');
}
$services = is_array($result) ? $result[0] ?? null : $result;
if (!$services instanceof ApiServices) {
    $fail('Die Bootstrap-Datei hat kein ApiServices zurückgegeben.');
}

if (is_array($result)) {
    // Die Host-App bestimmt den Zugriff selbst. Stimmt daran etwas nicht, gilt nie WF_API_KEY oder WF_API_OPEN.
    $access = $result[1] ?? null;
    if (count($result) !== 2 || !$access instanceof AccessResolverInterface) {
        $fail('Die Bootstrap-Datei muss [ApiServices, WorkflowEngine\Http\AccessResolverInterface] zurückgeben.');
    }
} else {
    $key = getenv('WF_API_KEY');
    $access = match (true) {
        is_string($key) && $key !== '' => new ApiKeyAccessResolver($key),
        getenv('WF_API_OPEN') === '1' => new OpenAccessResolver(),
        default => $fail('Kein Zugriff eingerichtet: WF_API_KEY setzen, WF_API_OPEN=1 (nur Entwicklung) oder einen AccessResolver liefern.'),
    };
}

ApiFactory::create($services, $access)->run();
