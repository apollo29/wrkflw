<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/**
 * Ein Fehler der Datenbank ohne Werte, für Log und Verlauf. Die ursprüngliche Meldung nennt Werte aus
 * der Abfrage, auch jene des Treibers («Duplicate entry 'anna@…'»). Es bleiben Klasse, SQLSTATE und
 * Fehlernummer; alles andere steht im Log der Datenbank.
 */
final class DatabaseFailure extends \PDOException
{
    private const int MAX_FRAMES = 30;

    /** @var list<string> */
    private array $frames = [];

    /**
     * Dieselbe Ausnahme, wenn die Datenbank nicht beteiligt ist. Sonst ein Ersatz ohne `getPrevious()`,
     * denn ein Log schreibt die ganze Kette.
     */
    public static function of(\Throwable $e): \Throwable
    {
        $origin = self::origin($e);
        if ($origin === null || $e instanceof self) {
            return $e;
        }
        $safe = new self(self::describe($origin) . ($origin === $e ? '' : ', gemeldet als ' . get_debug_type($e)));
        $safe->code = $origin->getCode(); // daran erkennt Laravel einen Deadlock
        $safe->file = $e->getFile();
        $safe->line = $e->getLine();
        foreach (array_slice($e->getTrace(), 0, self::MAX_FRAMES) as $frame) {
            $safe->frames[] = sprintf('%s:%s %s', $frame['file'] ?? '?', $frame['line'] ?? '?', $frame['function']);
        }

        return $safe;
    }

    /** Die Meldung einer Ausnahme; stammt der Text von der Datenbank, nur Klasse, SQLSTATE und Nummer. */
    public static function messageOf(\Throwable $e): string
    {
        for ($cause = $e; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof \PDOException && $cause->getMessage() !== '' && str_contains($e->getMessage(), $cause->getMessage())) {
                return self::of($e)->getMessage();
            }
        }

        return $e->getMessage();
    }

    /**
     * Laravel schreibt das zur Meldung ins Log: der Weg zum Fehler, ohne Argumente.
     *
     * @return array{trace: list<string>}
     */
    public function context(): array
    {
        return ['trace' => $this->frames];
    }

    private static function origin(\Throwable $e): ?\PDOException
    {
        for ($cause = $e; $cause !== null; $cause = $cause->getPrevious()) {
            if ($cause instanceof \PDOException) {
                return $cause;
            }
        }

        return null;
    }

    private static function describe(\PDOException $e): string
    {
        $info = $e->errorInfo ?? [];
        $code = $e->getCode();
        $state = $info[0] ?? $code;
        $number = $info[1] ?? (is_int($code) && $code !== 0 ? $code : null);
        $parts = [get_debug_type($e)];
        if (is_string($state) && preg_match('/^[0-9A-Z]{5}$/D', $state) === 1) {
            $parts[] = "SQLSTATE {$state}";
        }
        if (is_int($number)) {
            $parts[] = "Fehler {$number}";
        }

        return 'Datenbankfehler (' . implode(', ', $parts) . ')';
    }
}
