<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;

final class InMemoryTemplateRepository implements TemplateRepositoryInterface
{
    /** @var array<string, Template> */
    private array $templates = [];

    public function listTemplates(?TemplateType $type = null): array
    {
        return array_values(array_filter(
            $this->templates,
            static fn (Template $t): bool => $type === null || $t->type === $type,
        ));
    }

    public function findTemplate(string $id): ?Template
    {
        return $this->templates[$id] ?? null;
    }

    public function saveTemplate(Template $template): void
    {
        $this->templates[$template->id] = $template;
    }

    public function createTemplate(Template $template): bool
    {
        if (isset($this->templates[$template->id])) {
            return false;
        }
        $this->templates[$template->id] = $template;

        return true;
    }

    public function replaceTemplate(Template $template, string $revision): bool
    {
        if ($this->findTemplate($template->id)?->revision() !== $revision) {
            return false;
        }
        $this->templates[$template->id] = $template;

        return true;
    }

    public function deleteTemplate(string $id): void
    {
        unset($this->templates[$id]);
    }
}
