<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ConflictException;
use WorkflowEngine\Api\Publications;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Publication\Publication;

/**
 * Verwaltung der öffentlichen Adressen, nur für Admins. Der Start selbst ist Sache der Host-App.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class PublicationHandler
{
    public function __construct(private Publications $p)
    {
    }

    public function list(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'publications' => array_map(fn (Publication $p): array => $p->toArray($this->p->urlPrefix), $this->p->repo->allPublications()),
        ]);
    }

    public function get(ApiRequest $request): ApiResult
    {
        return ApiResult::ok($this->find($request->arg('name'))->toArray($this->p->urlPrefix));
    }

    public function create(ApiRequest $request): ApiResult
    {
        $body = $request->body;
        $name = trim(ApiRequest::stringOf($body, 'name') ?? '');
        if ($this->p->repo->findPublication($name) !== null) {
            throw new ConflictException("Eine Veröffentlichung '{$name}' gibt es bereits.", 'exists');
        }

        return ApiResult::created($this->p->admin->save($body)->toArray($this->p->urlPrefix));
    }

    /**
     * Der Name bleibt fest: Verschickte Links zeigten sonst ins Leere.
     */
    public function update(ApiRequest $request): ApiResult
    {
        $name = $this->find($request->arg('name'))->name;
        $saved = $this->p->admin->save(['name' => $name] + $request->body);

        return ApiResult::ok($saved->toArray($this->p->urlPrefix));
    }

    public function delete(ApiRequest $request): ApiResult
    {
        $this->p->admin->delete($request->arg('name'));

        return ApiResult::noContent();
    }

    private function find(string $name): Publication
    {
        return $this->p->repo->findPublication($name)
            ?? throw new NotFoundException("Veröffentlichung '{$name}' nicht gefunden.");
    }
}
