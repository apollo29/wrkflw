<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Http;

use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;

/**
 * Ohne Konstruktor: Laravel behält Controller an der Route, unter Octane auch über Anfragen hinweg.
 *
 * @internal
 */
final class FormController
{
    public function show(Request $request, FormPages $pages): Response|RedirectResponse
    {
        return $pages->show($request);
    }

    public function submit(Request $request, FormPages $pages): Response|RedirectResponse
    {
        return $pages->submit($request);
    }

    public function upload(Request $request, FormPages $pages): Response|JsonResponse
    {
        return $pages->upload($request);
    }
}
