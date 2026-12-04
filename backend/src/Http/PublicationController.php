<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Publication\Publication;

/** Verwaltung der öffentlichen Adressen, nur für Admins. Der Start selbst ist Sache der Host-App. */
final readonly class PublicationController
{
    public function __construct(private Publications $p)
    {
    }

    public function list(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return JsonIo::json($response, [
            'publications' => array_map(fn (Publication $p): array => $p->toArray($this->p->urlPrefix), $this->p->repo->allPublications()),
        ]);
    }

    /**
     * @param array<string, string> $args
     */
    public function get(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        return JsonIo::json($response, $this->find(JsonIo::arg($args, 'name'))->toArray($this->p->urlPrefix));
    }

    public function create(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $body = JsonIo::body($request);
        $name = trim(JsonIo::string($body, 'name') ?? '');
        if ($this->p->repo->findPublication($name) !== null) {
            throw new ConflictException("Eine Veröffentlichung '{$name}' gibt es bereits.", 'exists');
        }

        return JsonIo::json($response, $this->p->admin->save($body)->toArray($this->p->urlPrefix), 201);
    }

    /**
     * Der Name bleibt fest: Verschickte Links zeigten sonst ins Leere.
     *
     * @param array<string, string> $args
     */
    public function update(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $name = $this->find(JsonIo::arg($args, 'name'))->name;
        $saved = $this->p->admin->save(['name' => $name] + JsonIo::body($request));

        return JsonIo::json($response, $saved->toArray($this->p->urlPrefix));
    }

    /**
     * @param array<string, string> $args
     */
    public function delete(ServerRequestInterface $request, ResponseInterface $response, array $args): ResponseInterface
    {
        $this->p->admin->delete(JsonIo::arg($args, 'name'));

        return JsonIo::empty($response);
    }

    private function find(string $name): Publication
    {
        return $this->p->repo->findPublication($name)
            ?? throw new NotFoundException("Veröffentlichung '{$name}' nicht gefunden.");
    }
}
