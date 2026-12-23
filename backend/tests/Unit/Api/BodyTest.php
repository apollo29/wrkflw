<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\BodyError;
use WorkflowEngine\Api\BodyFields;
use WorkflowEngine\Api\Routes;
use WorkflowEngine\Api\WorkflowApi;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\CoreApiHarness;

/** Unlesbare Bodys und falsche Typen ergeben 422, statt still zu fehlen (#88). */
final class BodyTest extends TestCase
{
    private CoreApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
    }

    /**
     * @return iterable<string, array{string, string, array<string, mixed>|BodyError}>
     */
    public static function bodies(): iterable
    {
        yield 'leer' => ['', '', []];
        yield 'nur Leerraum' => [" \n", 'text/plain', []];
        yield 'Objekt' => ['{"a":1}', 'application/json', ['a' => 1]];
        yield 'leeres Objekt' => [' {} ', 'application/json; charset=utf-8', []];
        yield 'eigener JSON-Typ' => ['{"a":1}', 'application/vnd.host+json', ['a' => 1]];
        yield 'leere Liste, wie PHP ein leeres Array schreibt' => ['[]', 'application/json', []];
        yield 'Liste' => ['[1]', 'application/json', BodyError::Unreadable];
        yield 'Text' => ['"a"', 'application/json', BodyError::Unreadable];
        yield 'null' => ['null', 'application/json', BodyError::Unreadable];
        yield 'abgeschnitten' => ['{"a":', 'application/json', BodyError::Unreadable];
        yield 'ungültiges UTF-8' => ["{\"a\":\"\xff\"}", 'application/json', BodyError::Unreadable];
        yield 'ohne Typ' => ['{"a":1}', '', BodyError::NotJson];
        yield 'Text statt JSON' => ['{"a":1}', 'text/plain', BodyError::NotJson];
        yield 'Formular' => ['a=1', 'application/x-www-form-urlencoded', BodyError::NotJson];
        yield 'JSON nur im Parameter' => ['{"a":1}', 'text/plain; x=application/json', BodyError::NotJson];
    }

    /**
     * @param array<string, mixed>|BodyError $expected
     */
    #[DataProvider('bodies')]
    public function testReadsTheRawBody(string $raw, string $type, array|BodyError $expected): void
    {
        self::assertSame($expected, ApiRequest::decodeBody($raw, $type));
    }

    public function testMultipartFormsHaveNoRawBody(): void
    {
        self::assertSame(BodyError::NotJson, ApiRequest::decodeBody('', 'multipart/form-data; boundary=x', form: true));
    }

    /** Auch Adapter, die selbst lesen, können nichts still verlieren. */
    public function testAnythingButAnObjectIsAnError(): void
    {
        self::assertNull((new ApiRequest(null))->bodyError);
        self::assertNull((new ApiRequest(null, body: []))->bodyError);
        self::assertNull((new ApiRequest(null, body: ['a' => 1]))->bodyError);
        foreach (['text', 5, false, [1, 2]] as $body) {
            self::assertSame(BodyError::Unreadable, (new ApiRequest(null, body: $body))->bodyError);
        }
    }

    public function testEveryWritingRouteRefusesAnUnreadableBody(): void
    {
        foreach (Routes::routeList() as $route) {
            $out = $this->send($route, BodyError::Unreadable);
            if (BodyFields::of($route) === null) {
                self::assertNotSame('Der Body ist kein gültiges JSON-Objekt.', $out instanceof ApiError ? $out->message : null, $route);
                continue;
            }
            if (str_starts_with($route, 'POST /approvals/') || str_starts_with($route, 'POST /tasks/')) {
                continue; // hier zuerst das Recht, siehe unten
            }
            self::assertInstanceOf(ApiError::class, $out, $route);
            self::assertSame([422, 'validation_error', 'Der Body ist kein gültiges JSON-Objekt.', null], [$out->status, $out->code, $out->message, $out->details], $route);
        }
        self::assertSame([], $this->api->h->repo->listDefinitions());
    }

    /**
     * @return iterable<string, array{string, array<string, mixed>, string}>
     */
    public static function wrongTypes(): iterable
    {
        $start = 'POST /workflows/{def}/instances';
        yield 'subjectId' => [$start, ['subjectId' => 7], 'subjectId'];
        yield 'subjectType' => [$start, ['subjectType' => ['x']], 'subjectType'];
        yield 'context' => [$start, ['context' => 'geheim'], 'context'];
        yield 'context als Liste' => [$start, ['context' => ['geheim']], 'context'];
        $event = 'POST /instances/{id}/events';
        yield 'event' => [$event, ['event' => 5], 'event'];
        yield 'payload' => [$event, ['event' => 'weiter', 'payload' => 'geheim'], 'payload'];
        yield 'definition' => ['POST /workflows/{def}', ['definition' => '{}'], 'definition'];
        yield 'validate' => ['POST /workflows/validate', ['definition' => [1]], 'definition'];
        yield 'status' => ['POST /workflows/{def}', ['status' => true], 'status'];
        yield 'template name' => ['POST /templates/{id}', ['name' => 5], 'name'];
        yield 'template body' => ['POST /templates/{id}', ['body' => ['geheim']], 'body'];
        yield 'create' => ['POST /templates/{id}', ['create' => 'ja'], 'create'];
        yield 'secret beim Anlegen' => ['POST /data-sources/connections', ['id' => 'x', 'secret' => 12345], 'secret'];
        yield 'secret beim Ersetzen' => ['PUT /data-sources/connections/{id}/secret', ['secret' => ['geheim']], 'secret'];
        yield 'operations' => ['POST /data-sources/models', ['operations' => ['geheim' => ['path' => 1]]], 'operations.*.path'];
        yield 'fields' => ['PUT /data-sources/models/{name}', ['fields' => [['name' => 'a'], ['name' => 'b', 'writable' => 'ja']]], 'fields.1.writable'];
        yield 'sample' => ['POST /data-sources/models/sample', ['id' => '1', 'model' => ['subset' => 'geheim']], 'model.subset'];
        yield 'requestSchema' => ['POST /data-sources/endpoints', ['requestSchema' => 5], 'requestSchema'];
        yield 'responseFields' => ['PUT /data-sources/endpoints/{name}', ['responseFields' => ['geheim' => 1]], 'responseFields'];
        yield 'conditions' => ['POST /data-sources/triggers', ['conditions' => [['field' => 'a', 'value' => ['geheim']]]], 'conditions.0.value'];
        yield 'intervalMinutes' => ['PUT /data-sources/triggers/{id}', ['intervalMinutes' => '15'], 'intervalMinutes'];
        yield 'trigger active' => ['POST /data-sources/triggers', ['active' => 1], 'active'];
        yield 'publication active' => ['POST /publications', ['active' => 'true'], 'active'];
        yield 'fixedInputs' => ['PUT /publications/{name}', ['fixedInputs' => ['geheim' => true]], 'fixedInputs.*'];
    }

    /**
     * Jedes Feld aus `docs/openapi.yaml`, damit keines ungeprüft bleibt. `*` steht für einen freien Namen,
     * `0` für einen Listeneintrag.
     *
     * @return iterable<string, array{string, list<string>}>
     */
    public static function fields(): iterable
    {
        $condition = ['create', 'revision'];
        $connection = ['id', 'name', 'baseUrl', 'authType', 'authHeader', 'secret'];
        $model = [
            'name', 'label', 'connection', 'idField', 'listPath', 'subset', 'subset.*',
            'operations', 'operations.*', 'operations.*.method', 'operations.*.path',
            'fields', 'fields.0', 'fields.0.name', 'fields.0.label', 'fields.0.type', 'fields.0.path', 'fields.0.writable',
        ];
        $endpoint = [
            'name', 'label', 'connection', 'method', 'path', 'requestSchema',
            'responseFields', 'responseFields.0', 'responseFields.0.name', 'responseFields.0.path',
        ];
        $trigger = [
            'id', 'name', 'model', 'definitionId', 'intervalMinutes', 'lockDays', 'active', 'inputs', 'inputs.*',
            'conditions', 'conditions.0', 'conditions.0.field', 'conditions.0.operator', 'conditions.0.value',
        ];
        $publication = [
            'name', 'definitionId', 'title', 'description', 'active', 'validUntil',
            'fixedInputs', 'fixedInputs.*', 'urlInputs', 'urlInputs.0',
        ];
        foreach ([
            'POST /workflows/{def}/instances' => ['context', 'subjectType', 'subjectId'],
            'POST /instances/{id}/events' => ['event', 'payload'],
            'POST /workflows/validate' => ['definition', 'name'],
            'POST /workflows/{def}/discard-draft' => ['revision'],
            'POST /workflows/{def}' => ['definition', 'name', 'status', ...$condition],
            'POST /templates/{id}' => ['name', 'type', 'subject', 'body', ...$condition],
            'POST /approvals/{id}/approve' => ['comment'],
            'POST /approvals/{id}/reject' => ['comment'],
            'POST /tasks/{id}/complete' => ['comment'],
            'POST /data-sources/connections' => $connection,
            'PUT /data-sources/connections/{id}' => $connection,
            'PUT /data-sources/connections/{id}/secret' => ['secret'],
            'POST /data-sources/models' => $model,
            'PUT /data-sources/models/{name}' => $model,
            'POST /data-sources/models/sample' => ['id', 'model', ...array_map(static fn (string $f): string => "model.{$f}", $model)],
            'POST /data-sources/endpoints' => $endpoint,
            'PUT /data-sources/endpoints/{name}' => $endpoint,
            'POST /data-sources/triggers' => $trigger,
            'PUT /data-sources/triggers/{id}' => $trigger,
            'POST /publications' => $publication,
            'PUT /publications/{name}' => $publication,
        ] as $route => $fields) {
            yield $route => [$route, $fields];
        }
    }

    /**
     * @param list<string> $fields
     */
    #[DataProvider('fields')]
    public function testEveryFieldIsChecked(string $route, array $fields): void
    {
        foreach ($fields as $field) {
            $body = new \stdClass(); // passt zu keinem Typ
            foreach (array_reverse(explode('.', $field)) as $part) {
                $body = $part === '0' ? [$body] : [$part => $body];
            }
            self::assertSame([$field], array_keys(BodyFields::of($route)?->errors($body) ?? []), $field);
        }
    }

    /**
     * @param array<string, mixed> $body
     */
    #[DataProvider('wrongTypes')]
    public function testAWrongTypeNamesTheFieldAndNotTheValue(string $route, array $body, string $field): void
    {
        $out = $this->send($route, $body);

        self::assertInstanceOf(ApiError::class, $out);
        self::assertSame([422, 'validation_error'], [$out->status, $out->code]);
        self::assertIsArray($out->details['fields'] ?? null);
        self::assertSame([$field], array_keys($out->details['fields']));
        self::assertStringNotContainsString('geheim', json_encode($out->toResult()->payload, JSON_THROW_ON_ERROR));
        self::assertStringNotContainsString('12345', json_encode($out->toResult()->payload, JSON_THROW_ON_ERROR));
    }

    public function testEveryWrongFieldIsNamedAtOnce(): void
    {
        $out = $this->send('POST /templates/{id}', ['name' => 1, 'subject' => false]);

        self::assertInstanceOf(ApiError::class, $out);
        self::assertSame(['fields' => ['name' => ["'name' muss ein Text sein."], 'subject' => ["'subject' muss ein Text sein."]]], $out->details);
    }

    public function testNullAndUnknownFieldsAreFine(): void
    {
        self::assertInstanceOf(ApiResult::class, $this->send('POST /templates/{id}', ['name' => null, 'revision' => null, 'eigenes' => [1]]));
    }

    public function testTheRightIsCheckedBeforeTheBody(): void
    {
        foreach (['POST /workflows/{def}', 'POST /data-sources/models', 'DELETE /templates/{id}'] as $route) {
            foreach ([BodyError::Unreadable, ['name' => 5]] as $body) {
                self::assertSame(401, $this->code($route, $body, ''), $route);
                self::assertSame(403, $this->code($route, $body, 'user'), $route);
            }
        }
    }

    /** Freigaben prüft sonst erst die Engine: 404 ohne Rolle, 403 beim Vier-Augen-Prinzip. */
    public function testApprovalsCheckTheRightBeforeTheBody(): void
    {
        $this->api->h->define(ApprovalDefinitions::spesen());
        $leo = CoreApiHarness::access('leo')?->actor;
        $instance = $this->api->h->engine->start('spesen', startedBy: $leo);
        $this->api->h->engine->handleEvent($instance->id, 'einreichen', ['betrag' => 120, 'ahv' => '756.1'], null, $leo);

        foreach (['approve', 'reject'] as $decision) {
            foreach ([BodyError::Unreadable, ['comment' => 5]] as $body) {
                $route = "POST /approvals/{id}/{$decision}";
                $codes = array_map(fn (string $user): int => $this->code($route, $body, $user, '1'), ['', 'fremd', 'leo', 'admin', 'lea']);
                self::assertSame([401, 404, 403, 403, 422], $codes);
                self::assertSame(404, $this->code($route, $body, 'lea', '99'));
            }
        }
        self::assertTrue($this->api->h->engine->approvals()?->repository->findApproval(1)?->isOpen());
    }

    private function send(string $route, mixed $body, string $user = 'admin', string $id = 'x'): ApiResult|ApiError
    {
        $args = ['id' => $id, 'def' => 'x', 'name' => 'x', 'version' => '1'];

        return (new WorkflowApi($this->api->services))->handle($route, new ApiRequest(CoreApiHarness::access($user), $args, [], $body));
    }

    private function code(string $route, mixed $body, string $user, string $id = 'x'): int
    {
        $out = $this->send($route, $body, $user, $id);

        return $out->status;
    }
}
