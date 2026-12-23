<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/**
 * Bekannte Felder im Body je Route mit ihrem Typ. Ein falscher Typ ergibt 422 mit dem Namen des
 * Feldes; unbekannte Felder bleiben ohne Wirkung.
 *
 * @internal
 */
final class BodyFields
{
    private function __construct()
    {
    }

    /** null = Route ohne Body-Prüfung (`GET`). */
    public static function of(string $route): ?BodyShape
    {
        return str_starts_with($route, 'GET ') ? null : BodyShape::object(self::fields($route));
    }

    /**
     * @return array<string, BodyShape>
     */
    private static function fields(string $route): array
    {
        $text = BodyShape::text();
        $condition = ['create' => BodyShape::flag(), 'revision' => $text];

        return match ($route) {
            'POST /workflows/{def}/instances' => ['context' => BodyShape::object(), 'subjectType' => $text, 'subjectId' => $text],
            'POST /instances/{id}/events' => ['event' => $text, 'payload' => BodyShape::object()],
            'POST /workflows/{def}/discard-draft' => ['revision' => $text],
            'POST /workflows/validate' => ['definition' => BodyShape::object(), 'name' => $text],
            'POST /workflows/{def}' => ['definition' => BodyShape::object(), 'name' => $text, 'status' => $text] + $condition,
            'POST /templates/{id}' => ['name' => $text, 'type' => $text, 'subject' => $text, 'body' => $text] + $condition,
            'POST /approvals/{id}/approve', 'POST /approvals/{id}/reject', 'POST /tasks/{id}/complete' => ['comment' => $text],
            'POST /data-sources/connections', 'PUT /data-sources/connections/{id}' => [
                'id' => $text, 'name' => $text, 'baseUrl' => $text, 'authType' => $text, 'authHeader' => $text, 'secret' => $text,
            ],
            'PUT /data-sources/connections/{id}/secret' => ['secret' => $text],
            'POST /data-sources/models', 'PUT /data-sources/models/{name}' => self::model(),
            'POST /data-sources/models/sample' => ['model' => BodyShape::object(self::model()), 'id' => $text],
            'POST /data-sources/endpoints', 'PUT /data-sources/endpoints/{name}' => [
                'name' => $text, 'label' => $text, 'connection' => $text, 'method' => $text, 'path' => $text,
                'requestSchema' => BodyShape::textOrObject(),
                'responseFields' => BodyShape::list(BodyShape::object(['name' => $text, 'path' => $text])),
            ],
            'POST /data-sources/triggers', 'PUT /data-sources/triggers/{id}' => [
                'id' => $text, 'name' => $text, 'model' => $text, 'definitionId' => $text,
                'conditions' => BodyShape::list(BodyShape::object(['field' => $text, 'operator' => $text, 'value' => BodyShape::value()])),
                'inputs' => BodyShape::map($text),
                'intervalMinutes' => BodyShape::integer(), 'lockDays' => BodyShape::integer(), 'active' => BodyShape::flag(),
            ],
            'POST /publications', 'PUT /publications/{name}' => [
                'name' => $text, 'definitionId' => $text, 'title' => $text, 'description' => $text,
                'active' => BodyShape::flag(), 'validUntil' => $text,
                'fixedInputs' => BodyShape::map(BodyShape::textOrNumber()),
                'urlInputs' => BodyShape::list($text),
            ],
            // Ohne Angaben; ein unlesbarer Body ist trotzdem ein Fehler.
            'POST /instances/{id}/back',
            'POST /instances/{id}/cancel',
            'POST /instances/{id}/resume',
            'POST /data-sources/connections/{id}/test',
            'POST /data-sources/triggers/{id}/check-now' => [],
            default => str_starts_with($route, 'DELETE ') ? [] : throw new \LogicException("Felder von '{$route}' fehlen in BodyFields."),
        };
    }

    /**
     * @return array<string, BodyShape>
     */
    private static function model(): array
    {
        $text = BodyShape::text();

        return [
            'name' => $text, 'label' => $text, 'connection' => $text, 'idField' => $text, 'listPath' => $text,
            'subset' => BodyShape::map(BodyShape::value()),
            'operations' => BodyShape::map(BodyShape::object(['method' => $text, 'path' => $text])),
            'fields' => BodyShape::list(BodyShape::object(['name' => $text, 'label' => $text, 'type' => $text, 'path' => $text, 'writable' => BodyShape::flag()])),
        ];
    }
}
