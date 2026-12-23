<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use Opis\JsonSchema\Errors\ErrorFormatter;
use Opis\JsonSchema\Validator;
use PHPUnit\Framework\Attributes\DataProvider;
use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Approval\Approval;
use WorkflowEngine\Approval\ApprovalDenial;
use WorkflowEngine\Approval\ApprovalState;
use WorkflowEngine\Definition\FormWithApproval;
use WorkflowEngine\Definition\StepType;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskState;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\CoreApiHarness;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/**
 * Vertrag der Schritt-UI (#45, ADR 19): Was die Anwendungsschicht ausgibt, passt zu
 * `docs/schema/step-ui.v1.json`. Darauf bauen die Oberflächen, auch eigene der Host-Apps.
 */
final class StepUiContractTest extends TestCase
{
    private const string URN = 'urn:apollo29:wrkflw:step-ui:1';

    private CoreApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
        $this->api->h->define(ApprovalDefinitions::spesen());
    }

    public function testAnOpenFormAndAnEvent(): void
    {
        $id = $this->start();
        $step = $this->send('GET /instances/{id}/current-step', ['id' => $id]);
        self::assertValid('currentStep', $step);
        self::assertTrue($step->interactive ?? null);

        $event = ['event' => 'einreichen', 'payload' => ['betrag' => 120]];
        self::assertValid('eventRequest', self::json($event));
        self::assertValid('eventRequest', self::json(['event' => 'einreichen', 'payload' => new \stdClass()]));
        $this->send('POST /instances/{id}/events', ['id' => $id], $event, 'max');
    }

    public function testARejectedInput(): void
    {
        $rejected = $this->send('POST /instances/{id}/events', ['id' => $this->start()], ['event' => 'einreichen'], 'max');

        self::assertValid('inputRejected', $rejected);
        self::assertStringContainsString('"betrag":["Bitte ausf', self::text($rejected));
    }

    public function testAnApprovalFromListToDecision(): void
    {
        $id = $this->submitted();

        $waiting = $this->send('GET /instances/{id}/current-step', ['id' => $id]);
        self::assertValid('currentStep', $waiting);
        self::assertStringContainsString('"approval":{"id":1', self::text($waiting));

        $list = $this->send('GET /approvals', user: 'lea');
        self::assertValid('approvalList', $list);
        self::assertSame(1, $list->total ?? null);

        // Offen, gesperrt (selbst eingereicht) und entschieden, mit früherem Entscheid.
        self::assertValid('approval', $this->send('GET /approvals/{id}', ['id' => '1'], user: 'lea'));
        self::assertValid('approval', $this->send('GET /approvals/{id}', ['id' => '1'], user: 'admin'));
        $decision = ['comment' => 'Passt'];
        self::assertValid('decisionRequest', self::json($decision));
        $this->send('POST /approvals/{id}/approve', ['id' => '1'], $decision, 'lea');
        self::assertValid('approval', $this->send('GET /approvals/{id}', ['id' => '1'], user: 'lea'));
        $second = $this->send('GET /approvals/{id}', ['id' => '2'], user: 'fin');
        self::assertValid('approval', $second);
        self::assertStringContainsString('"comment":"Passt"', self::text($second));

        $this->send('POST /approvals/{id}/reject', ['id' => '2'], user: 'fin');
        $finished = $this->send('GET /instances/{id}/current-step', ['id' => $id]);
        self::assertValid('currentStep', $finished);
        self::assertSame('rejected', $finished->status ?? null);
    }

    public function testDefinitionsOfTheDemoAndThePatternAreValid(): void
    {
        $demo = json_decode((string) file_get_contents(dirname(__DIR__, 3) . '/demo/data/definitions.json'), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($demo);
        $pattern = FormWithApproval::definition('x', 'X', [['name' => 'a', 'label' => 'A', 'type' => 'text']], ['leitung']);

        $checked = 0;
        foreach (self::uis([$demo, $pattern, ApprovalDefinitions::spesen()]) as $ui) {
            self::assertValid('', self::json($ui));
            ++$checked;
        }
        self::assertGreaterThan(8, $checked);
    }

    /** PHP gibt leere Objekte und Schlüssel 0, 1, … als Liste aus; der Vertrag lässt beides zu. */
    public function testOptionsAndEventLabelsSurviveTheApi(): void
    {
        $this->api->h->define(ApprovalDefinitions::spesenWith(['formular' => [
            'type' => 'interactive',
            'ui' => [
                'eventLabels' => json_decode('{}', true),
                'fields' => [['name' => 'betrag'], ['name' => 'art', 'type' => 'display', 'options' => json_decode('{"0": "Nein", "1": "Ja"}', true)]],
            ],
            'transitions' => [['to' => 'freigabe1', 'event' => 'weiter']],
        ]]), 2);
        $step = $this->send('GET /instances/{id}/current-step', ['id' => $this->start()]);

        self::assertStringContainsString('"eventLabels":[]', self::text($step));
        self::assertStringContainsString('"options":["Nein","Ja"]', self::text($step));
        self::assertValid('currentStep', $step);
    }

    public function testTheExamplesInTheSchemaAreValid(): void
    {
        $examples = self::schema()->examples ?? null;
        self::assertIsArray($examples);
        self::assertNotSame([], $examples);
        foreach ($examples as $example) {
            self::assertInstanceOf(\stdClass::class, $example);
            self::assertValid('', $example);
        }
    }

    public function testTasks(): void
    {
        $this->api->h->define(TaskDefinitions::eintritt());
        $id = $this->send('POST /workflows/{def}/instances', ['def' => 'eintritt'], user: 'max')->id ?? null;
        self::assertIsString($id);
        self::assertValid('completeTaskRequest', self::json($body = ['comment' => 'ok']));
        $this->send('POST /tasks/{id}/complete', ['id' => '1'], $body, 'ida');

        self::assertValid('currentStep', $this->send('GET /instances/{id}/current-step', ['id' => $id]));
        self::assertValid('taskList', $list = $this->send('GET /tasks', user: 'ida'));
        self::assertSame(1, $list->total ?? null);
        foreach (['ida', 'admin'] as $user) {
            self::assertValid('instanceTasks', $this->send('GET /instances/{id}/tasks', ['id' => $id], user: $user));
        }
    }

    /** Neue Fälle in der Engine gehören auch in den Vertrag. */
    public function testTheValueListsMatchTheEngine(): void
    {
        self::assertSame(array_column(InstanceStatus::cases(), 'value'), self::at('instanceStatus', 'enum'));
        self::assertSame(array_column(StepType::cases(), 'value'), self::at('stepType', 'enum'));
        self::assertSame(array_column(ApprovalState::cases(), 'value'), self::at('approvalDecision', 'properties', 'state', 'enum'));
        self::assertSame([...array_column(ApprovalDenial::cases(), 'value'), 'not_open', null], self::at('approval', 'allOf', 2, 'properties', 'blockedReason', 'enum'));
        self::assertSame(Approval::COMMENT_MAX, self::at('decisionRequest', 'properties', 'comment', 'maxLength'));
        self::assertSame(Task::COMMENT_MAX, self::at('completeTaskRequest', 'properties', 'comment', 'maxLength'));
        self::assertSame(array_column(TaskState::cases(), 'value'), self::at('instanceTasks', 'properties', 'tasks', 'items', 'allOf', 1, 'properties', 'state', 'enum'));
    }

    /**
     * @param array<string, mixed> $data
     */
    #[DataProvider('violations')]
    public function testViolationsAreFound(string $def, array $data): void
    {
        self::assertNotNull(self::errors($def, self::json($data)));
    }

    /**
     * @return iterable<string, array{string, array<string, mixed>}>
     */
    public static function violations(): iterable
    {
        yield 'Feld ohne Namen' => ['', ['fields' => [['label' => 'A']]]];
        yield 'Zahl als einfacher Eintrag in options' => ['', ['fields' => [['name' => 'a', 'options' => [1, 2]]]]];
        yield 'interner Feldname' => ['', ['fields' => [['name' => '__parent']]]];
        yield 'sensitive als Text' => ['', ['fields' => [['name' => 'a', 'sensitive' => 'true']]]];
        yield 'Schritt ohne Knöpfe-Liste' => ['currentStep', ['instanceId' => 'x', 'status' => 'running', 'step' => 'a']];
        yield 'heikles Feld mit Wert' => ['submittedField', ['name' => 'ahv', 'step' => 'f', 'label' => 'AHV', 'type' => 'text', 'hidden' => true, 'value' => '756.1']];
        yield 'zu langer Kommentar' => ['decisionRequest', ['comment' => str_repeat('ä', 2001)]];
    }

    private function start(): string
    {
        $id = $this->send('POST /workflows/{def}/instances', ['def' => 'spesen'], user: 'max')->id ?? null;
        self::assertIsString($id);

        return $id;
    }

    private function submitted(): string
    {
        $id = $this->start();
        $this->send('POST /instances/{id}/events', ['id' => $id], ['event' => 'einreichen', 'payload' => ['betrag' => 120, 'ahv' => '756.1']], 'max');

        return $id;
    }

    /**
     * Die Antwort, wie sie als JSON hinausgeht (auch ein Fehler).
     *
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     */
    private function send(string $route, array $args = [], array $body = [], string $user = 'admin'): \stdClass
    {
        $out = $this->api->handle($route, $args, $body, $user);

        return self::json(($out instanceof ApiError ? $out->toResult() : $out)->payload);
    }

    /**
     * @param array<mixed> $data
     *
     * @return list<array<mixed>> alle Objekte unter einem Schlüssel `ui`
     */
    private static function uis(array $data): array
    {
        $out = [];
        foreach ($data as $key => $value) {
            if (!is_array($value)) {
                continue;
            }
            $key === 'ui' ? $out[] = $value : array_push($out, ...self::uis($value));
        }

        return $out;
    }

    private static function assertValid(string $def, \stdClass $data): void
    {
        self::assertNull($errors = self::errors($def, $data), $def . ': ' . json_encode($errors, JSON_UNESCAPED_UNICODE));
    }

    /**
     * @return array<mixed>|null
     */
    private static function errors(string $def, \stdClass $data): ?array
    {
        $validator = new Validator();
        $validator->resolver()?->registerRaw(self::schema());
        $error = $validator->validate($data, self::URN . ($def === '' ? '' : '#/$defs/' . $def))->error();

        return $error === null ? null : (new ErrorFormatter())->format($error);
    }

    private static function at(string|int ...$path): mixed
    {
        $node = json_decode(self::text(self::schema()), true, 512, JSON_THROW_ON_ERROR);
        foreach (['$defs', ...$path] as $key) {
            self::assertIsArray($node);
            self::assertArrayHasKey($key, $node);
            $node = $node[$key];
        }

        return $node;
    }

    private static function schema(): \stdClass
    {
        $schema = json_decode((string) file_get_contents(dirname(__DIR__, 4) . '/docs/schema/step-ui.v1.json'), false, 512, JSON_THROW_ON_ERROR);
        self::assertInstanceOf(\stdClass::class, $schema);

        return $schema;
    }

    private static function json(mixed $value): \stdClass
    {
        $out = json_decode(self::text($value), false, 512, JSON_THROW_ON_ERROR);
        self::assertInstanceOf(\stdClass::class, $out);

        return $out;
    }

    private static function text(mixed $value): string
    {
        return json_encode($value, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    }
}
