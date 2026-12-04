<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Publication\Publication;

/** Veröffentlichungen in `wf_publication`. */
final readonly class PdoPublicationRepository implements PublicationRepositoryInterface
{
    public function __construct(
        private \PDO $pdo,
        private ClockInterface $clock = new SystemClock(),
    ) {
    }

    public function allPublications(): array
    {
        $result = $this->pdo->query('SELECT * FROM wf_publication ORDER BY name');
        $rows = $result === false ? [] : $result->fetchAll(\PDO::FETCH_ASSOC);

        return array_values(array_map(self::publication(...), array_filter($rows, 'is_array')));
    }

    public function findPublication(string $name): ?Publication
    {
        $stmt = $this->pdo->prepare('SELECT * FROM wf_publication WHERE name = ?');
        $stmt->execute([$name]);
        $row = $stmt->fetch(\PDO::FETCH_ASSOC);

        return is_array($row) ? self::publication($row) : null;
    }

    public function savePublication(Publication $publication): void
    {
        $now = $this->clock->now()->format('Y-m-d H:i:s');
        $this->pdo->prepare(
            'INSERT INTO wf_publication
                (name, definition_id, title, description, active, valid_until, fixed_inputs, url_inputs, starts, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?)
             ON DUPLICATE KEY UPDATE definition_id = VALUES(definition_id), title = VALUES(title),
                description = VALUES(description), active = VALUES(active), valid_until = VALUES(valid_until),
                fixed_inputs = VALUES(fixed_inputs), url_inputs = VALUES(url_inputs), updated_at = VALUES(updated_at)',
        )->execute([
            $publication->name,
            $publication->definitionId,
            $publication->title,
            $publication->description,
            $publication->active ? 1 : 0,
            $publication->validUntil,
            json_encode((object) $publication->fixedInputs, \JSON_UNESCAPED_UNICODE | \JSON_THROW_ON_ERROR),
            json_encode($publication->urlInputs, \JSON_UNESCAPED_UNICODE | \JSON_THROW_ON_ERROR),
            $now,
            $now,
        ]);
    }

    public function deletePublication(string $name): bool
    {
        $stmt = $this->pdo->prepare('DELETE FROM wf_publication WHERE name = ?');
        $stmt->execute([$name]);

        return $stmt->rowCount() > 0;
    }

    public function recordStart(string $name): void
    {
        $this->pdo->prepare('UPDATE wf_publication SET starts = starts + 1 WHERE name = ?')->execute([$name]);
    }

    /**
     * @param array<mixed> $row
     */
    private static function publication(array $row): Publication
    {
        $fixed = [];
        foreach (self::json($row['fixed_inputs'] ?? null) as $input => $value) {
            if (is_string($input) && is_string($value)) {
                $fixed[$input] = $value;
            }
        }
        $url = array_values(array_filter(self::json($row['url_inputs'] ?? null), 'is_string'));
        $validUntil = self::str($row, 'valid_until');
        $updatedAt = self::str($row, 'updated_at');

        return new Publication(
            name: self::str($row, 'name'),
            definitionId: self::str($row, 'definition_id'),
            title: self::str($row, 'title'),
            description: self::str($row, 'description'),
            active: self::int($row, 'active') === 1,
            validUntil: $validUntil === '' ? null : substr($validUntil, 0, 10),
            fixedInputs: $fixed,
            urlInputs: $url,
            starts: self::int($row, 'starts'),
            updatedAt: $updatedAt === '' ? null : new \DateTimeImmutable($updatedAt),
        );
    }

    /**
     * @return array<mixed>
     */
    private static function json(mixed $value): array
    {
        if (!is_string($value) || $value === '') {
            return [];
        }
        $decoded = json_decode($value, true);

        return is_array($decoded) ? $decoded : [];
    }

    /**
     * @param array<mixed> $row
     */
    private static function int(array $row, string $key): int
    {
        $value = $row[$key] ?? null;

        return is_int($value) ? $value : (is_string($value) && is_numeric($value) ? (int) $value : 0);
    }

    /**
     * @param array<mixed> $row
     */
    private static function str(array $row, string $key): string
    {
        $value = $row[$key] ?? null;

        return is_scalar($value) ? (string) $value : '';
    }
}
