<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/** Ablage der E-Mail- und Seitenvorlagen. */
interface TemplateRepositoryInterface
{
    /**
     * @return list<Template>
     */
    public function listTemplates(?TemplateType $type = null): array;

    public function findTemplate(string $id): ?Template;

    /** Legt an oder ersetzt, ohne Rücksicht auf den bisherigen Stand. */
    public function saveTemplate(Template $template): void;

    /**
     * Legt nur neu an; `false`, wenn es die ID schon gibt. Legen zwei gleichzeitig dieselbe an,
     * bekommt genau einer `true`.
     */
    public function createTemplate(Template $template): bool;

    /**
     * Ersetzt nur, wenn die gespeicherte Vorlage noch den Stand `$revision` hat
     * ({@see Template::revision()}); `false`, wenn sie sich geändert hat oder gelöscht ist.
     * Von zwei gleichzeitigen Änderungen am selben Stand gilt genau eine.
     */
    public function replaceTemplate(Template $template, string $revision): bool;

    public function deleteTemplate(string $id): void;
}
