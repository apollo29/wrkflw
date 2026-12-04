<?php

declare(strict_types=1);

namespace WorkflowEngine\Http;

use Psr\Http\Message\ResponseInterface;
use Psr\Http\Message\ServerRequestInterface;
use WorkflowEngine\Contracts\UploadHandler;

/**
 * Was der Editor zur Auswahl anbietet: Aktionen, Datenmodelle, Datei-Prüfungen, Endpunkte. Dazu, welche
 * optionalen Teile die Host-App eingeschaltet hat.
 */
final readonly class CatalogController
{
    public function __construct(private ApiServices $s)
    {
    }

    public function actions(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return JsonIo::json($response, ['actions' => $this->s->actions->catalog()]);
    }

    /** `?writable=1`: nur, was ein Ablauf ändern oder anlegen darf (F-121). */
    public function dataModels(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $writable = in_array(JsonIo::query($request, 'writable'), ['1', 'true'], true);

        return JsonIo::json($response, ['models' => $writable ? $this->s->catalog->writable() : $this->s->catalog->readable()]);
    }

    public function uploadHandlers(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return JsonIo::json($response, [
            'handlers' => array_map(
                static fn (UploadHandler $h): array => ['key' => $h->key, 'label' => $h->label, 'description' => $h->description],
                $this->s->uploadHandlers?->handlers() ?? [],
            ),
        ]);
    }

    /**
     * Ohne Datenquellen-Teil fehlen die Routen unter `/data-sources` (ApiServices). Die
     * Oberfläche fragt hier nach, statt sie aufzurufen und einen 404 zu zeigen.
     */
    public function capabilities(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        return JsonIo::json($response, [
            'dataSources' => $this->s->dataSources !== null,
            'apiEndpoints' => $this->s->dataSources?->endpoints !== null,
            'publications' => $this->s->publications !== null,
        ]);
    }

    /**
     * Endpunkte für den Schritt «API-Aufruf» (ADR 14), lesbar für alle, die Abläufe
     * bearbeiten. Ohne Zugangsdaten und ohne Adresse der Verbindung, nur deren Name.
     */
    public function apiEndpoints(ServerRequestInterface $request, ResponseInterface $response): ResponseInterface
    {
        $d = $this->s->dataSources;
        $endpoints = [];
        foreach ($d?->endpoints?->allEndpoints() ?? [] as $endpoint) {
            $endpoints[] = $endpoint->toArray() + ['connectionName' => $d?->connections->findConnection($endpoint->connectionId)->name ?? $endpoint->connectionId];
        }

        return JsonIo::json($response, ['endpoints' => $endpoints]);
    }
}
