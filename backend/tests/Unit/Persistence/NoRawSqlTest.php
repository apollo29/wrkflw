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
 *   `unprepared`, `selectOne`, `scalar`, PDO `exec`/`prepare`) und der Griff zum PDO
 *   (`getPdo()` usw.);
 * - Ausdrücke (`Illuminate\Database\Query\Expression`, auch voll qualifiziert oder
 *   über `use … as`);
 * - Aufrufe auf einer Verbindung (`Connection`, `\PDO`, ein Parameter oder eine
 *   Eigenschaft dieses Typs, `getConnection()`, `connection()`, `DB::`): erlaubt sind nur
 *   die Einstiege in den Builder ({@see self::CONNECTION_METHODS}), nie `select($sql)`;
 * - `lock()` nur mit `self::SKIP_LOCKED`;
 * - Zeichenketten, die wie SQL aussehen (`select … from`, `insert into`, `for update`, …),
 *   auch über `.` verkettet oder mit Variablen darin.
 *
 * Ausnahmen stehen in {@see self::ALLOWED}, jede mit Begründung im ADR 17.
 */
final class NoRawSqlTest extends TestCase
{
    /** Methoden, die SQL als Text annehmen oder das PDO herausgeben. */
    private const array RAW_CALLS = [
        'raw', 'selectraw', 'whereraw', 'orwhereraw', 'havingraw', 'orhavingraw', 'orderbyraw',
        'groupbyraw', 'fromraw', 'joinraw', 'statement', 'unprepared', 'affectingstatement',
        'exec', 'prepare', 'selectone', 'selectfromwriteconnection', 'selectresultsets', 'scalar',
        'getpdo', 'getreadpdo', 'getrawpdo', 'getrawreadpdo', 'setpdo', 'setreadpdo',
    ];

    /** Typen, deren Werte eine Verbindung sind (letztes Namensteil, klein). */
    private const array CONNECTION_TYPES = [
        'connection', 'connectioninterface', 'mysqlconnection', 'mariadbconnection',
        'sqliteconnection', 'postgresconnection', 'sqlserverconnection', 'pdo',
    ];

    /** Was auf einer Verbindung aufgerufen werden darf (`query` nur ohne Argument). */
    private const array CONNECTION_METHODS = [
        'table', 'query', 'transaction', 'getschemabuilder', 'getdrivername', 'getdatabasename',
        'gettableprefix', 'getconfig', 'getname', 'disconnect', 'getattribute', 'setattribute', 'transactionlevel',
    ];

    /** Aufrufe, die eine Verbindung liefern. */
    private const array CONNECTION_GETTERS = ['getconnection', 'connection'];

    /** Fassaden mit statischen Aufrufen auf die Verbindung. */
    private const array FACADES = ['db', 'capsule'];

    /** Was auf einer Fassade erlaubt ist. */
    private const array FACADE_METHODS = ['table', 'connection', 'transaction', 'schema'];

    /** Muster für SQL in Zeichenketten (ohne Gross-/Kleinschreibung). */
    private const array SQL_PATTERNS = [
        '/\bselect\b.*\bfrom\b/is',
        '/\binsert\s+(ignore\s+)?into\b/i',
        '/\bupdate\s+[`"\w.]+\s+set\b/i',
        '/\bdelete\s+from\b/i',
        '/\b(create|alter|drop|truncate)\s+(temporary\s+)?(table|index|database|view)\b/i',
        '/\bfor\s+(update|share)\b/i',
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
     *   `skipLocked()`; `lock()` nimmt die Klausel als Text (ADR 17). Sie steht in der
     *   Konstante `SKIP_LOCKED`, und `lock()` nimmt nichts anderes.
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
        yield 'Heredoc mit Variable' => ["<?php \$sql = <<<SQL\n  select id\n  from {\$table}\n  SQL;"];
        yield 'Verkettung' => ["<?php \$db->table('x')->select('select * ' . 'from ' . \$t);"];
        yield 'Verkettung über Variable' => ["<?php \$sql = 'select * ' . \$t . ' from x';"];
        yield 'Verkettung über Eigenschaft' => ["<?php \$sql = 'select id ' . \$this->columns . ' from x';"];
        yield 'Variable im String' => ['<?php $sql = "select * from {$t} where id = ?";'];
        yield 'selectRaw' => ["<?php \$q->selectRaw('x');"];
        yield 'whereRaw' => ["<?php \$q->whereRaw('x');"];
        yield 'DB::raw' => ['<?php DB::raw($x);'];
        yield 'DB::select' => ['<?php DB::select($sql);'];
        yield 'DB::connection()->select' => ['<?php DB::connection()->select($sql);'];
        yield 'statement' => ['<?php $db->statement($sql);'];
        yield 'PDO::exec' => ['<?php $pdo->exec($sql);'];
        yield 'PDO::prepare' => ['<?php $pdo->prepare($sql);'];
        yield 'PDO::query' => ['<?php function f(\PDO $pdo, string $sql) { return $pdo->query($sql); }'];
        yield 'getPdo()->query' => ['<?php $this->db->getPdo()->query($sql);'];
        yield 'getReadPdo' => ['<?php $db->getReadPdo();'];
        yield 'Connection::select' => ['<?php function f(Connection $db, string $sql) { return $db->select($sql); }'];
        yield 'Connection::cursor' => ['<?php function f(Connection $db, string $sql) { return $db->cursor($sql); }'];
        yield 'Connection::insert' => ['<?php function f(Connection $db, string $sql) { return $db->insert($sql, [1]); }'];
        yield 'Connection::update' => ['<?php function f(Connection $db, string $sql) { return $db->update($sql); }'];
        yield 'Connection::delete' => ['<?php function f(Connection $db, string $sql) { return $db->delete($sql); }'];
        yield 'Connection::query mit SQL' => ['<?php function f(Connection $db, string $sql) { return $db->query($sql); }'];
        yield 'Connection als Eigenschaft' => ['<?php final class A { public function __construct(private Connection $db) {} public function f(string $s): void { $this->db->select($s); } }'];
        yield 'Connection voll qualifiziert' => ['<?php function f(\Illuminate\Database\Connection $c, string $s) { return $c->select($s); }'];
        yield 'Connection über use … as' => ["<?php use Illuminate\\Database\\Connection as Db;\nfunction f(Db \$c, string \$s) { return \$c->select(\$s); }"];
        yield 'Connection oder PDO' => ['<?php function f(Connection|\PDO $c, string $s) { return $c->select($s); }'];
        yield 'getConnection()->select' => ['<?php $schema->getConnection()->select($sql);'];
        yield 'selectOne' => ['<?php $x->selectOne($sql);'];
        yield 'scalar' => ['<?php $x->scalar($sql);'];
        yield 'Expression' => ['<?php new Expression($sql);'];
        yield 'Expression voll qualifiziert' => ['<?php new \Illuminate\Database\Query\Expression($sql);'];
        yield 'Expression qualifiziert' => ['<?php new Query\Expression($sql);'];
        yield 'Expression über use … as' => ["<?php use Illuminate\\Database\\Query\\Expression as E;\nnew E(\$sql);"];
        yield 'lock mit Text' => ["<?php \$q->lock('for share');"];
        yield 'lock mit Variable' => ['<?php $q->lock($lock);'];
        yield 'lock mit true' => ['<?php $q->lock(true);'];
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
            final class Repo
            {
                private const string SKIP_LOCKED = 'x';

                public function __construct(private Connection $db, private Engine $engine) {}

                public function f(Connection $connection, ApiRequest $request, Builder $query, array $row): void
                {
                    $this->db->table('wf_instance as i')->select(['i.id', 'd.name as definition_name'])
                        ->where('status', 'running')->whereIn('i.status', ['a'])->orderByDesc('updated_at')
                        ->lockForUpdate()->update(['status' => 'running']);
                    $this->db->query()->selectSub($sub, 'total');
                    $this->db->transaction(fn () => $connection->table('x')->insert($row));
                    $connection->getSchemaBuilder()->hasTable('x');
                    $schema->getConnection()->getDriverName();
                    $query->select('id')->lock(self::SKIP_LOCKED)->get();
                    $query->insert($row);
                    $query->delete($id);
                    $this->lock($triggerKey, $subjectKey)->delete();
                    $request->query('type');
                    $this->connection($id)->toPublicArray();
                    $this->engine->select($step, $instance, null);
                    DB::connection()->table('x')->get();
                    $total = $count . ' von ' . $all;
                    throw new NotFoundException("Workflow '{$id}' nicht gefunden.");
                    throw new ExpressionException("Ausdruck '{$expression}' ungültig.");
                    $message = 'Bitte die Auswahl aus der Liste treffen und dann speichern.';
                }
            }
            PHP;

        self::assertSame([], self::findings($code));
    }

    /**
     * @return list<array{int, string}> Zeile und Fundstelle
     */
    private static function findings(string $code): array
    {
        $tokens = array_values(array_filter(
            \PhpToken::tokenize($code),
            static fn (\PhpToken $t): bool => !$t->isIgnorable(),
        ));
        $connections = self::connectionNames($tokens);
        $found = [];
        $inString = [];
        $count = count($tokens);
        for ($i = 0; $i < $count; ++$i) {
            $token = $tokens[$i];

            if (!isset($inString[$i]) && self::stringAt($tokens, $i) !== null) {
                [$text, $parts] = self::concatenation($tokens, $i);
                foreach ($parts as $part) {
                    $inString[$part] = true;
                }
                foreach (self::SQL_PATTERNS as $pattern) {
                    if (preg_match($pattern, $text) === 1) {
                        $found[] = [$token->line, trim($text)];
                        break;
                    }
                }
                continue;
            }
            if (isset($inString[$i])) {
                continue;
            }

            if ($token->is([\T_NAME_QUALIFIED, \T_NAME_FULLY_QUALIFIED, \T_NAME_RELATIVE])
                && str_ends_with(strtolower($token->text), '\\expression')) {
                $found[] = [$token->line, $token->text];
                continue;
            }
            if (!$token->is(\T_STRING)) {
                continue;
            }

            $previous = $tokens[$i - 1] ?? null;
            $next = $tokens[$i + 1] ?? null;
            $name = strtolower($token->text);

            if ($name === 'expression' && $previous?->is(\T_NEW)) {
                $found[] = [$token->line, 'new Expression'];
            }
            if (in_array($name, self::FACADES, true) && $next?->is(\T_DOUBLE_COLON)) {
                $method = $tokens[$i + 2] ?? null;
                if ($method !== null && !in_array(strtolower($method->text), self::FACADE_METHODS, true)) {
                    $found[] = [$token->line, "{$token->text}::{$method->text}()"];
                }
            }

            $isCall = $next?->text === '(' && $previous !== null
                && $previous->is([\T_OBJECT_OPERATOR, \T_NULLSAFE_OBJECT_OPERATOR, \T_DOUBLE_COLON]);
            if (!$isCall) {
                continue;
            }
            $withoutArguments = ($tokens[$i + 2] ?? null)?->text === ')';

            if (in_array($name, self::RAW_CALLS, true)) {
                $found[] = [$token->line, "{$token->text}()"];
                continue;
            }
            if ($name === 'lock' && !self::isOwnMethod($tokens, $i) && !self::isSkipLockedArgument($tokens, $i + 2)) {
                $found[] = [$token->line, 'lock() ohne self::SKIP_LOCKED'];
                continue;
            }
            if (self::isConnection($tokens, $i - 2, $connections)
                && (!in_array($name, self::CONNECTION_METHODS, true) || ($name === 'query' && !$withoutArguments))) {
                $found[] = [$token->line, "{$token->text}() auf der Verbindung"];
            }
        }

        return $found;
    }

    /**
     * Namen von Variablen und Eigenschaften, deren Typ eine Verbindung ist.
     *
     * @param list<\PhpToken> $tokens
     *
     * @return list<string>
     */
    private static function connectionNames(array $tokens): array
    {
        // `use …\Connection as Db;` macht auch `Db` zum Typ einer Verbindung.
        $types = self::CONNECTION_TYPES;
        foreach ($tokens as $i => $token) {
            if ($token->is(\T_AS) && ($tokens[$i - 1] ?? null)?->is([\T_NAME_QUALIFIED, \T_NAME_FULLY_QUALIFIED, \T_STRING]) === true) {
                $parts = explode('\\', strtolower($tokens[$i - 1]->text));
                $alias = $tokens[$i + 1] ?? null;
                if ($alias !== null && in_array(end($parts), self::CONNECTION_TYPES, true)) {
                    $types[] = strtolower($alias->text);
                }
            }
        }

        $names = [];
        foreach ($tokens as $i => $token) {
            if (!$token->is(\T_VARIABLE)) {
                continue;
            }
            for ($j = $i - 1; $j >= 0; --$j) {
                $type = $tokens[$j];
                if (in_array($type->text, ['|', '?', '&'], true)) {
                    continue;
                }
                if (!$type->is([\T_STRING, \T_NAME_QUALIFIED, \T_NAME_FULLY_QUALIFIED, \T_NAME_RELATIVE])) {
                    break;
                }
                $parts = explode('\\', strtolower($type->text));
                if (in_array(end($parts), $types, true)) {
                    $names[] = substr($token->text, 1);
                }
            }
        }
        return array_values(array_unique($names));
    }

    /**
     * Ist der Ausdruck, der bei `$end` endet, eine Verbindung? (`$db`, `$this->db`,
     * `getConnection()`, `DB::connection()`)
     *
     * @param list<\PhpToken> $tokens
     * @param list<string>    $connections
     */
    private static function isConnection(array $tokens, int $end, array $connections): bool
    {
        $last = $tokens[$end] ?? null;
        if ($last === null) {
            return false;
        }
        if ($last->is(\T_VARIABLE)) {
            return in_array(substr($last->text, 1), $connections, true);
        }
        if ($last->is(\T_STRING)) {
            return ($tokens[$end - 1] ?? null)?->is([\T_OBJECT_OPERATOR, \T_NULLSAFE_OBJECT_OPERATOR]) === true
                && ($tokens[$end - 2] ?? null)?->text === '$this'
                && in_array($last->text, $connections, true);
        }
        if ($last->text !== ')') {
            return false;
        }
        $depth = 0;
        for ($k = $end; $k >= 0; --$k) {
            $depth += match ($tokens[$k]->text) {
                ')' => 1,
                '(' => -1,
                default => 0,
            };
            if ($depth === 0) {
                $callee = $tokens[$k - 1] ?? null;

                // `$this->connection(…)` ist eine eigene Methode (etwa REST-Verbindungen).
                return $callee !== null && in_array(strtolower($callee->text), self::CONNECTION_GETTERS, true)
                    && !self::isOwnMethod($tokens, $k - 1);
            }
        }

        return false;
    }

    /**
     * `$this->lock(…)`: eine eigene Methode der Klasse, nicht die des Builders.
     *
     * @param list<\PhpToken> $tokens
     */
    private static function isOwnMethod(array $tokens, int $index): bool
    {
        return ($tokens[$index - 2] ?? null)?->text === '$this';
    }

    /**
     * Genau `self::SKIP_LOCKED` (oder `static::`) als einziges Argument.
     *
     * @param list<\PhpToken> $tokens
     */
    private static function isSkipLockedArgument(array $tokens, int $start): bool
    {
        $argument = array_map(
            static fn (\PhpToken $t): string => $t->text,
            array_slice($tokens, $start, 4),
        );

        return in_array($argument[0] ?? '', ['self', 'static'], true)
            && array_slice($argument, 1) === ['::', 'SKIP_LOCKED', ')'];
    }

    /**
     * Text einer Zeichenkette ab `$i` (einfach, doppelt mit Variablen, Heredoc, Nowdoc);
     * Variablen darin werden zu ` ? `.
     *
     * @param list<\PhpToken> $tokens
     *
     * @return array{string, int}|null Text und Index des letzten Tokens
     */
    private static function stringAt(array $tokens, int $i): ?array
    {
        $token = $tokens[$i] ?? null;
        if ($token === null) {
            return null;
        }
        if ($token->is(\T_CONSTANT_ENCAPSED_STRING)) {
            return [substr($token->text, 1, -1), $i];
        }
        $close = match (true) {
            $token->text === '"' => '"',
            $token->is(\T_START_HEREDOC) => 'heredoc',
            default => null,
        };
        if ($close === null) {
            return null;
        }
        $text = '';
        for ($j = $i + 1; $j < count($tokens); ++$j) {
            $part = $tokens[$j];
            if (($close === '"' && $part->text === '"') || ($close === 'heredoc' && $part->is(\T_END_HEREDOC))) {
                return [$text, $j];
            }
            $text .= $part->is(\T_ENCAPSED_AND_WHITESPACE) ? $part->text : ' ? ';
        }

        return [$text, count($tokens) - 1];
    }

    /**
     * Verkettung ab `$i` (`'a' . $x . "b"`) als ein Text; Operanden ohne Zeichenkette
     * (Variablen, Eigenschaften, Konstanten) werden zu ` ? `.
     *
     * @param list<\PhpToken> $tokens
     *
     * @return array{string, list<int>} Text und Indizes der Tokens
     */
    private static function concatenation(array $tokens, int $i): array
    {
        $string = self::stringAt($tokens, $i);
        if ($string === null) {
            return ['', []];
        }
        [$text, $end] = $string;
        $parts = range($i, $end);
        while (($tokens[$end + 1] ?? null)?->text === '.') {
            $operand = $end + 2;
            $next = self::stringAt($tokens, $operand);
            if ($next !== null) {
                $text .= $next[0];
                $parts = [...$parts, ...range($operand, $next[1])];
                $end = $next[1];
                continue;
            }
            $last = self::operandEnd($tokens, $operand);
            if ($last === null) {
                break;
            }
            $text .= ' ? ';
            $end = $last;
        }

        return [$text, $parts];
    }

    /**
     * Ende eines einfachen Operanden: `$x`, `$this->a->b`, `self::X`, `X`.
     *
     * @param list<\PhpToken> $tokens
     */
    private static function operandEnd(array $tokens, int $i): ?int
    {
        $token = $tokens[$i] ?? null;
        if ($token === null || !$token->is([\T_VARIABLE, \T_STRING, \T_LNUMBER, \T_DNUMBER])) {
            return null;
        }
        while (in_array(($tokens[$i + 1] ?? null)?->text, ['->', '?->', '::'], true)
            && ($tokens[$i + 2] ?? null)?->is([\T_STRING, \T_VARIABLE]) === true) {
            $i += 2;
        }

        return $i;
    }
}
