# Umstieg von 3.x auf 4.0

Dieser Leitfaden beschreibt, was eine Host-App beim Umstieg auf Engine `v4.0.0` tun muss
und was unverändert bleibt. 4.0 bündelt die Teil-Issues aus #47 (Paketschnitt, Ablage über
einen Query-Builder, Migrationen, Laravel-Integration, Web Components, Freigaben), damit
Hosts nur einmal migrieren. Die Kapitel kommen mit den Teil-Issues dazu; dieser Stand
enthält Kapitel 1 (#42).

## 1. Kern ohne Slim, REST-API als Adapter (#42, ADR 16)

Der Vertrag der REST-API (`docs/openapi.yaml`) bleibt gleich: Routen, Statuscodes,
Fehlerformat und Antworten. Der Angular-Client braucht keine Änderung.

### Slim-Hosts (`ApiFactory::create()` oder `::mount()`)

1. **Slim selbst verlangen.** `apollo29/workflow-engine` bringt Slim nicht mehr mit; es
   steht nur unter `suggest`:

   ```bash
   composer require apollo29/workflow-engine:^4.0 slim/slim:^4.14 slim/psr7:^1.7
   ```

   Ohne diese beiden Pakete scheitert das Laden von `WorkflowEngine\Http\ApiFactory`.
   Dasselbe gilt für den Einstieg `backend/api/index.php`.
2. **Sonst nichts Pflicht.** `ApiFactory::create()`, `ApiFactory::mount()`, Guard,
   `ApiKeyAccessResolver`, `OpenAccessResolver` und die Konstanten `ApiFactory::*_ROUTES`
   bleiben, wie sie sind.
3. **Empfohlen, bis 5.0 Pflicht:** die neuen Namen verwenden. Die alten bleiben als
   veraltete (`@deprecated`) Unterklassen bzw. Unterschnittstellen:

   | 3.x (veraltet) | 4.0 |
   | --- | --- |
   | `WorkflowEngine\Http\ApiServices` | `WorkflowEngine\Api\ApiServices` |
   | `WorkflowEngine\Http\DataSources` | `WorkflowEngine\Api\DataSources` |
   | `WorkflowEngine\Http\Publications` | `WorkflowEngine\Api\Publications` |
   | `WorkflowEngine\Http\Access` | `WorkflowEngine\Api\Access` |
   | `WorkflowEngine\Contracts\AccessResolverInterface` | `WorkflowEngine\Http\AccessResolverInterface` |

   Ein eigener Resolver darf schon jetzt `?WorkflowEngine\Api\Access` zurückgeben. Ein
   Guard mit dem Parametertyp `WorkflowEngine\Http\Access` funktioniert nur, solange auch
   der Resolver ein `Http\Access` liefert; am einfachsten wechseln Resolver und Guard
   zusammen auf `Api\Access`.

### Entfallen oder verschoben

Nur relevant, wer diese Klassen direkt benutzt hat:

- Die Controller (`InstanceController`, `DefinitionController`, `CatalogController`,
  `TemplateController`, `DataSourceController`, `PublicationController`) sind entfallen.
  Ihre Logik steckt in `WorkflowEngine\Api\Handler\*`; aufgerufen wird sie über
  `WorkflowApi::handle()`.
- `AccessMiddleware`, `RequireAdminMiddleware` und `RouteGuardMiddleware` sind entfallen.
  401, 403 und der Guard laufen in `WorkflowApi::handle()`. Das Request-Attribut
  `wf.access` (`Access::ATTRIBUTE`) wird nicht mehr gesetzt.
- `JsonIo` schreibt nur noch Antworten (`@internal`); die Lesehilfen stehen als Methoden
  am `ApiRequest` (`arg()`, `intArg()`, `query()`, `queryInt()`, `string()`,
  `required()`, `object()`).
- `ConflictException` und `RequestValidationException` liegen jetzt in
  `WorkflowEngine\Api` statt in `WorkflowEngine\Http`.
- `ErrorMapper::respond()` gibt es weiter; die Übersetzung der Engine-Ausnahmen steckt in
  `ApiError::fromThrowable()`.

### Hosts ohne Slim (z. B. Laravel)

Die Engine lässt sich ohne `slim/*` und ohne PSR-7 installieren. Die Endpunkte bietet der
Host über eigene Routen an: je Eintrag aus `WorkflowApi::routes()` eine Route, die die
Anfrage in ein `ApiRequest` übersetzt und das Ergebnis als JSON schreibt. Zugriff,
Admin-Bereiche, Guard, Prüfung der Eingaben und Fehlerformat erledigt `WorkflowApi`.

Skizze für Laravel (das Integrationspaket folgt mit #46):

```php
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use WorkflowEngine\Api\Access;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Rest\Actor;

$api = new WorkflowApi($services, guard: fn (string $route, Access $access): bool => /* Rollen */ true);

Route::prefix('wf')->middleware('auth')->group(function () use ($api): void {
    foreach ($api->routes() as $route) {
        Route::match([$route->method], $route->path, function (Request $request) use ($api, $route) {
            $user = $request->user();
            $out = $api->handle($route->key, new ApiRequest(
                access: $user === null ? null : new Access(new Actor((string) $user->id, $user->name), $user->is_admin),
                args: $request->route()->parameters(),
                query: $request->query(),
                body: $request->json()->all(),
                idempotencyKey: $request->header('Idempotency-Key'),
            ));
            $result = $out instanceof ApiError ? $out->toResult() : $out;

            return $result->payload === null
                ? response()->noContent($result->status, $result->headers)
                : response()->json($result->payload, $result->status, $result->headers, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        });
    }
});
```

Unbekannte Routen und falsche Methoden beantwortet das Routing des Hosts; für das
Fehlerformat der API gibt es `ApiError::notFound()` und `ApiError::methodNotAllowed()`.
