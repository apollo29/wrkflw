<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Tests\Support\CoreApiHarness;
use WorkflowEngine\Tests\Support\TaskDefinitions;

/** Aufgaben über die REST-API (#107, ADR 26). */
final class TaskApiTest extends TestCase
{
    private CoreApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
        $this->api->h->define(TaskDefinitions::eintritt());
    }

    public function testTheListShowsTheOwnRolesWithTheProgress(): void
    {
        $id = $this->started();
        $this->started();
        $this->ok('POST /tasks/{id}/complete', ['id' => '2'], user: 'eva');

        $list = $this->ok('GET /tasks', user: 'ida');
        self::assertSame(4, $list['total']);
        self::assertSame(['laptop', 'laptop', 'konto', 'konto'], self::column($list, 'key'), 'älteste Frist zuerst');
        self::assertSame([1, 0, 1, 0], self::column($list, 'done'));
        self::assertIsArray($list['tasks']);
        self::assertIsArray($list['tasks'][0]);
        self::assertSame(
            ['id', 'instanceId', 'step', 'key', 'title', 'role', 'openedAt', 'dueAt', 'overdue', 'definitionId', 'definitionName', 'subjectType', 'subjectId', 'done', 'total'],
            array_keys($list['tasks'][0]),
        );
        self::assertSame($id, $list['tasks'][0]['instanceId']);
        self::assertSame([3], self::column($this->ok('GET /tasks', user: 'ida', query: ['limit' => '1']), 'id'));
        self::assertSame(['tasks' => [], 'total' => 0], $this->ok('GET /tasks', user: 'admin'), 'Admin allein ist keine Rolle');

        $this->api->h->clock->advance('+2 days');
        self::assertSame([true, true, false, false], self::column($this->ok('GET /tasks', user: 'ida'), 'overdue'));
    }

    public function testCompletingAll(): void
    {
        $id = $this->started();
        self::assertSame(['id' => $id, 'status' => 'waiting_event', 'currentStep' => 'vorbereiten'], $this->ok('POST /tasks/{id}/complete', ['id' => '1'], user: 'ida'));
        self::assertSame(200, $this->code('POST /tasks/{id}/complete', ['id' => '1'], 'ida'), 'Doppelklick');
        self::assertSame(409, $this->code('POST /tasks/{id}/complete', ['id' => '1'], 'ivo'));
        $this->ok('POST /tasks/{id}/complete', ['id' => '2'], user: 'eva');
        self::assertSame('completed', $this->ok('POST /tasks/{id}/complete', ['id' => '3'], user: 'ivo')['status']);
        self::assertArrayNotHasKey('tasks', $this->ok('GET /instances/{id}/current-step', ['id' => $id]));
    }

    /** Ohne Rolle wie bei einer unbekannten ID, auch mit unlesbarem Body; Admins erfahren den Grund. */
    public function testWithoutTheRoleTheTaskIsUnknown(): void
    {
        $this->started();
        foreach ([[], ['comment' => 5]] as $body) {
            $foreign = $this->error('POST /tasks/{id}/complete', ['id' => '1'], $body, 'eva');
            $unknown = $this->error('POST /tasks/{id}/complete', ['id' => '99'], $body, 'eva');
            self::assertSame([404, $unknown->code, str_replace('99', '1', $unknown->message)], [$foreign->status, $foreign->code, $foreign->message]);
            $admin = $this->error('POST /tasks/{id}/complete', ['id' => '1'], $body);
            self::assertSame([403, 'task_denied'], [$admin->status, $admin->code]);
            if ($body !== []) {
                self::assertSame(422, $this->error('POST /tasks/{id}/complete', ['id' => '1'], $body, 'ida')->status);
            }
        }
        self::assertTrue($this->api->h->tasks->findTask(1)?->isOpen());

        $this->api->h->supervisors->ids = ['u-1'];
        self::assertSame(200, $this->code('POST /tasks/{id}/complete', ['id' => '1'], 'admin'));
    }

    public function testPersonAndCommentAreForAdminsOnly(): void
    {
        $id = $this->started();
        $this->ok('POST /tasks/{id}/complete', ['id' => '1'], ['comment' => 'Geheim'], 'ida');

        $admin = $this->ok('GET /instances/{id}/tasks', ['id' => $id]);
        self::assertSame([1, 3], [$admin['done'], $admin['total']]);
        self::assertSame(['Geheim', null, null], self::column($admin, 'comment'));
        self::assertSame([['id' => 'ida', 'name' => 'Ida'], null, null], self::column($admin, 'doneBy'));
        self::assertSame([false, false, false], self::column($admin, 'canComplete'));

        $ida = $this->ok('GET /instances/{id}/tasks', ['id' => $id], user: 'ida');
        self::assertSame([false, false, true], self::column($ida, 'canComplete'));
        self::assertStringNotContainsString('Geheim', json_encode($ida, JSON_THROW_ON_ERROR));
        self::assertStringNotContainsString('doneBy', json_encode($ida, JSON_THROW_ON_ERROR));

        foreach (['fin', 'user'] as $stranger) {
            self::assertSame(404, $this->code('GET /instances/{id}/tasks', ['id' => $id], $stranger));
        }

        $guard = static fn (): bool => true; // der Host gibt den Verlauf frei
        $history = json_encode($this->ok('GET /instances/{id}/history', ['id' => $id], user: 'ivo', guard: $guard), JSON_THROW_ON_ERROR);
        self::assertStringContainsString('task_done', $history);
        self::assertStringNotContainsString('Geheim', $history);
        self::assertStringNotContainsString('ida', $history);
        self::assertStringContainsString('"actorName":"Ida","comment":"Geheim"', json_encode($this->ok('GET /instances/{id}/history', ['id' => $id]), JSON_THROW_ON_ERROR));
    }

    /** Wer eingereicht hat, sieht den Stand, aber keine Personen. */
    public function testTheSubmitterSeesTheTasks(): void
    {
        $form = ['type' => 'interactive', 'transitions' => [['to' => 'vorbereiten', 'event' => 'weiter']]];
        $this->api->h->define(['id' => 'antrag', 'startStep' => 'formular'] + TaskDefinitions::eintritt(['ende' => [], 'formular' => $form]));
        $id = $this->ok('POST /workflows/{def}/instances', ['def' => 'antrag'], user: 'max')['id'];
        self::assertIsString($id);
        self::assertSame(404, $this->code('GET /instances/{id}/tasks', ['id' => $id], 'max'));
        $this->ok('POST /instances/{id}/events', ['id' => $id], ['event' => 'weiter'], 'max');
        self::assertSame([false, false, false], self::column($this->ok('GET /instances/{id}/tasks', ['id' => $id], user: 'max'), 'canComplete'));
    }

    public function testStepAndListShowTheProgress(): void
    {
        $id = $this->started();
        $this->ok('POST /tasks/{id}/complete', ['id' => '1'], user: 'ida');

        $step = $this->ok('GET /instances/{id}/current-step', ['id' => $id]);
        self::assertSame(['tasks', false, [], ['done' => 1, 'total' => 3]], [$step['type'], $step['interactive'], $step['events'], $step['tasks']]);
        $row = $this->ok('GET /instances')['instances'];
        self::assertIsArray($row);
        self::assertIsArray($row[0]);
        self::assertSame(['done' => 1, 'total' => 3], $row[0]['tasks']);
        $this->ok('POST /instances/{id}/cancel', ['id' => $id]);
        self::assertStringNotContainsString('"tasks"', json_encode($this->ok('GET /instances'), JSON_THROW_ON_ERROR));
    }

    public function testWithoutAGateTheRoutesAreMissing(): void
    {
        $this->api = new CoreApiHarness(withTasks: false);
        self::assertSame(404, $this->code('GET /tasks', [], 'admin'));
        self::assertFalse($this->ok('GET /capabilities')['tasks']);
    }

    /**
     * @param array<mixed> $list
     *
     * @return list<mixed>
     */
    private static function column(array $list, string $key): array
    {
        self::assertIsArray($list['tasks']);

        return array_map(static function (mixed $row) use ($key): mixed {
            self::assertIsArray($row);
            self::assertArrayHasKey($key, $row);

            return $row[$key];
        }, array_values($list['tasks']));
    }

    private function started(): string
    {
        $id = $this->ok('POST /workflows/{def}/instances', ['def' => 'eintritt'], user: 'max')['id'];
        self::assertIsString($id);

        return $id;
    }

    /**
     * @param array<string, string> $args
     */
    private function code(string $route, array $args, string $user): int
    {
        return $this->api->handle($route, $args, [], $user)->status;
    }

    /**
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     * @param array<string, mixed>  $query
     *
     * @return array<mixed>
     */
    private function ok(string $route, array $args = [], array $body = [], string $user = 'admin', array $query = [], ?\Closure $guard = null): array
    {
        $out = $this->api->handle($route, $args, $body, $user, $query, guard: $guard);
        self::assertInstanceOf(ApiResult::class, $out, $out instanceof ApiError ? "{$out->code}: {$out->message}" : '');
        $data = json_decode(json_encode($out->payload, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    /**
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     */
    private function error(string $route, array $args, array $body = [], string $user = 'admin'): ApiError
    {
        $out = $this->api->handle($route, $args, $body, $user);
        self::assertInstanceOf(ApiError::class, $out);

        return $out;
    }
}
