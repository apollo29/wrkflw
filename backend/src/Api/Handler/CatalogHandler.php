<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Contracts\Role;
use WorkflowEngine\Contracts\UploadHandler;

/**
 * Was der Editor zur Auswahl anbietet: Aktionen, Datenmodelle, Datei-Prüfungen, Endpunkte. Dazu, welche
 * optionalen Teile die Host-App eingeschaltet hat.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class CatalogHandler
{
    public function __construct(private ApiServices $s)
    {
    }

    public function actions(ApiRequest $request): ApiResult
    {
        return ApiResult::ok(['actions' => $this->s->actions->catalog()]);
    }

    /** `?writable=1`: nur, was ein Ablauf ändern oder anlegen darf (F-121). */
    public function dataModels(ApiRequest $request): ApiResult
    {
        $writable = in_array($request->query('writable'), ['1', 'true'], true);

        return ApiResult::ok(['models' => $writable ? $this->s->catalog->writable() : $this->s->catalog->readable()]);
    }

    public function uploadHandlers(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'handlers' => array_map(
                static fn (UploadHandler $h): array => ['key' => $h->key, 'label' => $h->label, 'description' => $h->description],
                $this->s->uploadHandlers?->handlers() ?? [],
            ),
        ]);
    }

    /** Rollen für Freigaben; ob es überhaupt eine Liste gibt, steht unter `/capabilities`. */
    public function roles(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'roles' => array_map(
                static fn (Role $r): array => ['key' => $r->key, 'label' => $r->label],
                $this->s->roles?->roles() ?? [],
            ),
        ]);
    }

    /**
     * Ohne Datenquellen-Teil fehlen die Routen unter `/data-sources` (ApiServices). Die
     * Oberfläche fragt hier nach, statt sie aufzurufen und einen 404 zu zeigen.
     */
    public function capabilities(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'dataSources' => $this->s->dataSources !== null,
            'apiEndpoints' => $this->s->dataSources?->endpoints !== null,
            'publications' => $this->s->publications !== null,
            'approvals' => $this->s->engine->approvals() !== null,
            'tasks' => $this->s->engine->tasks() !== null,
            'roles' => $this->s->roles !== null,
            'draftsOnly' => $this->s->draftsOnly,
        ]);
    }

    /**
     * Endpunkte für den Schritt «API-Aufruf» (ADR 14), lesbar für alle, die Abläufe
     * bearbeiten. Ohne Zugangsdaten und ohne Adresse der Verbindung, nur deren Name.
     */
    public function apiEndpoints(ApiRequest $request): ApiResult
    {
        $d = $this->s->dataSources;
        $endpoints = [];
        foreach ($d?->endpoints?->allEndpoints() ?? [] as $endpoint) {
            $endpoints[] = $endpoint->toArray() + ['connectionName' => $d?->connections->findConnection($endpoint->connectionId)->name ?? $endpoint->connectionId];
        }

        return ApiResult::ok(['endpoints' => $endpoints]);
    }
}
