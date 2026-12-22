<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Exception;

use Illuminate\Database\QueryException;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\DatabaseFailure;

/** Datenbankfehler für Log und Verlauf: Klasse, SQLSTATE und Nummer, nie die Meldung. */
final class DatabaseFailureTest extends TestCase
{
    public function testNeitherTheQueryNorTheMessageOfTheDriverRemains(): void
    {
        $e = self::queryException();
        $safe = DatabaseFailure::of($e);

        self::assertInstanceOf(DatabaseFailure::class, $safe);
        self::assertSame('Datenbankfehler (' . QueryException::class . ', SQLSTATE 23000, Fehler 1062)', $safe->getMessage());
        self::assertSame($safe->getMessage(), DatabaseFailure::messageOf($e));
        self::assertNull($safe->getPrevious());
        self::assertNull($safe->errorInfo);
        self::assertSame([$e->getCode(), $e->getFile(), $e->getLine()], [$safe->getCode(), $safe->getFile(), $safe->getLine()]);
        self::assertStringContainsString('queryException', $safe->context()['trace'][0]);
        self::assertStringNotContainsString('GEHEIM', $safe . json_encode($safe->context()));
        self::assertSame($safe, DatabaseFailure::of($safe));
    }

    public function testAWrappedErrorIsReplacedAsAWhole(): void
    {
        $wrapped = new \LogicException('Speichern: ' . self::queryException()->getMessage(), 0, self::queryException());

        self::assertStringEndsWith(', gemeldet als LogicException', DatabaseFailure::of($wrapped)->getMessage());
        self::assertStringNotContainsString('GEHEIM', DatabaseFailure::messageOf($wrapped));
    }

    public function testOwnMessagesAndOtherErrorsStay(): void
    {
        $own = new \LogicException('Nicht gespeichert.', 0, self::queryException());
        self::assertSame('Nicht gespeichert.', DatabaseFailure::messageOf($own));

        $other = new \RuntimeException('anders');
        self::assertSame($other, DatabaseFailure::of($other));
        self::assertSame('anders', DatabaseFailure::messageOf($other));
    }

    public function testAnErrorWithoutDetails(): void
    {
        self::assertSame('Datenbankfehler (PDOException)', DatabaseFailure::messageOf(new \PDOException('GEHEIM')));
        self::assertSame('Datenbankfehler (PDOException, Fehler 2002)', DatabaseFailure::messageOf(new \PDOException('GEHEIM', 2002)));
    }

    private static function queryException(): QueryException
    {
        $cause = new \PDOException("Duplicate entry 'GEHEIM@x' for key 'mail'");
        $cause->errorInfo = ['23000', 1062, $cause->getMessage()];

        return new QueryException('app', 'insert into a values (?)', ['GEHEIM'], $cause);
    }
}
