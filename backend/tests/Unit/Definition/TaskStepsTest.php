<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Definition;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStructure;
use WorkflowEngine\Definition\ValidationCode;
use WorkflowEngine\Definition\ValidationError;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/** Prüfung und Form der Schrittart `tasks` (#107, ADR 26). */
final class TaskStepsTest extends TestCase
{
    public function testTheFormSurvivesParsing(): void
    {
        $definition = DefinitionParser::fromArray(TaskDefinitions::eintritt());
        new EngineHarness()->validator->validate($definition);

        self::assertSame([
            ['key' => 'konto', 'title' => 'Konto anlegen', 'role' => 'it', 'dueDays' => 3],
            ['key' => 'schluessel', 'title' => 'Schlüssel ausgeben', 'role' => 'empfang'],
            ['key' => 'laptop', 'title' => 'Laptop bestellen', 'role' => 'it', 'dueDays' => 1],
        ], $definition->step('vorbereiten')->toArray()['tasks']);
        self::assertSame('tasks', DefinitionStructure::of($definition)['steps'][0]['kind']);
    }

    /** Ein Ablauf darf nur aus Aufgaben bestehen: nach der letzten ist er zu Ende. */
    public function testATaskStepMayStandAlone(): void
    {
        $raw = ['id' => 'x', 'name' => 'X', 'startStep' => 'a', 'steps' => ['a' => ['type' => 'tasks', 'tasks' => [['key' => 'k', 'title' => 'T', 'role' => 'it']]]]];
        new EngineHarness()->validator->validate(DefinitionParser::fromArray($raw));
        self::assertTrue(DefinitionParser::fromArray($raw)->step('a')->isTasks());
    }

    /**
     * @return iterable<string, array{array<string, mixed>, string}>
     */
    public static function invalid(): iterable
    {
        $task = ['key' => 'k', 'title' => 'Titel', 'role' => 'it'];
        yield 'keine Aufgaben' => [['tasks' => []], 'es braucht 1 bis 50 Aufgaben.'];
        yield 'zu viele' => [['tasks' => array_map(static fn (int $i): array => ['key' => "k{$i}"] + $task, range(1, 51))], 'es braucht 1 bis 50 Aufgaben.'];
        yield 'Schlüssel fehlt' => [['tasks' => [['key' => ' '] + $task]], 'Aufgabe «Titel»: der Schlüssel fehlt.'];
        yield 'Schlüssel doppelt' => [['tasks' => [$task, $task]], "der Schlüssel 'k' kommt mehrfach vor."];
        yield 'Schlüssel zu lang' => [['tasks' => [['key' => str_repeat('k', 65)] + $task]], 'der Schlüssel darf höchstens 64 Zeichen haben.'];
        yield 'Titel fehlt' => [['tasks' => [['key' => 'k', 'role' => 'it']]], 'Aufgabe 1: der Titel fehlt.'];
        yield 'Titel zu lang' => [['tasks' => [['title' => str_repeat('t', 256)] + $task]], 'der Titel darf höchstens 255 Zeichen haben.'];
        yield 'Titel mit Platzhalter' => [['tasks' => [['title' => 'Für {{ name }}'] + $task]], 'der Titel ist fester Text'];
        yield 'Rolle fehlt' => [['tasks' => [['role' => ''] + $task]], 'die Rolle fehlt.'];
        yield 'Rolle zu lang' => [['tasks' => [['role' => str_repeat('r', 65)] + $task]], 'die Rolle darf höchstens 64 Zeichen haben.'];
        yield 'Frist' => [['tasks' => [['dueDays' => 366] + $task]], 'die Frist muss 0 bis 365 Tage sein.'];
        yield 'Frist negativ' => [['tasks' => [['dueDays' => -1] + $task]], 'die Frist muss 0 bis 365 Tage sein.'];
        yield 'Aktion' => [['action' => 'send_email', 'config' => ['to' => 'a@example.org', 'subject' => 's', 'body' => 'b']], 'hat keine Aktion'];
        yield 'Ereignis' => [['transitions' => [['to' => 'ende', 'event' => 'weiter']]], 'hat kein Ereignis'];
    }

    /**
     * @param array<string, mixed> $step
     */
    #[DataProvider('invalid')]
    public function testMistakesAreReportedAtTheStep(array $step, string $message): void
    {
        try {
            new EngineHarness()->validator->validate(DefinitionParser::fromArray(TaskDefinitions::eintritt(step: $step)));
            self::fail('Nicht gemeldet.');
        } catch (InvalidDefinitionException $e) {
            $errors = array_values(array_filter($e->report()->errors ?? [], static fn (ValidationError $x): bool => $x->code === ValidationCode::TasksInvalid));
            self::assertCount(1, $errors);
            self::assertStringContainsString($message, $errors[0]->message);
            self::assertSame('vorbereiten', $errors[0]->step);
        }
    }

    /**
     * @return iterable<string, array{mixed}>
     */
    public static function malformed(): iterable
    {
        yield 'keine Liste' => ['x'];
        yield 'Objekt statt Liste' => [['a' => []]];
        yield 'Eintrag kein Objekt' => [['x']];
        yield 'Schlüssel kein Text' => [[['key' => 1]]];
        yield 'Frist kein Ganzes' => [[['key' => 'k', 'dueDays' => '3']]];
    }

    #[DataProvider('malformed')]
    public function testMalformedTasksAreRefused(mixed $tasks): void
    {
        $this->expectException(InvalidDefinitionException::class);
        DefinitionParser::fromArray(TaskDefinitions::eintritt(step: ['tasks' => $tasks]));
    }
}
