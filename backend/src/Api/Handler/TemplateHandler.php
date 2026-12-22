<?php

declare(strict_types=1);

namespace WorkflowEngine\Api\Handler;

use WorkflowEngine\Api\ApiRequest;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Api\ApiServices;
use WorkflowEngine\Api\ConflictException;
use WorkflowEngine\Api\RequestValidationException;
use WorkflowEngine\Api\SaveCondition;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Contracts\TemplateUsage;
use WorkflowEngine\Exception\NotFoundException;

/**
 * Vorlagen für E-Mails und Seiten (F-70 bis F-75).
 *
 * @internal Aufruf nur über {@see \WorkflowEngine\Api\WorkflowApi::handle()}: dort laufen
 *           Zugriff, Admin-Recht, Guard und das Fehlerformat (ADR 16).
 */
final readonly class TemplateHandler
{
    /** Grenzen wie die Spalten von `wf_template`; bestehende Vorlagen bleiben lesbar. */
    private const string ID_PATTERN = '/^[A-Za-z0-9][A-Za-z0-9_.-]{0,63}$/D';
    private const int NAME_MAX = 255;
    private const int SUBJECT_MAX = 1024;

    /**
     * @param bool $pagesOnly ohne Admin-Recht nur Seitenvorlagen, mehr braucht kein Schritt; gilt, wenn
     *                        kein Guard der Host-App entscheidet
     */
    public function __construct(
        private ApiServices $s,
        private bool $pagesOnly = false,
    ) {
    }

    public function list(ApiRequest $request): ApiResult
    {
        $type = $request->query('type');

        return ApiResult::ok([
            'templates' => array_map(
                static fn (Template $t): array => ['id' => $t->id, 'name' => $t->name, 'type' => $t->type->value],
                $this->s->templates->listTemplates($type === null ? null : self::type($type)),
            ),
        ]);
    }

    public function get(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');
        $template = $this->s->templates->findTemplate($id);
        if ($template === null || ($this->pagesOnly && $template->type !== TemplateType::Page && !$request->access()->admin)) {
            throw new NotFoundException("Vorlage '{$id}' nicht gefunden.");
        }

        return ApiResult::ok(self::full($template));
    }

    public function save(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');
        if (preg_match(self::ID_PATTERN, $id) !== 1) {
            throw RequestValidationException::field('id', 'Die ID besteht aus Buchstaben, Ziffern, _, . und - (höchstens 64 Zeichen).');
        }
        $body = $request->body;
        $name = trim(ApiRequest::stringOf($body, 'name') ?? '');
        $template = new Template(
            $id,
            $name !== '' ? RequestValidationException::limited('name', $name, self::NAME_MAX) : $id,
            self::type(ApiRequest::stringOf($body, 'type') ?? TemplateType::Email->value),
            RequestValidationException::limited('subject', ApiRequest::stringOf($body, 'subject') ?? '', self::SUBJECT_MAX),
            ApiRequest::stringOf($body, 'body') ?? '',
        );
        $condition = SaveCondition::fromBody($body);
        if ($condition->create) {
            if (!$this->s->templates->createTemplate($template) && !$this->isStored($template)) {
                throw new ConflictException("Eine Vorlage '{$id}' gibt es bereits.", 'exists');
            }
        } elseif ($condition->revision !== null) {
            if (!$this->s->templates->replaceTemplate($template, $condition->revision) && !$this->isStored($template)) {
                throw new ConflictException('Die Vorlage wurde inzwischen geändert oder gelöscht.', 'stale');
            }
        } else {
            $this->s->templates->saveTemplate($template);
        }

        return ApiResult::created(self::full($template));
    }

    /** Wiederholt der Client nach einer verlorenen Antwort, steht der gewünschte Inhalt schon da. */
    private function isStored(Template $template): bool
    {
        return $this->s->templates->findTemplate($template->id)?->revision() === $template->revision();
    }

    /**
     * Gesperrt, solange eine Definition die Vorlage verwendet.
     */
    public function delete(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');
        if ($this->s->templates->findTemplate($id) === null) {
            throw new NotFoundException("Vorlage '{$id}' nicht gefunden.");
        }
        $usage = $this->s->definitions->templateUsage($id);
        if ($usage !== []) {
            $where = array_map(static fn (TemplateUsage $u): string => "{$u->definitionId} v{$u->version} ({$u->step})", $usage);
            throw new ConflictException('Die Vorlage wird noch verwendet in: ' . implode(', ', array_unique($where)) . '.', 'in_use');
        }
        $this->s->templates->deleteTemplate($id);

        return ApiResult::noContent();
    }

    public function usage(ApiRequest $request): ApiResult
    {
        $id = $request->arg('id');

        return ApiResult::ok([
            'templateId' => $id,
            'usage' => array_map(
                static fn (TemplateUsage $u): array => ['definitionId' => $u->definitionId, 'version' => $u->version, 'step' => $u->step],
                $this->s->definitions->templateUsage($id),
            ),
        ]);
    }

    private static function type(string $raw): TemplateType
    {
        return TemplateType::tryFrom($raw) ?? throw RequestValidationException::field('type', "Unbekannte Art '{$raw}'; erlaubt sind email und page.");
    }

    /**
     * @return array{id: string, name: string, type: string, subject: string, body: string, revision: string}
     */
    private static function full(Template $t): array
    {
        return ['id' => $t->id, 'name' => $t->name, 'type' => $t->type->value, 'subject' => $t->subject, 'body' => $t->body, 'revision' => $t->revision()];
    }
}
