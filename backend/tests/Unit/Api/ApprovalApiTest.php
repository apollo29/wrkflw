<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Api;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Api\ApiError;
use WorkflowEngine\Api\ApiResult;
use WorkflowEngine\Tests\Support\ApprovalDefinitions;
use WorkflowEngine\Tests\Support\CoreApiHarness;

/** Freigaben über die REST-API (#50, ADR 18). */
final class ApprovalApiTest extends TestCase
{
    private CoreApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new CoreApiHarness();
        $this->api->h->define(ApprovalDefinitions::spesen());
    }

    public function testTheListShowsTheOwnRolesWithoutValues(): void
    {
        $first = $this->submitted();
        $this->submitted();

        $list = $this->ok('GET /approvals', user: 'lea');
        self::assertSame(2, $list['total']);
        self::assertIsArray($list['approvals']);
        $item = $list['approvals'][0];
        self::assertIsArray($item);
        self::assertSame(
            ['id', 'instanceId', 'definitionId', 'definitionName', 'step', 'title', 'role', 'level', 'subjectType', 'subjectId', 'requestedAt', 'dueAt', 'overdue'],
            array_keys($item),
        );
        self::assertSame([$first, 'spesen', 'Spesen', 'Freigabe Leitung', 1, false], [$item['instanceId'], $item['definitionId'], $item['definitionName'], $item['title'], $item['level'], $item['overdue']]);
        self::assertStringNotContainsString('betrag', json_encode($list, JSON_THROW_ON_ERROR));

        self::assertCount(1, (array) $this->ok('GET /approvals', user: 'lea', query: ['limit' => '1', 'offset' => '1'])['approvals']);
        self::assertSame(['approvals' => [], 'total' => 0], $this->ok('GET /approvals', user: 'fin'));
        self::assertSame(['approvals' => [], 'total' => 0], $this->ok('GET /approvals', user: 'admin'), 'Admin allein ist keine Rolle');
    }

    public function testAnExpiredDueDateIsMarked(): void
    {
        $this->submitted();
        $this->api->h->clock->advance('+8 days');

        $list = $this->ok('GET /approvals', user: 'lea');
        self::assertIsArray($list['approvals']);
        self::assertIsArray($list['approvals'][0]);
        self::assertTrue($list['approvals'][0]['overdue']);
    }

    public function testTheDetailShowsLabelledValuesAndHidesSensitiveOnes(): void
    {
        $this->submitted();

        $detail = $this->ok('GET /approvals/{id}', ['id' => '1'], user: 'lea');
        self::assertSame([true, null, 'open'], [$detail['canDecide'], $detail['blockedReason'], $detail['state']]);
        self::assertSame([
            ['name' => 'betrag', 'step' => 'formular', 'label' => 'Betrag', 'type' => 'number', 'value' => 120],
            ['name' => 'ahv', 'step' => 'formular', 'label' => 'AHV-Nummer', 'type' => 'text', 'hidden' => true],
        ], $detail['fields']);
        self::assertSame([], $detail['previous']);
        self::assertStringNotContainsString('756.1', json_encode($detail, JSON_THROW_ON_ERROR));
    }

    public function testTheDetailIsForTheRoleAndAdmins(): void
    {
        $this->submitted();

        $denied = $this->error(403, 'GET /approvals/{id}', ['id' => '1'], user: 'fin');
        self::assertSame(['approval_denied', ['reason' => 'role']], [$denied->code, $denied->details]);
        $admin = $this->ok('GET /approvals/{id}', ['id' => '1'], user: 'admin');
        self::assertSame([false, 'role'], [$admin['canDecide'], $admin['blockedReason']]);
        $this->error(404, 'GET /approvals/{id}', ['id' => '99'], user: 'lea');
    }

    public function testTheSubmitterSeesWhyNotAndIsRejected(): void
    {
        $this->submitted('leo');

        self::assertSame('submitter', $this->ok('GET /approvals/{id}', ['id' => '1'], user: 'leo')['blockedReason']);
        foreach (['approve', 'reject'] as $decision) {
            $denied = $this->error(403, "POST /approvals/{id}/{$decision}", ['id' => '1'], user: 'leo');
            self::assertSame(['approval_denied', ['reason' => 'submitter']], [$denied->code, $denied->details]);
        }
    }

    public function testApprovingBothLevels(): void
    {
        $id = $this->submitted();

        self::assertSame(
            ['id' => $id, 'status' => 'waiting_event', 'currentStep' => 'freigabe2'],
            $this->ok('POST /approvals/{id}/approve', ['id' => '1'], ['comment' => 'Passt'], 'nina'),
        );
        // Doppelklick: gleiche Antwort; jemand anders: 409.
        self::assertSame('freigabe2', $this->ok('POST /approvals/{id}/approve', ['id' => '1'], user: 'nina')['currentStep']);
        self::assertSame('invalid_state', $this->error(409, 'POST /approvals/{id}/approve', ['id' => '1'], user: 'lea')->code);
        self::assertSame(['reason' => 'other_level'], $this->error(403, 'POST /approvals/{id}/approve', ['id' => '2'], user: 'nina')->details);

        $second = $this->ok('GET /approvals/{id}', ['id' => '2'], user: 'fin');
        self::assertIsArray($second['previous']);
        self::assertIsArray($second['previous'][0]);
        self::assertSame(['id' => 'nina', 'name' => 'Nina'], $second['previous'][0]['decidedBy']);
        self::assertSame('Passt', $second['previous'][0]['comment']);

        self::assertSame('completed', $this->ok('POST /approvals/{id}/approve', ['id' => '2'], user: 'fin')['status']);
        self::assertSame('not_open', $this->ok('GET /approvals/{id}', ['id' => '2'], user: 'fin')['blockedReason']);
    }

    public function testRejectingEndsTheInstanceAndTheHistoryNamesPersonAndComment(): void
    {
        $id = $this->submitted();

        self::assertSame('rejected', $this->ok('POST /approvals/{id}/reject', ['id' => '1'], ['comment' => 'Beleg fehlt'], 'lea')['status']);

        $counts = $this->ok('GET /instances', query: ['status' => 'rejected'])['counts'];
        self::assertIsArray($counts);
        self::assertSame(1, $counts['rejected']);
        $history = $this->ok('GET /instances/{id}/history', ['id' => $id])['history'];
        self::assertIsArray($history);
        $last = $history[count($history) - 1];
        self::assertIsArray($last);
        self::assertSame('rejected', $last['kind']);
        self::assertSame(['approvalId' => 1, 'role' => 'leitung', 'level' => 1, 'actorId' => 'lea', 'actorName' => 'Lea', 'comment' => 'Beleg fehlt'], $last['detail']);
    }

    public function testTheCommentIsChecked(): void
    {
        $this->submitted();

        self::assertSame('validation_error', $this->error(422, 'POST /approvals/{id}/approve', ['id' => '1'], ['comment' => ['x']], 'lea')->code);
        self::assertSame(['fields' => ['comment' => ['Höchstens 2000 Zeichen.']]], $this->error(422, 'POST /approvals/{id}/approve', ['id' => '1'], ['comment' => str_repeat('ä', 2001)], 'lea')->details);
        self::assertSame('open', $this->ok('GET /approvals/{id}', ['id' => '1'], user: 'lea')['state']);
    }

    public function testTheCurrentStepNamesTheApprovalAndHidesSensitiveValues(): void
    {
        $id = $this->submitted();

        $step = $this->ok('GET /instances/{id}/current-step', ['id' => $id]);
        self::assertSame(['approval', false, false, []], [$step['type'], $step['interactive'], $step['canGoBack'], $step['events']]);
        self::assertSame(['betrag' => 120], $step['context']);
        self::assertIsArray($step['approval']);
        self::assertSame(['id', 'role', 'level', 'dueAt'], array_keys($step['approval']));
        $this->error(409, 'POST /instances/{id}/events', ['id' => $id], ['event' => 'einreichen'], 'lea');
    }

    public function testInternalKeysCannotBeSetAtTheStart(): void
    {
        $start = $this->ok('POST /workflows/{def}/instances', ['def' => 'spesen'], ['context' => ['__parent' => ['instanceId' => 'x'], '__submittedBy' => ['x'], 'a' => 1]], 'nina');
        self::assertIsString($start['id']);

        self::assertSame(['a' => 1], $this->api->h->reload($start['id'])->context);
    }

    public function testWithoutAGateTheRoutesAreMissing(): void
    {
        $this->api = new CoreApiHarness(withApprovals: false);

        $this->error(404, 'GET /approvals');
        self::assertFalse($this->ok('GET /capabilities')['approvals']);
    }

    private function submitted(string $by = 'max'): string
    {
        $id = $this->ok('POST /workflows/{def}/instances', ['def' => 'spesen'], user: $by)['id'];
        self::assertIsString($id);
        $this->ok('POST /instances/{id}/events', ['id' => $id], ['event' => 'einreichen', 'payload' => ['betrag' => 120, 'ahv' => '756.1']], $by);

        return $id;
    }

    /**
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     * @param array<string, mixed>  $query
     *
     * @return array<mixed>
     */
    private function ok(string $route, array $args = [], array $body = [], string $user = 'admin', array $query = []): array
    {
        $out = $this->api->handle($route, $args, $body, $user, $query);
        self::assertInstanceOf(ApiResult::class, $out, $out instanceof ApiError ? "{$out->code}: {$out->message}" : '');
        $data = json_decode(json_encode($out->payload, JSON_THROW_ON_ERROR), true, 512, JSON_THROW_ON_ERROR);
        self::assertIsArray($data);

        return $data;
    }

    /**
     * @param array<string, string> $args
     * @param array<string, mixed>  $body
     */
    private function error(int $status, string $route, array $args = [], array $body = [], string $user = 'admin'): ApiError
    {
        $out = $this->api->handle($route, $args, $body, $user);
        self::assertInstanceOf(ApiError::class, $out);
        self::assertSame($status, $out->status, $out->message);

        return $out;
    }
}
