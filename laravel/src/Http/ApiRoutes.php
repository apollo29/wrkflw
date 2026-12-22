<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Contracts\Routing\Registrar;
use WorkflowEngine\Api\Routes;

/**
 * Trägt die REST-API ein. Das Paket macht es selbst (`api` in `config/wrkflw.php`); für eine eigene
 * Gruppe, etwa mit Mandant in der Adresse, `api.enabled` abschalten:
 *
 *     Route::middleware(['web', 'auth', 'tenant'])->prefix('t/{tenant}/wrkflw')
 *         ->group(fn (Registrar $router) => ApiRoutes::register($router));
 */
final class ApiRoutes
{
    /** Eigene Namen: Muster und Bindungen der App für `{id}` oder `{name}` träfen sonst auch diese Routen. */
    public const string PARAMETER_PREFIX = 'wrkflw_';

    public static function register(Registrar $router): void
    {
        $router->group(['middleware' => ApiFormat::class], static function () use ($router): void {
            // Alle, auch ausgeschaltete Teile (404): So hängt `route:cache` nicht an den Einstellungen.
            foreach (Routes::all() as $route) {
                $router->match([$route->method], str_replace('{', '{' . self::PARAMETER_PREFIX, $route->path), [
                    'uses' => ApiController::class,
                    'wrkflw' => $route->key,
                ]);
            }
        });
    }
}
