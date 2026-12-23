<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Approval;

use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Definition\ApprovalChain;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStructure;
use WorkflowEngine\Definition\DefinitionValidator;
use WorkflowEngine\Definition\FormWithApproval;
use WorkflowEngine\Definition\StepType;
use WorkflowEngine\Definition\ValidationCode;
use WorkflowEngine\Exception\InvalidDefinitionException;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;

/** Schritttyp «Freigabe» in Parser und Validator (#50, ADR 18). */
final class ApprovalDefinitionTest extends TestCase
{
    private const array FORM = [
        'type' => 'interactive',
        'ui' => ['fields' => [['name' => 'x', 'type' => 'text']]],
        'transitions' => [['to' => 'freigabe1', 'event' => 'weiter']],
    ];

    public function testParsesAndSerializesAnApprovalStep(): void
    {
        $definition = DefinitionParser::fromArray(ApprovalDefinitions::spesen());
        $step = $definition->step('freigabe1');

        self::assertSame(StepType::Approval, $step->type);
        self::assertTrue($step->isApproval());
        self::assertSame('leitung', $step->role);
        self::assertSame(7, $step->dueDays);
        self::assertEquals($definition, DefinitionParser::fromArray($definition->toArray()));
        self::assertSame('approval', DefinitionStructure::of($definition)['steps'][1]['kind']);
        self::assertSame(['freigabe1' => 1, 'freigabe2' => 2], ApprovalChain::levels($definition));
    }

    public function testRoleOfOtherStepsIsIgnoredAsBefore(): void
    {
        $step = DefinitionParser::fromArray(['id' => 'a', 'startStep' => 's', 'steps' => ['s' => ['role' => 5, 'dueDays' => 'x']]])->step('s');

        self::assertNull($step->role);
        self::assertNull($step->dueDays);
    }

    /**
     * @param array<string, mixed> $step
     */
    #[DataProvider('malformed')]
    public function testRejectsMalformedValues(array $step): void
    {
        $this->expectException(InvalidDefinitionException::class);
        DefinitionParser::fromArray(['id' => 'a', 'startStep' => 's', 'steps' => ['s' => ['type' => 'approval'] + $step]]);
    }

    /**
     * @return iterable<string, array{array<string, mixed>}>
     */
    public static function malformed(): iterable
    {
        yield 'Rolle ist kein Text' => [['role' => 5]];
        yield 'Frist ist keine Zahl' => [['role' => 'leitung', 'dueDays' => '7']];
    }

    public function testTheCoachAdminFlowIsValid(): void
    {
        self::assertSame([], $this->errors(ApprovalDefinitions::spesen()));
    }

    public function testAnApprovalMayBeTheLastStepAndStepsMayStandBeforeIt(): void
    {
        self::assertSame([], $this->errors(['id' => 'a', 'startStep' => 'formular', 'steps' => [
            'formular' => ['transitions' => [['to' => 'zwischen', 'event' => 'weiter']]] + self::FORM,
            'zwischen' => ['transitions' => [['to' => 'freigabe1']]],
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung'],
        ]]));
    }

    public function testBranchesCountTheirLevelsSeparately(): void
    {
        self::assertSame([], $this->errors(['id' => 'a', 'startStep' => 'formular', 'steps' => [
            'formular' => ['transitions' => [['to' => 'weiche', 'event' => 'weiter']]] + self::FORM,
            'weiche' => ['transitions' => [['to' => 'gross1', 'when' => "context['x'] == 'gross'"], ['to' => 'klein']]],
            'gross1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'gross2']]],
            'gross2' => ['type' => 'approval', 'role' => 'finanzen'],
            'klein' => ['type' => 'approval', 'role' => 'leitung'],
        ]]));
    }

    /**
     * @param array<string, array<string, mixed>|null> $steps
     */
    #[DataProvider('invalid')]
    public function testReportsViolations(array $steps, string $step, string $message): void
    {
        $report = (new DefinitionValidator())->check(DefinitionParser::fromArray(ApprovalDefinitions::spesenWith($steps)));
        $found = [];
        foreach ($report->errors as $error) {
            if ($error->code === ValidationCode::ApprovalInvalid) {
                $found[] = "{$error->step}: {$error->message}";
            }
        }

        self::assertCount(1, $found, implode("\n", $found));
        self::assertStringStartsWith("{$step}: ", $found[0]);
        self::assertStringContainsString($message, $found[0]);
    }

    /**
     * @return iterable<string, array{array<string, array<string, mixed>|null>, string, string}>
     */
    public static function invalid(): iterable
    {
        $second = ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail']]];
        yield 'ohne Rolle' => [['freigabe2' => ['role' => null] + $second], 'freigabe2', 'braucht eine Rolle'];
        yield 'leere Rolle' => [['freigabe2' => ['role' => '  '] + $second], 'freigabe2', 'braucht eine Rolle'];
        yield 'Rolle zu lang' => [['freigabe2' => ['role' => str_repeat('r', 65)] + $second], 'freigabe2', 'höchstens 64 Zeichen'];
        yield 'dieselbe Rolle' => [['freigabe2' => ['role' => 'leitung'] + $second], 'freigabe2', 'andere Rolle'];
        yield 'mit Aktion' => [['freigabe2' => ['action' => 'send_email'] + $second], 'freigabe2', 'keine Aktion'];
        yield 'mit Ereignis' => [['freigabe2' => ['transitions' => [['to' => 'mail'], ['to' => 'mail', 'event' => 'ok']]] + $second], 'freigabe2', 'nur das Ereignis «reject»'];
        yield 'nach der Ablehnung zurück zum Formular' => [['freigabe2' => ['transitions' => [['to' => 'mail'], ['to' => 'formular', 'event' => 'reject']]] + $second], 'freigabe2', 'nach einer Ablehnung darf keine Freigabe mehr folgen'];
        yield 'nach der Ablehnung eine andere Freigabe' => [[
            'freigabe2' => ['transitions' => [['to' => 'mail'], ['to' => 'freigabe3', 'event' => 'reject']]] + $second,
            'freigabe3' => ['type' => 'approval', 'role' => 'vorstand', 'transitions' => [['to' => 'mail']]],
        ], 'freigabe2', 'nach einer Ablehnung darf keine Freigabe mehr folgen'];
        yield 'eigenes Feld «rejection»' => [[
            'freigabe2' => ['transitions' => [['to' => 'mail'], ['to' => 'notiz', 'event' => 'reject']]] + $second,
            'notiz' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'rejection', 'type' => 'text']]], 'transitions' => [['to' => 'mail', 'event' => 'weiter']]],
        ], 'notiz', "'rejection'"];
        yield 'negative Frist' => [['freigabe2' => ['dueDays' => -1] + $second], 'freigabe2', '0 bis 365'];
        yield 'dritte Stufe' => [[
            'freigabe2' => ['transitions' => [['to' => 'freigabe3']]] + $second,
            'freigabe3' => ['type' => 'approval', 'role' => 'vorstand', 'transitions' => [['to' => 'mail']]],
        ], 'freigabe3', 'höchstens 2'];
        yield 'Stufe 2 nicht direkt nach Stufe 1' => [[
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'dazwischen']]],
            'dazwischen' => ['transitions' => [['to' => 'freigabe2']]],
        ], 'freigabe2', 'direkt auf die vorangehende'];
        yield 'Schleife nach der Freigabe zurück zum Formular' => [[
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung', 'transitions' => [['to' => 'formular', 'when' => "context['x'] == 1"], ['to' => 'mail']]],
            'freigabe2' => null,
        ], 'freigabe1', 'direkt auf die vorangehende'];
        yield 'Kreis aus Freigaben' => [['freigabe2' => ['transitions' => [['to' => 'freigabe1'], ['to' => 'mail']]] + $second], 'freigabe1', 'im Kreis'];
        yield 'ohne Formular davor' => [['formular' => ['ui' => []] + self::FORM], 'freigabe1', 'Formularschritt'];
    }

    public function testTheFormMustPrecedeOnEveryPath(): void
    {
        $errors = $this->errors(['id' => 'a', 'startStep' => 'weiche', 'steps' => [
            'weiche' => ['transitions' => [['to' => 'formular', 'when' => "context['a'] == 1"], ['to' => 'freigabe1']]],
            'formular' => self::FORM,
            'freigabe1' => ['type' => 'approval', 'role' => 'leitung'],
        ]]);

        self::assertCount(1, $errors);
        self::assertStringContainsString('Formularschritt', $errors[0]);
    }

    public function testARejectionMayHaveItsOwnPath(): void
    {
        $definition = DefinitionParser::fromArray(ApprovalDefinitions::mitAbsage());

        self::assertSame([], $this->errors(ApprovalDefinitions::mitAbsage()));
        self::assertSame(['freigabe1' => 1, 'freigabe2' => 2], ApprovalChain::levels($definition));
        self::assertTrue($definition->step('freigabe1')->continuesAfterRejection());
        self::assertFalse(DefinitionParser::fromArray(ApprovalDefinitions::spesen())->step('freigabe1')->continuesAfterRejection());
        self::assertEquals($definition, DefinitionParser::fromArray($definition->toArray()));
    }

    /** Freigeben schliesst dann ab. */
    public function testAnApprovalMayHaveOnlyAPathForRejection(): void
    {
        self::assertSame([], $this->errors(ApprovalDefinitions::spesenWith([
            'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail', 'event' => 'reject']]],
        ])));
    }

    /** Aufgaben-Schritte und Formulare gehen auf dem Weg nach der Ablehnung, Freigaben nicht. */
    public function testThePathAfterARejectionMayHoldTasksAndForms(): void
    {
        self::assertSame([], $this->errors(ApprovalDefinitions::spesenWith([
            'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail'], ['to' => 'klaeren', 'event' => 'reject']]],
            'klaeren' => ['type' => 'tasks', 'tasks' => [['key' => 'a', 'title' => 'Anrufen', 'role' => 'it']], 'transitions' => [['to' => 'notiz']]],
            'notiz' => ['type' => 'interactive', 'ui' => ['fields' => [['name' => 'notiz', 'type' => 'text']]], 'transitions' => [['to' => 'ende', 'event' => 'weiter']]],
        ])));
    }

    public function testAnUnknownTargetAfterARejectionIsReported(): void
    {
        $errors = $this->errors(ApprovalDefinitions::spesenWith([
            'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'mail'], ['to' => 'gibtsnicht', 'event' => 'reject']]],
        ]));

        self::assertCount(1, $errors);
        self::assertStringContainsString("'gibtsnicht'", $errors[0]);
    }

    public function testTheLimitIsConfigurable(): void
    {
        $three = ApprovalDefinitions::spesenWith([
            'freigabe2' => ['type' => 'approval', 'role' => 'finanzen', 'transitions' => [['to' => 'freigabe3']]],
            'freigabe3' => ['type' => 'approval', 'role' => 'vorstand', 'transitions' => [['to' => 'mail']]],
        ]);

        self::assertSame([], $this->errors($three, 3));
        self::assertCount(1, $this->errors(ApprovalDefinitions::spesen(), 1));
        // 0 schaltet Freigaben aus: jeder Freigabeschritt ist ein Fehler.
        $off = $this->errors(ApprovalDefinitions::spesen(), 0);
        self::assertCount(2, $off);
        self::assertStringContainsString('nicht eingeschaltet', $off[0]);
    }

    public function testThePatternFormWithApprovalBuildsAValidDefinition(): void
    {
        $fields = [['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number']];
        $after = ['buchen' => ['action' => 'write_data', 'config' => ['model' => 'antrag']]];

        $one = FormWithApproval::definition('a', 'Antrag', $fields, ['leitung']);
        self::assertSame([], $this->errors($one));
        self::assertSame(['formular', 'freigabe_1', 'ende'], array_keys(DefinitionParser::fromArray($one)->steps));

        $two = DefinitionParser::fromArray(FormWithApproval::definition('a', 'Antrag', $fields, ['leitung', 'finanzen'], $after, 5));
        self::assertTrue((new DefinitionValidator())->check($two)->isValid());
        self::assertSame(['formular', 'freigabe_1', 'freigabe_2', 'buchen', 'ende'], array_keys($two->steps));
        self::assertSame('buchen', $two->step('freigabe_2')->transitions[0]->to);
        self::assertSame(5, $two->step('freigabe_1')->dueDays);
    }

    public function testThePatternTakesStepsAfterARejection(): void
    {
        $fields = [['name' => 'betrag', 'label' => 'Betrag', 'type' => 'number']];
        $mail = ['action' => 'send_email'];

        $array = FormWithApproval::definition('a', 'Antrag', $fields, ['leitung', 'finanzen'], ['buchen' => $mail], afterRejection: ['absage' => $mail, 'ablegen' => $mail]);
        self::assertSame([], $this->errors($array));
        $definition = DefinitionParser::fromArray($array);
        foreach (['freigabe_1' => 'freigabe_2', 'freigabe_2' => 'buchen'] as $step => $next) {
            self::assertSame([[$next, null], ['absage', 'reject']], array_map(static fn ($t): array => [$t->to, $t->event], $definition->step($step)->transitions));
        }
        self::assertSame(['ablegen', 'ende'], [$definition->step('absage')->transitions[0]->to, $definition->step('ablegen')->transitions[0]->to]);

        $this->expectException(\InvalidArgumentException::class);
        FormWithApproval::definition('a', 'Antrag', $fields, ['leitung'], ['mail' => $mail], afterRejection: ['mail' => $mail]);
    }

    public function testThePatternNeedsARole(): void
    {
        $this->expectException(\InvalidArgumentException::class);
        FormWithApproval::definition('a', 'Antrag', [], []);
    }

    /**
     * @param array<string, mixed> $definition
     *
     * @return list<string>
     */
    private function errors(array $definition, int $maxLevels = DefinitionValidator::DEFAULT_APPROVAL_LEVELS): array
    {
        return (new DefinitionValidator(maxApprovalLevels: $maxLevels))->check(DefinitionParser::fromArray($definition))->messages();
    }
}
