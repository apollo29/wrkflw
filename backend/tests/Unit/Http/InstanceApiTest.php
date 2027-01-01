<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Instance\InstanceStatus;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\ApiHarness;

/** Durchläufe über die API (F-50 bis F-56, Reiter «Instanzen»). */
final class InstanceApiTest extends TestCase
{
    private ApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new ApiHarness();
        $this->api->h->define(ApiDefinitions::antrag());
    }

    private function start(string $antragId = 'A-1'): string
    {
        $response = $this->api->send('POST', '/workflows/antrag/instances', ['context' => ['antragId' => $antragId], 'subjectType' => 'antrag', 'subjectId' => $antragId]);
        self::assertSame(201, $response->getStatusCode(), (string) $response->getBody());

        return ApiHarness::str($response, 'id');
    }

    public function testStartAndShowWithoutInternalKeys(): void
    {
        $id = $this->start();

        $show = $this->api->send('GET', "/instances/{$id}");
        self::assertSame(200, $show->getStatusCode());
        self::assertSame('waiting_event', ApiHarness::at($show, 'status'));
        self::assertSame('erfassen', ApiHarness::at($show, 'currentStep'));
        self::assertSame(['antragId' => 'A-1'], ApiHarness::at($show, 'context'));
        self::assertSame('antrag', ApiHarness::at($show, 'subjectType'));
    }

    /** Der Durchlauf ist angelegt: 201, und der Status sagt, dass er fehlgeschlagen ist. */
    public function testAStartWhoseConditionCannotBeEvaluatedIs201WithFailed(): void
    {
        $this->api->h->define(['id' => 'bedingt', 'startStep' => 'a', 'steps' => ['a' => ['transitions' => [['to' => 'b', 'when' => "context['betrag'] + 1 > 5"]]], 'b' => []]]);

        $response = $this->api->send('POST', '/workflows/bedingt/instances', ['context' => ['betrag' => 'vertraulich']]);

        self::assertSame([201, 'failed'], [$response->getStatusCode(), ApiHarness::at($response, 'status')]);
        self::assertStringNotContainsString('vertraulich', (string) $response->getBody());
    }

    public function testMissingInputIs422WithTheNames(): void
    {
        $response = $this->api->send('POST', '/workflows/antrag/instances', ['context' => []]);

        self::assertSame(422, $response->getStatusCode());
        self::assertSame('missing_input', ApiHarness::at($response, 'error.code'));
        self::assertSame(['antragId'], ApiHarness::at($response, 'error.details.missing'));
    }

    public function testUnknownWorkflowOrInstanceIs404(): void
    {
        self::assertSame(404, $this->api->send('POST', '/workflows/gibts-nicht/instances', [])->getStatusCode());
        foreach (['GET /instances/x', 'GET /instances/x/current-step', 'GET /instances/x/history', 'POST /instances/x/back', 'POST /instances/x/cancel'] as $route) {
            [$method, $path] = explode(' ', $route);
            $response = $this->api->send($method, $path);
            self::assertSame(404, $response->getStatusCode(), $route);
            self::assertSame('not_found', ApiHarness::at($response, 'error.code'), $route);
        }
        self::assertSame(404, $this->api->send('POST', '/instances/x/events', ['event' => 'weiter'])->getStatusCode());
    }

    public function testCurrentStepOffersEventsWithLabelsAndBack(): void
    {
        $id = $this->start();
        $step = $this->api->send('GET', "/instances/{$id}/current-step");
        self::assertSame('erfassen', ApiHarness::at($step, 'step'));
        self::assertSame('interactive', ApiHarness::at($step, 'type'));
        self::assertSame([['event' => 'weiter', 'label' => 'Weiter']], ApiHarness::at($step, 'events'));
        self::assertSame('Angaben', ApiHarness::at($step, 'ui.title'));
        self::assertFalse(ApiHarness::at($step, 'canGoBack'));

        $this->api->send('POST', "/instances/{$id}/events", ['event' => 'weiter', 'payload' => ['betrag' => 300]]);
        $step = $this->api->send('GET', "/instances/{$id}/current-step");
        self::assertSame([['event' => 'freigeben', 'label' => 'Freigeben'], ['event' => 'ablehnen', 'label' => 'ablehnen']], ApiHarness::at($step, 'events'));
        self::assertTrue(ApiHarness::at($step, 'canGoBack'));

        $back = $this->api->send('POST', "/instances/{$id}/back");
        self::assertSame(200, $back->getStatusCode());
        self::assertSame('erfassen', ApiHarness::at($back, 'currentStep'));
    }

    public function testEventNeedsAName(): void
    {
        $id = $this->start();
        $response = $this->api->send('POST', "/instances/{$id}/events", ['payload' => []]);

        self::assertSame(422, $response->getStatusCode());
        self::assertSame('validation_error', ApiHarness::at($response, 'error.code'));
        self::assertSame(['event'], array_keys((array) ApiHarness::at($response, 'error.details.fields')));
    }

    public function testDoubleClickWithTheSameIdempotencyKeyIsANoop(): void
    {
        $id = $this->start();
        $headers = ['Idempotency-Key' => 'klick-1'];
        self::assertSame(200, $this->api->send('POST', "/instances/{$id}/events", ['event' => 'weiter'], 'admin', $headers)->getStatusCode());
        $second = $this->api->send('POST', "/instances/{$id}/events", ['event' => 'weiter'], 'admin', $headers);

        self::assertSame(200, $second->getStatusCode());
        self::assertSame('pruefen', ApiHarness::at($second, 'currentStep'));
    }

    public function testUnknownEventStaysAndBackWithoutTargetIs409(): void
    {
        $id = $this->start();

        $wrong = $this->api->send('POST', "/instances/{$id}/events", ['event' => 'freigeben']);
        self::assertSame(200, $wrong->getStatusCode());
        self::assertSame('erfassen', ApiHarness::at($wrong, 'currentStep'));
        $back = $this->api->send('POST', "/instances/{$id}/back");
        self::assertSame(409, $back->getStatusCode());
        self::assertSame('invalid_state', ApiHarness::at($back, 'error.code'));
    }

    public function testCancelThenNoMoreEvents(): void
    {
        $id = $this->start();

        $cancel = $this->api->send('POST', "/instances/{$id}/cancel");
        self::assertSame(200, $cancel->getStatusCode());
        self::assertSame('cancelled', ApiHarness::at($cancel, 'status'));
        self::assertSame(409, $this->api->send('POST', "/instances/{$id}/cancel")->getStatusCode());
        self::assertSame(409, $this->api->send('POST', "/instances/{$id}/events", ['event' => 'weiter'])->getStatusCode());
    }

    public function testOnlyAFailedInstanceCanBeResumed(): void
    {
        $id = $this->start();
        self::assertFalse(ApiHarness::at($this->api->send('GET', '/instances'), 'instances.0.resumable'));
        self::assertNull(ApiHarness::at($this->api->send('GET', '/instances'), 'instances.0.blockedSince'));
        $refused = $this->api->send('POST', "/instances/{$id}/resume");
        self::assertSame([409, 'invalid_state'], [$refused->getStatusCode(), ApiHarness::at($refused, 'error.code')]);
        self::assertSame(404, $this->api->send('POST', '/instances/fehlt/resume')->getStatusCode());

        $failed = $this->api->h->reload($id);
        $failed->status = InstanceStatus::Failed;
        $this->api->h->repo->saveInstance($failed);
        self::assertTrue(ApiHarness::at($this->api->send('GET', '/instances'), 'instances.0.resumable'));

        $resumed = $this->api->send('POST', "/instances/{$id}/resume");
        self::assertSame([200, 'waiting_event'], [$resumed->getStatusCode(), ApiHarness::at($resumed, 'status')]);
        self::assertContains('resumed', ApiHarness::column($this->api->send('GET', "/instances/{$id}/history"), 'history', 'kind'));
    }

    public function testHistoryHasKindsAndTimes(): void
    {
        $id = $this->start();
        $this->api->send('POST', "/instances/{$id}/events", ['event' => 'weiter', 'payload' => ['betrag' => 300]]);

        $history = $this->api->send('GET', "/instances/{$id}/history");
        self::assertSame($id, ApiHarness::at($history, 'instanceId'));
        self::assertContains('event', ApiHarness::column($history, 'history', 'kind'));
        self::assertMatchesRegularExpression('/^\d{4}-\d\d-\d\dT/', ApiHarness::str($history, 'history.0.at'));
        // Ohne die zufällige ID: sie kann «300» enthalten.
        self::assertStringNotContainsString('300', str_replace($id, '', (string) $history->getBody()), 'Verlauf nur mit Feldnamen');
    }

    public function testListWithFiltersAndCounts(): void
    {
        $a = $this->start('A-1');
        $this->start('A-2');
        $this->api->send('POST', "/instances/{$a}/cancel");

        $all = $this->api->send('GET', '/instances');
        self::assertCount(2, (array) ApiHarness::at($all, 'instances'));
        self::assertSame(1, ApiHarness::at($all, 'counts.cancelled'));
        self::assertSame(1, ApiHarness::at($all, 'counts.waiting_event'));
        self::assertSame('Antrag prüfen', ApiHarness::at($all, 'instances.0.definitionName'));

        self::assertSame([$a], ApiHarness::column($this->api->send('GET', '/instances?status=cancelled'), 'instances', 'id'));
        self::assertSame(['A-2'], ApiHarness::column($this->api->send('GET', '/instances?subjectId=A-2'), 'instances', 'subjectId'));
        self::assertCount(1, (array) ApiHarness::at($this->api->send('GET', '/instances?limit=1'), 'instances'));
        self::assertSame(422, $this->api->send('GET', '/instances?status=kaputt')->getStatusCode());
        self::assertSame(422, $this->api->send('GET', '/instances?limit=abc')->getStatusCode());
    }

    /** ADR 13: eine abgelehnte Eingabe ist 422 mit dem Grund je Feld; der Schritt bleibt. */
    public function testARejectedCodeIs422WithTheFieldAndTheStepStays(): void
    {
        $this->api->h->addModel(\WorkflowEngine\Model\DataModel::define('person', 'Personen')->text('nummer', 'Nummer')->text('email', 'E-Mail')->build());
        $this->api->h->storage->seed('person', [['id' => 'P-1', 'nummer' => '4711', 'email' => 'p@example.org']]);
        $this->api->h->define([
            'id' => 'otp', 'startStep' => 'anfordern',
            'steps' => [
                'anfordern' => ['type' => 'interactive', 'action' => 'otp_request', 'actionOn' => ['senden'],
                    'config' => ['entity' => 'person', 'field' => 'nummer', 'emailField' => 'email'],
                    'ui' => ['fields' => [['name' => 'otpIdentifier']]], 'transitions' => [['to' => 'pruefen', 'event' => 'senden']]],
                'pruefen' => ['type' => 'interactive', 'action' => 'otp_verify', 'actionOn' => ['bestaetigen'],
                    'ui' => ['fields' => [['name' => 'otpCode']]], 'transitions' => [['to' => 'ok', 'event' => 'bestaetigen']]],
                'ok' => [],
            ],
        ]);
        $id = ApiHarness::str($this->api->send('POST', '/workflows/otp/instances', []), 'id');
        $this->api->send('POST', "/instances/{$id}/events", ['event' => 'senden', 'payload' => ['otpIdentifier' => '4711']]);

        $response = $this->api->send('POST', "/instances/{$id}/events", ['event' => 'bestaetigen', 'payload' => ['otpCode' => 'falsch']]);

        self::assertSame(422, $response->getStatusCode());
        self::assertSame('input_rejected', ApiHarness::at($response, 'error.code'));
        self::assertSame(['otpCode' => ['Der Code stimmt nicht.']], ApiHarness::at($response, 'error.details.fields'));
        $step = $this->api->send('GET', "/instances/{$id}/current-step");
        self::assertSame('pruefen', ApiHarness::at($step, 'step'));
        self::assertSame(['otpIdentifier' => '4711', 'otpRequested' => true, 'otpCode' => null], ApiHarness::at($step, 'context'));
    }
}
