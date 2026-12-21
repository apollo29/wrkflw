<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use WorkflowEngine\Contracts\Template;
use WorkflowEngine\Contracts\TemplateRepositoryInterface;
use WorkflowEngine\Contracts\TemplateType;
use WorkflowEngine\Persistence\Schema\TableNames;

/** Ablage der E-Mail- und Seitenvorlagen in `wf_template`, über den Query-Builder (ADR 17). */
readonly class DatabaseTemplateRepository implements TemplateRepositoryInterface
{
    private const array COLUMNS = ['id', 'name', 'type', 'subject', 'body'];

    public function __construct(private Connection $db, private TableNames $names = new TableNames())
    {
    }

    public function listTemplates(?TemplateType $type = null): array
    {
        return array_map(self::hydrate(...), Rows::all($this->table('wf_template')
            ->when($type !== null, static fn (Builder $q) => $q->where('type', $type?->value))
            ->orderBy('name')
            ->orderBy('id')
            ->get(self::COLUMNS)));
    }

    public function findTemplate(string $id): ?Template
    {
        $row = $this->table('wf_template')->where('id', $id)->first(self::COLUMNS);

        return $row === null ? null : self::hydrate(Rows::of($row));
    }

    public function saveTemplate(Template $template): void
    {
        $this->table('wf_template')->upsert(
            [[
                'id' => $template->id,
                'name' => $template->name,
                'type' => $template->type->value,
                'subject' => $template->subject,
                'body' => $template->body,
            ]],
            ['id'],
            ['name', 'type', 'subject', 'body'],
        );
    }

    public function deleteTemplate(string $id): void
    {
        $this->table('wf_template')->where('id', $id)->delete();
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function hydrate(array $row): Template
    {
        return new Template(
            Rows::text($row, 'id'),
            Rows::text($row, 'name'),
            TemplateType::tryFrom(Rows::text($row, 'type')) ?? TemplateType::Email,
            Rows::text($row, 'subject'),
            Rows::text($row, 'body'),
        );
    }

    /** @param string $table Name mit Standardpräfix ({@see TableNames}) */
    private function table(string $table): Builder
    {
        return $this->db->table($this->names->of($table));
    }
}
