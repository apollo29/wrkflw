<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ConflictException;
use WorkflowEngine\Api\DataSources;
use WorkflowEngine\Api\RequestValidationException;
use WorkflowEngine\Contracts\RestEndpointRepositoryInterface;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Model\ModelUsage;
use WorkflowEngine\Rest\AdminTrigger;
use WorkflowEngine\Rest\AuditEntry;
use WorkflowEngine\Rest\AuthType;
use WorkflowEngine\Rest\PayloadSchema;
use WorkflowEngine\Rest\RestConnection;
use WorkflowEngine\Rest\RestEndpoint;
use WorkflowEngine\Rest\RestModelSpec;
use WorkflowEngine\Rest\RestSpecException;

/**
 * Reiter «Datenquellen» (9.16): Verbindungen, REST-Datenmodelle, Trigger, Protokoll.
 * Nur mit Admin-Recht; jede Änderung läuft über {@see \WorkflowEngine\Rest\DataSourceAdmin}
 * mit der handelnden Person. Zugangsdaten gehen hinein, aber nie hinaus (F-135).
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class DataSourceHandler
{
    public function __construct(private DataSources $d)
    {
    }

    // ------------------------------------------------------------ Verbindungen

    public function listConnections(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'connections' => array_map(static fn (RestConnection $c): array => $c->toPublicArray(), $this->d->connections->allConnections()),
        ]);
    }

    public function getConnection(ApiRequest $request): ApiResult
    {
        return ApiResult::ok($this->connection($request->arg('id'))->toPublicArray());
    }

    public function createConnection(ApiRequest $request): ApiResult
    {
        $body = $request->body;
        $id = trim(ApiRequest::stringOf($body, 'id') ?? '');
        if ($this->d->connections->findConnection($id) !== null) {
            throw new ConflictException("Eine Verbindung '{$id}' gibt es bereits.", 'exists');
        }
        $saved = $this->d->admin->saveConnection($request->access()->actor, self::connectionInput($id, $body), self::secret($body));

        return ApiResult::created($saved->toPublicArray());
    }

    public function updateConnection(ApiRequest $request): ApiResult
    {
        $id = $this->connection($request->arg('id'))->id;
        $body = $request->body;
        $saved = $this->d->admin->saveConnection($request->access()->actor, self::connectionInput($id, $body), self::secret($body));

        return ApiResult::ok($saved->toPublicArray());
    }

    public function replaceSecret(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');
        $this->d->admin->replaceSecret($request->access()->actor, $id, self::secret($request->body) ?? '');

        return ApiResult::ok($this->connection($id)->toPublicArray());
    }

    public function deleteConnection(ApiRequest $request): ApiResult
    {
        $id = $this->connection($request->arg('id'))->id;
        $this->d->admin->deleteConnection($request->access()->actor, $id);

        return ApiResult::noContent();
    }

    public function testConnection(ApiRequest $request): ApiResult
    {
        $result = $this->d->admin->testConnection($request->arg('id'));

        return ApiResult::ok([
            'ok' => $result->ok,
            'status' => $result->status,
            'durationMs' => $result->durationMs,
            'message' => $result->message,
        ]);
    }

    public function connectionUsage(ApiRequest $request): ApiResult
    {
        $id = $this->connection($request->arg('id'))->id;

        return ApiResult::ok(['id' => $id, 'models' => $this->d->admin->connectionUsage($id), 'endpoints' => $this->d->admin->connectionEndpoints($id)]);
    }

    // ------------------------------------------------------------ Datenmodelle

    public function listModels(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'models' => array_map(static fn (RestModelSpec $m): array => $m->toArray(), $this->d->models->allModels()),
        ]);
    }

    public function getModel(ApiRequest $request): ApiResult
    {
        return ApiResult::ok($this->model($request->arg('name'))->toArray());
    }

    public function createModel(ApiRequest $request): ApiResult
    {
        $spec = RestModelSpec::fromArray($request->body);
        if ($this->d->models->findModel($spec->name) !== null) {
            throw new ConflictException("Ein Datenmodell '{$spec->name}' gibt es bereits.", 'exists');
        }

        return ApiResult::created($this->d->admin->saveModel($request->access()->actor, $spec)->toArray());
    }

    public function updateModel(ApiRequest $request): ApiResult
    {
        $name = $this->model($request->arg('name'))->name;
        // Der Name ist nach dem Anlegen fest; er kommt aus dem Pfad.
        $spec = RestModelSpec::fromArray(['name' => $name] + $request->body);

        return ApiResult::ok($this->d->admin->saveModel($request->access()->actor, $spec)->toArray());
    }

    public function deleteModel(ApiRequest $request): ApiResult
    {
        $name = $this->model($request->arg('name'))->name;
        $this->d->admin->deleteModel($request->access()->actor, $name);

        return ApiResult::noContent();
    }

    public function modelUsage(ApiRequest $request): ApiResult
    {
        $name = $this->model($request->arg('name'))->name;
        $usage = $this->d->admin->modelUsage($name);

        return ApiResult::ok([
            'name' => $name,
            'definitions' => array_map(
                static fn (ModelUsage $u): array => ['definitionId' => $u->definitionId, 'version' => $u->version, 'step' => $u->step, 'fields' => $u->fields],
                $usage['definitions'],
            ),
            'triggers' => $usage['triggers'],
        ]);
    }

    /** Beispiel abrufen mit einer noch nicht gespeicherten Beschreibung: `{model, id}`. */
    public function sample(ApiRequest $request): ApiResult
    {
        $body = $request->body;
        $spec = RestModelSpec::fromArray(ApiRequest::assoc($body['model'] ?? null));
        $result = $this->d->admin->sample($spec, $request->required('id'));

        return ApiResult::ok(['status' => $result->status, 'tree' => $result->tree, 'paths' => $result->paths]);
    }

    // ------------------------------------------------------------ Endpunkte

    public function listEndpoints(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'endpoints' => array_map(static fn (RestEndpoint $e): array => $e->toArray(), $this->endpoints()->allEndpoints()),
        ]);
    }

    public function getEndpoint(ApiRequest $request): ApiResult
    {
        return ApiResult::ok($this->endpoint($request->arg('name'))->toArray());
    }

    public function createEndpoint(ApiRequest $request): ApiResult
    {
        $endpoint = self::endpointInput($request->body);
        if ($this->endpoints()->findEndpoint($endpoint->name) !== null) {
            throw new ConflictException("Einen Endpunkt '{$endpoint->name}' gibt es bereits.", 'exists');
        }

        return ApiResult::created($this->d->admin->saveEndpoint($request->access()->actor, $endpoint)->toArray());
    }

    public function updateEndpoint(ApiRequest $request): ApiResult
    {
        $name = $this->endpoint($request->arg('name'))->name;
        // Der Name ist nach dem Anlegen fest; er kommt aus dem Pfad.
        $endpoint = self::endpointInput(['name' => $name] + $request->body);

        return ApiResult::ok($this->d->admin->saveEndpoint($request->access()->actor, $endpoint)->toArray());
    }

    public function deleteEndpoint(ApiRequest $request): ApiResult
    {
        $name = $this->endpoint($request->arg('name'))->name;
        $this->d->admin->deleteEndpoint($request->access()->actor, $name);

        return ApiResult::noContent();
    }

    // ------------------------------------------------------------ Trigger

    public function listTriggers(ApiRequest $request): ApiResult
    {
        return ApiResult::ok([
            'triggers' => array_map(static fn (AdminTrigger $t): array => $t->toArray(), $this->d->triggers->allTriggers()),
        ]);
    }

    public function getTrigger(ApiRequest $request): ApiResult
    {
        return ApiResult::ok($this->trigger($request->arg('id'))->toArray());
    }

    public function createTrigger(ApiRequest $request): ApiResult
    {
        $trigger = AdminTrigger::fromArray($request->body);
        if ($this->d->triggers->findTrigger($trigger->id) !== null) {
            throw new ConflictException("Einen Trigger '{$trigger->id}' gibt es bereits.", 'exists');
        }

        return ApiResult::created($this->d->admin->saveTrigger($request->access()->actor, $trigger)->toArray());
    }

    public function updateTrigger(ApiRequest $request): ApiResult
    {
        $id = $this->trigger($request->arg('id'))->id;
        $trigger = AdminTrigger::fromArray(['id' => $id] + $request->body);

        return ApiResult::ok($this->d->admin->saveTrigger($request->access()->actor, $trigger)->toArray());
    }

    public function deleteTrigger(ApiRequest $request): ApiResult
    {
        $id = $this->trigger($request->arg('id'))->id;
        $this->d->admin->deleteTrigger($request->access()->actor, $id);

        return ApiResult::noContent();
    }

    /**
     * «Jetzt prüfen»: Anzahl Treffer, startet nichts.
     */
    public function checkTrigger(ApiRequest $request): ApiResult
    {
        $trigger = $this->trigger($request->arg('id'));

        return ApiResult::ok(['id' => $trigger->id, 'matches' => $this->d->admin->checkTrigger($trigger)]);
    }

    // ------------------------------------------------------------ Protokoll

    public function audit(ApiRequest $request): ApiResult
    {
        $entries = $this->d->audit->entries(
            $request->query('type'),
            $request->query('id'),
            $request->queryInt('limit', 100, 1, 500),
        );

        return ApiResult::ok([
            'entries' => array_map(static fn (AuditEntry $e): array => [
                'at' => ApiResult::time($e->at),
                'actor' => ['id' => $e->actor->id, 'name' => $e->actor->name],
                'action' => $e->action,
                'objectType' => $e->objectType,
                'objectId' => $e->objectId,
                'detail' => (object) $e->detail,
            ], $entries),
        ]);
    }

    // ------------------------------------------------------------ Hilfen

    private function connection(string $id): RestConnection
    {
        return $this->d->connections->findConnection($id) ?? throw new NotFoundException("Verbindung '{$id}' nicht gefunden.");
    }

    private function model(string $name): RestModelSpec
    {
        return $this->d->models->findModel($name) ?? throw new NotFoundException("Datenmodell '{$name}' nicht gefunden.");
    }

    private function endpoints(): RestEndpointRepositoryInterface
    {
        return $this->d->endpoints ?? throw new NotFoundException('Endpunkte sind in dieser Anwendung nicht eingerichtet.');
    }

    private function endpoint(string $name): RestEndpoint
    {
        return $this->endpoints()->findEndpoint($name) ?? throw new NotFoundException("Endpunkt '{$name}' nicht gefunden.");
    }

    /**
     * Fehler im Schema gehören zum Feld «requestSchema», damit die Oberfläche sie dort zeigt.
     *
     * @param array<string, mixed> $body
     */
    private static function endpointInput(array $body): RestEndpoint
    {
        $schema = $body['requestSchema'] ?? null;
        if (is_string($schema) && trim($schema) !== '') {
            try {
                PayloadSchema::fromJson($schema);
            } catch (RestSpecException $e) {
                throw RequestValidationException::field('requestSchema', $e->getMessage());
            }
        }

        return RestEndpoint::fromArray($body);
    }

    private function trigger(string $id): AdminTrigger
    {
        return $this->d->triggers->findTrigger($id) ?? throw new NotFoundException("Trigger '{$id}' nicht gefunden.");
    }

    /**
     * @param array<string, mixed> $body
     */
    private static function connectionInput(string $id, array $body): RestConnection
    {
        $auth = ApiRequest::stringOf($body, 'authType') ?? AuthType::None->value;

        return new RestConnection(
            $id,
            ApiRequest::stringOf($body, 'name') ?? '',
            ApiRequest::stringOf($body, 'baseUrl') ?? '',
            AuthType::tryFrom($auth) ?? throw RequestValidationException::field('authType', "Unbekannte Anmeldung '{$auth}'."),
            ApiRequest::stringOf($body, 'authHeader'),
        );
    }

    /**
     * @param array<string, mixed> $body
     */
    private static function secret(array $body): ?string
    {
        $secret = $body['secret'] ?? null;

        return is_string($secret) && $secret !== '' ? $secret : null;
    }
}
