<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\ConflictException;
use WorkflowEngine\Api\RequestValidationException;
use WorkflowEngine\Api\SaveCondition;
use WorkflowEngine\Contracts\DefinitionDeleteInterface;
use WorkflowEngine\Contracts\DraftDiscardInterface;
use WorkflowEngine\Definition\DefinitionDeleteBlock;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionRevision;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Definition\DefinitionSummary;
use WorkflowEngine\Definition\DraftDiscardBlock;
use WorkflowEngine\Definition\SavedVersion;
use WorkflowEngine\Definition\VersionDeleteBlock;
use WorkflowEngine\Definition\VersionSummary;
use WorkflowEngine\Definition\WorkflowDefinition;
use WorkflowEngine\Definition\WorkflowRemover;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Exception\NotFoundException;

/**
 * Definitionen für Übersicht und Editor (E-60 bis E-66, F-10 bis F-13).
 *
 * «Aktiv» speichert nur eine fehlerfreie Definition. Entwurf und Inaktiv dürfen Fehler
 * enthalten, solange die Grundform stimmt; die Antwort nennt sie (`validation`). Mit
 * {@see ApiServices::$draftsOnly} nimmt das Speichern nur Entwürfe an.
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class DefinitionHandler
{
    private const int ID_MAX = 64;
    private const int NAME_MAX = 255;

    public function __construct(private ApiServices $s)
    {
    }

    public function list(ApiRequest $request): ApiResult
    {
        $canDelete = $this->canDelete();

        return ApiResult::ok([
            'definitions' => array_map(fn (DefinitionSummary $d): array => [
                'id' => $d->id,
                'name' => $d->name,
                'version' => $d->version,
                'status' => $d->status->value,
                'updatedAt' => ApiResult::time($d->updatedAt),
                'runningInstances' => $d->runningInstances,
                'totalInstances' => $d->totalInstances,
                'olderVersions' => $d->olderVersions,
                'structure' => $d->structure,
                'olderRunning' => $d->olderRunning,
                // Eine eigene Ablage der Host-App füllt beide erst, wenn sie die Regel von 4.1 kennt.
                'activeVersion' => $d->activeVersion ?? ($d->status->isStartable() ? $d->version : null),
                'deletable' => $canDelete && self::isDeletable($d->activeVersion ?? ($d->status->isStartable() ? $d->version : null), $d->runningInstances),
                'activeInputs' => $d->activeInputs ?? ($d->status->isStartable() ? $d->structure['inputs'] ?? null : null),
            ], $this->s->definitions->listDefinitions()),
        ]);
    }

    public function get(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        for ($again = true; ; $again = false) {
            $versions = $this->s->definitions->versions($id);
            if ($versions === []) {
                throw NotFoundException::definition($id);
            }
            try {
                return $this->version($id, $versions[0], $versions);
            } catch (NotFoundException $e) {
                if (!$again) {
                    throw $e; // Sonst wurde die neueste Version eben verworfen: die darunter lesen.
                }
            }
        }
    }

    public function getVersion(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $number = $request->intArg('version');
        $versions = $this->s->definitions->versions($id);
        foreach ($versions as $version) {
            if ($version->version === $number) {
                return $this->version($id, $version, $versions);
            }
        }

        throw NotFoundException::definition($id, $number);
    }

    public function versions(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $versions = $this->s->definitions->versions($id);
        if ($versions === []) {
            throw NotFoundException::definition($id);
        }

        return ApiResult::ok([
            'id' => $id,
            'versions' => array_map(static fn (VersionSummary $v): array => self::versionInfo($v), $versions),
        ]);
    }

    public function save(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $body = $request->body;
        $status = self::status($body);
        if ($this->s->draftsOnly && $status !== DefinitionStatus::Draft) {
            throw RequestValidationException::field('status', 'Hier lassen sich nur Entwürfe speichern; veröffentlicht wird in der Anwendung.');
        }
        $condition = SaveCondition::fromBody($body);
        $definition = $this->parse($body, $id);
        RequestValidationException::limited('id', $id, self::ID_MAX);
        RequestValidationException::limited('name', $definition->name, self::NAME_MAX);

        $report = $this->s->validator->check($definition);
        if ($status === DefinitionStatus::Active && !$report->isValid()) {
            throw InvalidDefinitionException::fromReport($report);
        }
        $saved = $condition->isSet()
            ? $this->saveIf($definition, $status, $condition)
            : $this->s->definitions->save($definition, $status);

        $versions = $this->s->definitions->versions($saved->id);
        $active = $this->activeVersion($saved->id);

        return ApiResult::created([
            'id' => $saved->id,
            'version' => $saved->version,
            'status' => $saved->status->value,
            'newVersion' => $saved->newVersion,
            'revision' => DefinitionRevision::of($saved->version, $saved->status, DefinitionRevision::json($definition)),
            'activeVersion' => $active,
            'deletable' => $this->canDelete() && self::isDeletable($active, array_sum(array_column($versions, 'runningInstances'))),
            'totalInstances' => array_sum(array_column($versions, 'totalInstances')),
            'discardable' => $this->isDiscardable($versions),
            'validation' => $report->toArray(),
        ]);
    }

    private function saveIf(WorkflowDefinition $definition, DefinitionStatus $status, SaveCondition $condition): SavedVersion
    {
        $saved = $this->s->definitions->saveIf($definition, $status, $condition->revision);
        if ($saved !== null) {
            return $saved;
        }
        // Wiederholt der Client nach einer verlorenen Antwort, steht der gewünschte Inhalt schon da.
        $current = $this->s->definitions->versions($definition->id)[0] ?? null;
        $json = $current === null ? null : $this->s->definitions->findJson($definition->id, $current->version);
        if ($current !== null && $json !== null
            && DefinitionRevision::content($current->status, $json) === DefinitionRevision::content($status, DefinitionRevision::json($definition))) {
            return new SavedVersion($definition->id, $current->version, $status, false);
        }

        throw $condition->create
            ? new ConflictException("Einen Workflow '{$definition->id}' gibt es bereits.", 'exists')
            : new ConflictException('Der Workflow wurde inzwischen geändert.', 'stale');
    }

    /** Nur prüfen, nichts speichern (Live-Prüfung im Editor). */
    public function validate(ApiRequest $request): ApiResult
    {
        $body = $request->body;
        try {
            $report = $this->s->validator->check($this->parse($body, null));
        } catch (InvalidDefinitionException $e) {
            return ApiResult::ok([
                'valid' => false,
                'errors' => ApiError::definitionErrors($e),
            ]);
        }

        return ApiResult::ok(['valid' => $report->isValid(), 'errors' => $report->toArray()]);
    }

    /** Antwortet mit der Fassung, die danach die neueste ist. */
    public function discardDraft(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $revision = self::revision($request->body);
        $repo = $this->s->definitions;
        if (!$repo instanceof DraftDiscardInterface) {
            throw new NotFoundException('Diese Anwendung kann Entwürfe nicht verwerfen.');
        }
        $block = $repo->discardDraft($id, $revision);
        if ($block === DraftDiscardBlock::NotFound) {
            throw NotFoundException::definition($id);
        }
        if ($block !== null) {
            throw new ConflictException($block->message(), $block === DraftDiscardBlock::Stale ? 'stale' : 'not_deletable');
        }

        return $this->get($request);
    }

    public function delete(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $revision = self::revision($request->query);
        $remover = $this->remover() ?? throw new NotFoundException('Diese Anwendung kann Workflows nicht löschen.');
        $refusal = $remover->delete($id, $revision);
        if ($refusal?->reason === DefinitionDeleteBlock::NotFound) {
            throw NotFoundException::definition($id);
        }
        if ($refusal !== null) {
            throw $refusal->reason === DefinitionDeleteBlock::Stale
                ? new ConflictException($refusal->message(), 'stale')
                : new ConflictException($refusal->message(), 'not_deletable', $refusal->details());
        }

        return ApiResult::noContent();
    }

    private function remover(): ?WorkflowRemover
    {
        $repo = $this->s->definitions;

        return $this->s->remover ?? ($repo instanceof DefinitionDeleteInterface
            ? new WorkflowRemover($repo, $this->s->dataSources?->triggers, $this->s->publications?->repo)
            : null);
    }

    /**
     * @param array<string, mixed> $from
     */
    private static function revision(array $from): string
    {
        $revision = ApiRequest::stringOf($from, 'revision') ?? '';

        return $revision !== '' ? $revision
            : throw RequestValidationException::field('revision', "Das Feld 'revision' ist erforderlich: der Stand aus der gelesenen Fassung.");
    }

    public function deleteVersion(ApiRequest $request): ApiResult
    {
        $id = $request->arg('def');
        $version = $request->intArg('version');
        $block = $this->s->definitions->deleteVersion($id, $version);
        if ($block === VersionDeleteBlock::NotFound) {
            throw NotFoundException::definition($id, $version);
        }
        if ($block !== null) {
            // Einheitliches Fehlerformat (ADR 11); 2.x antwortete hier flach.
            throw new ConflictException($block->message(), 'not_deletable');
        }

        return ApiResult::noContent();
    }

    /**
     * @param array<string, mixed> $body
     */
    private function parse(array $body, ?string $id): WorkflowDefinition
    {
        $data = ApiRequest::assoc($body['definition'] ?? null);
        if ($data === []) {
            throw RequestValidationException::field('definition', "Das Feld 'definition' ist erforderlich.");
        }
        if ($id !== null) {
            // Die ID kommt aus dem Pfad; ohne Namen gilt die ID (Parser).
            $data['id'] = $id;
        }
        $name = ApiRequest::stringOf($body, 'name');
        if ($name !== null && trim($name) !== '') {
            $data['name'] = trim($name);
        }
        unset($data['version']);

        return DefinitionParser::fromArray($data, 1);
    }

    /**
     * @param array<string, mixed> $body
     */
    private static function status(array $body): DefinitionStatus
    {
        $raw = ApiRequest::stringOf($body, 'status') ?? DefinitionStatus::Active->value;

        return DefinitionStatus::tryFrom($raw)
            ?? throw RequestValidationException::field('status', "Unbekannter Status '{$raw}'; erlaubt sind active, inactive und draft.");
    }

    /**
     * Womit neue Durchläufe starten. Gefragt wird die Ablage, die auch die Engine fragt: Eine eigene der
     * Host-App nach den Regeln von 4.0 nennt nur die neueste Version, und genau das gilt dann.
     */
    private function activeVersion(string $id): ?int
    {
        try {
            return $this->s->workflows->findDefinition($id)->version;
        } catch (NotFoundException|InvalidDefinitionException) {
            return null;
        }
    }

    /** Ob sich Löschen anbieten lässt. Was sonst noch im Weg steht, sagt erst der Versuch. */
    private static function isDeletable(?int $activeVersion, int $running): bool
    {
        return $activeVersion === null && $running === 0;
    }

    /** Ob die Ablage löschen kann; ohne die Migration 4.1.0-002 nicht. */
    private function canDelete(): bool
    {
        return $this->remover()?->isReady() ?? false;
    }

    /**
     * Ob sich die neueste Version verwerfen lässt; entschieden wird beim Verwerfen.
     *
     * @param list<VersionSummary> $versions neueste zuerst
     */
    private function isDiscardable(array $versions): bool
    {
        return $this->s->definitions instanceof DraftDiscardInterface
            && count($versions) > 1
            && $versions[0]->status === DefinitionStatus::Draft
            && $versions[0]->totalInstances === 0;
    }

    /**
     * @param non-empty-list<VersionSummary> $versions alle des Ablaufs, neueste zuerst
     */
    private function version(string $id, VersionSummary $version, array $versions): ApiResult
    {
        $json = $this->s->definitions->findJson($id, $version->version) ?? throw NotFoundException::definition($id, $version->version);
        $active = $this->activeVersion($id);

        return ApiResult::ok([
            'id' => $id,
            'version' => $version->version,
            'status' => $version->status->value,
            // Ältere Versionen sind schreibgeschützt (E-65).
            'readOnly' => $version->version !== $versions[0]->version,
            'activeVersion' => $active,
            'deletable' => $version->version === $versions[0]->version && $this->canDelete() && self::isDeletable($active, array_sum(array_column($versions, 'runningInstances'))),
            'totalInstances' => array_sum(array_column($versions, 'totalInstances')),
            'discardable' => $version->version === $versions[0]->version && $this->isDiscardable($versions),
            'updatedAt' => ApiResult::time($version->updatedAt),
            'revision' => DefinitionRevision::of($version->version, $version->status, $json),
            'definition' => json_decode($json, false, 512, JSON_THROW_ON_ERROR),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private static function versionInfo(VersionSummary $v): array
    {
        return [
            'version' => $v->version,
            'name' => $v->name,
            'status' => $v->status->value,
            'createdAt' => ApiResult::time($v->createdAt),
            'updatedAt' => ApiResult::time($v->updatedAt),
            'runningInstances' => $v->runningInstances,
            'totalInstances' => $v->totalInstances,
            'deletable' => $v->isDeletable(),
            'deleteBlockedBy' => $v->deleteBlockedBy?->value,
        ];
    }
}
