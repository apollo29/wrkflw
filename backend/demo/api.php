<?php

declare(strict_types=1);

/*
 * Bootstrap für `api/index.php` in der Demo:
 *
 *   WF_API_BOOTSTRAP=demo/api.php WF_API_OPEN=1 php -S 127.0.0.1:8080 -t api
 *
 * Mit WF_API_OPEN=1 ist alles offen, wie bei OpenAccessResolver. Der Header `X-Demo-Person` wählt
 * zusätzlich eine Person aus DemoApprovers, damit Freigaben mit Rollen und dem Vier-Augen-Prinzip zu
 * sehen sind. Das ist keine Anmeldung: Jede Anfrage kann jede Person nennen.
 */

use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Http\AccessResolverInterface;
use WorkflowEngine\Http\OpenAccessResolver;
use WorkflowEngine\Rest\Actor;

require_once __DIR__ . '/services.php';

$services = wf_demo_services()['services'];
if (getenv('WF_API_OPEN') !== '1' || (getenv('WF_API_KEY') ?: '') !== '') {
    return $services; // Der Schlüssel geht vor, siehe `api/index.php`.
}

return [$services, new class () implements AccessResolverInterface {
    public function resolve(ServerRequestInterface $request): Access
    {
        $id = $request->getHeaderLine('X-Demo-Person');
        $person = DemoApprovers::PEOPLE[$id] ?? null;

        return $person === null
            ? (new OpenAccessResolver())->resolve($request)
            : new Access(new Actor($id, $person['name']), $person['admin']);
    }
}];
