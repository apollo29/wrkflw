<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Persistence;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;

/**
 * Kein handgeschriebenes SQL in `backend/src` (#43, ADR 17): Zugriffe laufen über den
 * Query-Builder, das Schema über den Schema-Builder von `illuminate/database`.
 *
 * Geprüft wird jede PHP-Datei unter `src/` mit dem Tokenizer:
 * - Aufrufe, die rohes SQL annehmen (`raw`, `selectRaw`, `whereRaw`, …, `statement`,
 *   `unprepared`, PDO `exec`/`prepare`, `new Expression`);
 * - Zeichenketten, die wie SQL aussehen (`select … from`, `insert into`, `for update`, …).
 *
 * Ausnahmen stehen in {@see self::ALLOWED}, jede mit Begründung im ADR 17.
 */
final class NoRawSqlTest extends TestCase
{
    /** Methoden, die SQL als Text annehmen. */
    private const array RAW_CALLS = [
        'raw', 'selectraw', 'whereraw', 'orwhereraw', 'havingraw', 'orhavingraw', 'orderbyraw',
        'groupbyraw', 'fromraw', 'joinraw', 'statement', 'unprepared', 'affectingstatement',
        'exec', 'prepare',
    ];

    /** Muster für SQL in Zeichenketten (ohne Gross-/Kleinschreibung). */
    private const array SQL_PATTERNS = [
        '/\bselect\b.*\bfrom\b/is',
        '/\binsert\s+(ignore\s+)?into\b/i',
        '/\bupdate\s+[`"\w.]+\s+set\b/i',
        '/\bdelete\s+from\b/i',
        '/\b(create|alter|drop|truncate)\s+(temporary\s+)?(table|index|database|view)\b/i',
        '/\bfor\s+update\b/i',
        '/\bskip\s+locked\b/i',
        '/\block\s+in\s+share\s+mode\b/i',
        '/\bon\s+duplicate\s+key\b/i',
        '/\bshow\s+(full\s+)?(tables|columns|index|indexes|keys|databases)\b/i',
        '/\binformation_schema\b/i',
        '/\bforeign_key_checks\b/i',
        '/\b(count|sum|max|min|avg|coalesce|ifnull)\s*\(/i',
        '/\bwhere\b.*(=|\bis\s+null\b|\bin\s*\()/is',
    ];

    /**
     * Erlaubte Fundstellen: Datei => genaue Zeichenkette.
     *
     * - `DatabaseWorkflowRepository`: Sperrklausel `SKIP LOCKED` für den Claim auf
     *   MariaDB/MySQL (ADR 4). Der Builder hat `lockForUpdate()`, aber kein
     *   `skipLocked()`; `lock()` nimmt die Klausel als Text (ADR 17).
     */
    private const array ALLOWED = [
        'Persistence/DatabaseWorkflowRepository.php' => ['for update skip locked'],
    ];

    public function testSourceContainsNoHandWrittenSql(): void
    {
        $src = dirname(__DIR__, 3) . '/src';
        $files = new \RecursiveIteratorIterator(new \RecursiveDirectoryIterator($src, \FilesystemIterator::SKIP_DOTS));
        $findings = [];
        $checked = 0;
        foreach ($files as $file) {
            if (!$file instanceof \SplFileInfo || $file->getExtension() !== 'php') {
                continue;
            }
            $relative = substr($file->getPathname(), strlen($src) + 1);
            foreach (self::findings((string) file_get_contents($file->getPathname())) as [$line, $what]) {
                if (!in_array($what, self::ALLOWED[$relative] ?? [], true)) {
                    $findings[] = "{$relative}:{$line}: {$what}";
                }
            }
            ++$checked;
        }

        self::assertGreaterThan(50, $checked, 'Quellen gefunden');
        self::assertSame([], $findings, "Roh-SQL in backend/src (Query-Builder verwenden, ADR 17):\n" . implode("\n", $findings));
    }

    /**
     * Die Prüfung selbst: Diese Beispiele muss sie finden.
     *
     * @return iterable<string, array{string}>
     */
    public static function rawSql(): iterable
    {
        yield 'SELECT' => ['<?php $pdo->prepare("SELECT * FROM wf_instance WHERE id = ?");'];
        yield 'INSERT' => ["<?php \$sql = 'INSERT INTO wf_history (id) VALUES (?)';"];
        yield 'UPDATE' => ["<?php \$sql = 'update wf_instance set status = ?';"];
        yield 'DELETE' => ["<?php \$sql = 'DELETE FROM wf_trigger_lock';"];
        yield 'DDL' => ["<?php \$sql = 'ALTER TABLE wf_template ADD COLUMN x INT';"];
        yield 'Sperre' => ["<?php \$q->lock('FOR UPDATE SKIP LOCKED');"];
        yield 'Upsert von Hand' => ["<?php \$sql = 'ON DUPLICATE KEY UPDATE a = 1';"];
        yield 'Aggregat' => ["<?php \$q->select(['COUNT(*) AS n']);"];
        yield 'Heredoc' => ["<?php \$sql = <<<SQL\n  select id\n  from wf_definition\n  SQL;"];
        yield 'selectRaw' => ["<?php \$q->selectRaw('x');"];
        yield 'whereRaw' => ["<?php \$q->whereRaw('x');"];
        yield 'DB::raw' => ['<?php DB::raw($x);'];
        yield 'statement' => ['<?php $db->statement($sql);'];
        yield 'PDO::exec' => ['<?php $pdo->exec($sql);'];
        yield 'PDO::prepare' => ['<?php $pdo->prepare($sql);'];
        yield 'Expression' => ['<?php new Expression($sql);'];
    }

    #[DataProvider('rawSql')]
    public function testTheCheckFindsRawSql(string $code): void
    {
        self::assertNotSame([], self::findings($code));
    }

    public function testTheCheckAcceptsTheQueryBuilder(): void
    {
        $code = <<<'PHP'
            <?php
            $db->table('wf_instance as i')->select(['i.id', 'd.name as definition_name'])
                ->where('status', 'running')->whereIn('i.status', ['a'])->orderByDesc('updated_at')
                ->lockForUpdate()->update(['status' => 'running']);
            $db->query()->selectSub($sub, 'total');
            throw new NotFoundException("Workflow '{$id}' nicht gefunden.");
            $message = 'Bitte die Auswahl aus der Liste treffen und dann speichern.';
            PHP;

        self::assertSame([], self::findings($code));
    }

    /**
     * @return list<array{int, string}> Zeile und Fundstelle
     */
    private static function findings(string $code): array
    {
        $tokens = array_values(\PhpToken::tokenize($code));
        $found = [];
        $count = count($tokens);
        for ($i = 0; $i < $count; ++$i) {
            $token = $tokens[$i];

            if ($token->is([\T_CONSTANT_ENCAPSED_STRING, \T_ENCAPSED_AND_WHITESPACE])) {
                $text = $token->is(\T_CONSTANT_ENCAPSED_STRING) ? substr($token->text, 1, -1) : $token->text;
                foreach (self::SQL_PATTERNS as $pattern) {
                    if (preg_match($pattern, $text) === 1) {
                        $found[] = [$token->line, $text];
                        break;
                    }
                }
                continue;
            }

            if (!$token->is(\T_STRING)) {
                continue;
            }
            $previous = self::neighbour($tokens, $i, -1);
            $next = self::neighbour($tokens, $i, 1);
            $name = strtolower($token->text);
            $isCall = $next?->text === '(' && $previous !== null
                && ($previous->is([\T_OBJECT_OPERATOR, \T_NULLSAFE_OBJECT_OPERATOR, \T_DOUBLE_COLON]));
            if ($isCall && in_array($name, self::RAW_CALLS, true)) {
                $found[] = [$token->line, "{$token->text}()"];
            }
            if ($name === 'expression' && $previous?->is(\T_NEW)) {
                $found[] = [$token->line, 'new Expression'];
            }
        }

        return $found;
    }

    /**
     * Nächstes bzw. vorheriges Token ohne Leerraum und Kommentare.
     *
     * @param list<\PhpToken> $tokens
     */
    private static function neighbour(array $tokens, int $index, int $steps): ?\PhpToken
    {
        $direction = $steps < 0 ? -1 : 1;
        $remaining = abs($steps);
        for ($i = $index + $direction; $i >= 0 && $i < count($tokens); $i += $direction) {
            if ($tokens[$i]->isIgnorable()) {
                continue;
            }
            if (--$remaining === 0) {
                return $tokens[$i];
            }
        }

        return null;
    }
}
