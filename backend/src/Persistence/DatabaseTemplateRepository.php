<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\UniqueConstraintViolationException;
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
            [self::row($template)],
            ['id'],
            ['name', 'type', 'subject', 'body'],
        );
    }

    public function createTemplate(Template $template): bool
    {
        try {
            // Nicht `insertOrIgnore()`: Das verschluckte unter MySQL auch andere Fehler.
            // Wiederholt, wenn sich Einfügungen auf dieselbe eben gelöschte ID gegenseitig aussperren.
            return $this->db->transaction(fn (): bool => $this->table('wf_template')->insert(self::row($template)), 5);
        } catch (UniqueConstraintViolationException) {
            return false;
        }
    }

    public function replaceTemplate(Template $template, string $revision): bool
    {
        $id = $this->table('wf_template')->where('id', $template->id)->value('id');
        if ($id === null) {
            return false;
        }

        return $this->db->transaction(function () use ($template, $revision, $id): bool {
            // Schreiben statt `lockForUpdate()`, wie bei {@see LocksInstances}.
            $this->table('wf_template')->where('id', $id)->update(['id' => $id]);
            // Sperrend lesen: In einer Transaktion des Hosts wäre ein gewöhnliches Lesen veraltet.
            $row = $this->table('wf_template')->where('id', $id)->lockForUpdate()->first(self::COLUMNS);
            if ($row === null || self::hydrate(Rows::of($row))->revision() !== $revision) {
                return false;
            }
            $this->table('wf_template')->where('id', $id)->update(array_diff_key(self::row($template), ['id' => true]));

            return true;
        }, 3);
    }

    public function deleteTemplate(string $id): void
    {
        $this->table('wf_template')->where('id', $id)->delete();
    }

    /**
     * @return array{id: string, name: string, type: string, subject: string, body: string}
     */
    private static function row(Template $template): array
    {
        return [
            'id' => $template->id,
            'name' => $template->name,
            'type' => $template->type->value,
            'subject' => $template->subject,
            'body' => $template->body,
        ];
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
