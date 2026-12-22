<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Contracts\Routing\Registrar;

/**
 * Formulare ohne JavaScript und der Datei-Upload des Runners. Das Paket trägt sie selbst ein (`forms`
 * in `config/wrkflw.php`); für eine eigene Gruppe `forms.enabled` abschalten, wie bei {@see ApiRoutes}.
 */
final class FormRoutes
{
    public static function register(Registrar $router): void
    {
        $id = '{' . ApiRoutes::PARAMETER_PREFIX . 'id}';
        $router->get($id, [FormController::class, 'show']);
        $router->post($id, [FormController::class, 'submit']);
        $router->group(['middleware' => ApiFormat::class], static function () use ($id, $router): void {
            $router->post($id . '/datei', [FormController::class, 'upload']);
        });
    }
}
