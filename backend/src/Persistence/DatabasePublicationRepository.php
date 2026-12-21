<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Connection;
use Illuminate\Database\Query\Builder;
use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Persistence\Schema\TableNames;
use WorkflowEngine\Publication\Publication;

/** Veröffentlichungen in `wf_publication`, über den Query-Builder (ADR 17). */
readonly class DatabasePublicationRepository implements PublicationRepositoryInterface
{
    public function __construct(
        private Connection $db,
        private ClockInterface $clock = new SystemClock(),
        private TableNames $names = new TableNames(),
    ) {
    }

    public function allPublications(): array
    {
        return array_map(self::publication(...), Rows::all($this->table('wf_publication')->orderBy('name')->get()));
    }

    public function findPublication(string $name): ?Publication
    {
        $row = $this->table('wf_publication')->where('name', $name)->first();

        return $row === null ? null : self::publication(Rows::of($row));
    }

    public function savePublication(Publication $publication): void
    {
        $now = $this->clock->now()->format('Y-m-d H:i:s');
        $this->table('wf_publication')->upsert(
            [[
                'name' => $publication->name,
                'definition_id' => $publication->definitionId,
                'title' => $publication->title,
                'description' => $publication->description,
                'active' => $publication->active ? 1 : 0,
                'valid_until' => $publication->validUntil,
                'fixed_inputs' => json_encode((object) $publication->fixedInputs, \JSON_UNESCAPED_UNICODE | \JSON_THROW_ON_ERROR),
                'url_inputs' => json_encode($publication->urlInputs, \JSON_UNESCAPED_UNICODE | \JSON_THROW_ON_ERROR),
                'starts' => 0,
                'created_at' => $now,
                'updated_at' => $now,
            ]],
            ['name'],
            ['definition_id', 'title', 'description', 'active', 'valid_until', 'fixed_inputs', 'url_inputs', 'updated_at'],
        );
    }

    public function deletePublication(string $name): bool
    {
        return $this->table('wf_publication')->where('name', $name)->delete() > 0;
    }

    public function recordStart(string $name): void
    {
        $this->table('wf_publication')->where('name', $name)->increment('starts');
    }

    /**
     * @param array<string, mixed> $row
     */
    private static function publication(array $row): Publication
    {
        $fixed = [];
        foreach (Rows::json($row, 'fixed_inputs') as $input => $value) {
            if (is_string($input) && is_string($value)) {
                $fixed[$input] = $value;
            }
        }
        $url = array_values(array_filter(Rows::json($row, 'url_inputs'), 'is_string'));
        $validUntil = Rows::text($row, 'valid_until');
        $updatedAt = Rows::text($row, 'updated_at');
        $active = $row['active'] ?? null;
        $starts = $row['starts'] ?? null;

        return new Publication(
            name: Rows::text($row, 'name'),
            definitionId: Rows::text($row, 'definition_id'),
            title: Rows::text($row, 'title'),
            description: Rows::text($row, 'description'),
            active: is_numeric($active) && (int) $active === 1,
            validUntil: $validUntil === '' ? null : substr($validUntil, 0, 10),
            fixedInputs: $fixed,
            urlInputs: $url,
            starts: is_numeric($starts) ? (int) $starts : 0,
            updatedAt: $updatedAt === '' ? null : new \DateTimeImmutable($updatedAt),
        );
    }

    /** @param string $table Name mit Standardpräfix ({@see TableNames}) */
    private function table(string $table): Builder
    {
        return $this->db->table($this->names->of($table));
    }
}
