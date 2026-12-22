<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Http;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\ApiHarness;

/** Definitionen über die API: Übersicht, Versionen, Speichern, Prüfen, Entfernen (E-60 bis E-66). */
final class DefinitionApiTest extends TestCase
{
    private ApiHarness $api;

    protected function setUp(): void
    {
        $this->api = new ApiHarness();
    }

    /**
     * @param array<string, mixed> $definition
     */
    private function save(array $definition, string $status = 'active', ?string $id = null): \Psr\Http\Message\ResponseInterface
    {
        $id ??= is_string($definition['id'] ?? null) ? $definition['id'] : '';

        return $this->api->send('POST', "/workflows/{$id}", ['definition' => $definition, 'status' => $status]);
    }

    public function testSaveListAndGet(): void
    {
        $saved = $this->save(ApiDefinitions::antrag());
        self::assertSame(201, $saved->getStatusCode(), (string) $saved->getBody());
        self::assertSame(['id' => 'antrag', 'version' => 1, 'status' => 'active', 'newVersion' => true, 'activeVersion' => 1, 'deletable' => false, 'totalInstances' => 0, 'discardable' => false, 'validation' => []], array_diff_key(ApiHarness::json($saved), ['revision' => true]));

        $list = $this->api->send('GET', '/workflows');
        self::assertSame('antrag', ApiHarness::at($list, 'definitions.0.id'));
        self::assertSame('Antrag prüfen', ApiHarness::at($list, 'definitions.0.name'));
        self::assertSame('erfassen', ApiHarness::at($list, 'definitions.0.structure.startStep'));
        self::assertSame(0, ApiHarness::at($list, 'definitions.0.runningInstances'));
        self::assertNotNull(ApiHarness::at($list, 'definitions.0.updatedAt'));

        $get = $this->api->send('GET', '/workflows/antrag');
        self::assertSame(1, ApiHarness::at($get, 'version'));
        self::assertFalse(ApiHarness::at($get, 'readOnly'));
        self::assertSame('erfassen', ApiHarness::at($get, 'definition.startStep'));
        self::assertSame(404, $this->api->send('GET', '/workflows/gibts-nicht')->getStatusCode());
    }

    /**
     * @param array<string, mixed> $guard
     */
    private function saveWith(array $guard, string $name, string $status = 'active'): \Psr\Http\Message\ResponseInterface
    {
        return $this->api->send('POST', '/workflows/antrag', $guard + [
            'definition' => ApiDefinitions::antrag(),
            'name' => $name,
            'status' => $status,
        ]);
    }

    public function testTooLongIdOrNameIsRejectedAtTheField(): void
    {
        $send = fn (string $id, string $name): \Psr\Http\Message\ResponseInterface => $this->api->send('POST', "/workflows/{$id}", [
            'definition' => ['name' => $name] + ApiDefinitions::antrag(),
            'status' => 'draft',
        ]);
        self::assertSame(201, $send(str_repeat('a', 64), str_repeat('ä', 255))->getStatusCode());

        foreach (['id' => [str_repeat('a', 65), 'Kurz', 64], 'name' => ['lang', str_repeat('ä', 256), 255]] as $field => [$id, $name, $max]) {
            $response = $send($id, $name);
            self::assertSame(422, $response->getStatusCode(), $field);
            self::assertStringContainsString("\"{$field}\":[\"Höchstens {$max} Zeichen", (string) json_encode(ApiHarness::json($response), JSON_UNESCAPED_UNICODE));
            self::assertSame(404, $this->api->send('GET', "/workflows/{$id}")->getStatusCode());
        }
    }

    public function testCreateNeverReplacesAnExistingWorkflow(): void
    {
        self::assertSame(201, $this->saveWith(['create' => true], 'Erste')->getStatusCode());
        $taken = $this->saveWith(['create' => true], 'Zweite');
        self::assertSame(409, $taken->getStatusCode());
        self::assertSame('exists', ApiHarness::at($taken, 'error.code'));
        self::assertSame('Erste', ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'definition.name'));

        // Wiederholt nach einer verlorenen Antwort: keine zweite Version.
        self::assertSame(1, ApiHarness::at($this->saveWith(['create' => true], 'Erste'), 'version'));
    }

    public function testRevisionProtectsAgainstForeignChanges(): void
    {
        $this->saveWith([], 'Alt', 'draft');
        $revision = ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'revision');
        self::assertIsString($revision);

        $second = $this->saveWith(['revision' => $revision], 'Meine', 'draft');
        self::assertSame(201, $second->getStatusCode(), (string) $second->getBody());
        self::assertSame(1, ApiHarness::at($second, 'version'), 'Der Entwurf behält seine Version …');
        self::assertNotSame($revision, ApiHarness::at($second, 'revision'), '… aber nicht den Stand.');
        self::assertSame(ApiHarness::at($second, 'revision'), ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'revision'));

        $stale = $this->saveWith(['revision' => $revision], 'Fremde', 'draft');
        self::assertSame(409, $stale->getStatusCode());
        self::assertSame('stale', ApiHarness::at($stale, 'error.code'));
        self::assertSame(201, $this->saveWith(['revision' => $revision], 'Meine', 'draft')->getStatusCode(), 'wiederholt');
        self::assertSame('Meine', ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'definition.name'));

        // Ohne Stand gilt wie bisher: Die letzte Speicherung gewinnt.
        self::assertSame(2, ApiHarness::at($this->saveWith([], 'Fremde'), 'version'));
    }

    /** Ein Tippfehler im Typ darf die Prüfung nicht still abschalten. */
    public function testMalformedGuardsAreRejected(): void
    {
        foreach ([['create' => 'ja'], ['revision' => 5], ['revision' => ''], ['create' => true, 'revision' => 'x']] as $guard) {
            self::assertSame(422, $this->saveWith($guard, 'x')->getStatusCode());
        }
        self::assertSame(404, $this->api->send('GET', '/workflows/antrag')->getStatusCode());
        self::assertSame('stale', ApiHarness::at($this->saveWith(['revision' => 'x'], 'x'), 'error.code'));
    }

    public function testIdComesFromThePath(): void
    {
        $saved = $this->save(ApiDefinitions::antrag('anders'), 'active', 'antrag');

        self::assertSame('antrag', ApiHarness::at($saved, 'id'));
        self::assertSame('antrag', ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'definition.id'));
    }

    public function testActiveNeedsAValidDefinitionDraftMayContainErrors(): void
    {
        $broken = ApiDefinitions::antragWith('erfassen', ['transitions' => [['to' => 'nirgends', 'event' => 'weiter']]]);

        $active = $this->save($broken);
        self::assertSame(422, $active->getStatusCode());
        self::assertSame('invalid_definition', ApiHarness::at($active, 'error.code'));
        self::assertSame('erfassen', ApiHarness::at($active, 'error.details.errors.0.step'));

        $draft = $this->save($broken, 'draft');
        self::assertSame(201, $draft->getStatusCode());
        self::assertNotSame([], ApiHarness::at($draft, 'validation'));

        $start = $this->api->send('POST', '/workflows/antrag/instances', ['context' => ['antragId' => 'A-1']]);
        self::assertSame(404, $start->getStatusCode(), 'Entwurf ist nicht startbar');
    }

    public function testMalformedRequestsAre422(): void
    {
        self::assertSame('validation_error', ApiHarness::at($this->api->send('POST', '/workflows/x', []), 'error.code'));
        self::assertSame(422, $this->save(ApiDefinitions::antrag(), 'aktiv')->getStatusCode());
        $noStart = ApiDefinitions::antrag();
        unset($noStart['startStep']);
        self::assertSame('invalid_definition', ApiHarness::at($this->save($noStart), 'error.code'));
    }

    public function testVersionsAndReadOnlyOldVersion(): void
    {
        $this->save(ApiDefinitions::antrag());
        $this->api->send('POST', '/workflows/antrag/instances', ['context' => ['antragId' => 'A-1']]);
        $changed = ApiDefinitions::antrag();
        $changed['name'] = 'Antrag prüfen (neu)';
        $second = $this->save($changed, 'draft');
        self::assertSame(2, ApiHarness::at($second, 'version'), 'Durchlauf auf v1 → neue Version');

        $versions = $this->api->send('GET', '/workflows/antrag/versions');
        self::assertSame([2, 1], ApiHarness::column($versions, 'versions', 'version'));
        self::assertSame(['latest', 'current'], ApiHarness::column($versions, 'versions', 'deleteBlockedBy'));
        self::assertSame(1, ApiHarness::at($versions, 'versions.1.runningInstances'));
        self::assertSame([['version' => 1, 'running' => 1]], ApiHarness::at($this->api->send('GET', '/workflows'), 'definitions.0.olderRunning'), 'E-66');

        $old = $this->api->send('GET', '/workflows/antrag/versions/1');
        self::assertTrue(ApiHarness::at($old, 'readOnly'));
        self::assertSame('Antrag prüfen', ApiHarness::at($old, 'definition.name'));
        self::assertSame(404, $this->api->send('GET', '/workflows/antrag/versions/9')->getStatusCode());
        self::assertSame(422, $this->api->send('GET', '/workflows/antrag/versions/abc')->getStatusCode());
    }

    /** #108 */
    public function testADraftNextToTheActiveVersion(): void
    {
        $this->save(ApiDefinitions::antrag());
        $changed = ['name' => 'Neu', 'inputs' => [['name' => 'anders', 'label' => 'Anders', 'required' => true]]] + ApiDefinitions::antrag();
        $draft = $this->save($changed, 'draft');
        self::assertSame([2, 'draft', 1], [ApiHarness::at($draft, 'version'), ApiHarness::at($draft, 'status'), ApiHarness::at($draft, 'activeVersion')]);

        $list = $this->api->send('GET', '/workflows');
        self::assertSame(['draft', 2, 1], [ApiHarness::at($list, 'definitions.0.status'), ApiHarness::at($list, 'definitions.0.version'), ApiHarness::at($list, 'definitions.0.activeVersion')]);
        self::assertSame('antragId', ApiHarness::at($list, 'definitions.0.activeInputs.0.name'));
        self::assertSame('anders', ApiHarness::at($list, 'definitions.0.structure.inputs.0.name'));

        $newest = $this->api->send('GET', '/workflows/antrag');
        self::assertSame([2, false, 1], [ApiHarness::at($newest, 'version'), ApiHarness::at($newest, 'readOnly'), ApiHarness::at($newest, 'activeVersion')]);
        $active = $this->api->send('GET', '/workflows/antrag/versions/1');
        self::assertSame([1, true, 1], [ApiHarness::at($active, 'version'), ApiHarness::at($active, 'readOnly'), ApiHarness::at($active, 'activeVersion')]);

        $started = $this->api->send('POST', '/workflows/antrag/instances', ['context' => ['antragId' => 'A-1']]);
        self::assertSame(201, $started->getStatusCode(), (string) $started->getBody());

        $blocked = $this->api->send('DELETE', '/workflows/antrag/versions/1');
        self::assertSame(409, $blocked->getStatusCode());
        self::assertSame('Diese Version bestimmt, ob neue Durchläufe starten, und lässt sich darum nicht entfernen.', ApiHarness::at($blocked, 'error.message'));

        $off = $this->save($changed, 'inactive');
        self::assertSame(2, ApiHarness::at($off, 'version'));
        self::assertNull(ApiHarness::at($off, 'activeVersion'));
        self::assertNull(ApiHarness::at($this->api->send('GET', '/workflows'), 'definitions.0.activeVersion'));
        self::assertSame(404, $this->api->send('POST', '/workflows/antrag/instances', ['context' => ['antragId' => 'A-1']])->getStatusCode());
    }

    public function testDeleteVersionUsesTheUnifiedErrorFormat(): void
    {
        $this->save(ApiDefinitions::antrag());
        $this->save(ApiDefinitions::antrag());

        $latest = $this->api->send('DELETE', '/workflows/antrag/versions/2');
        self::assertSame(409, $latest->getStatusCode());
        self::assertSame('not_deletable', ApiHarness::at($latest, 'error.code'));
        self::assertSame('Die neueste Version bleibt immer erhalten.', ApiHarness::at($latest, 'error.message'));

        self::assertSame(204, $this->api->send('DELETE', '/workflows/antrag/versions/1')->getStatusCode());
        self::assertSame(404, $this->api->send('DELETE', '/workflows/antrag/versions/1')->getStatusCode());
    }

    public function testADraftAboveAnotherVersionCanBeDiscarded(): void
    {
        $this->save(ApiDefinitions::antrag());
        self::assertFalse(ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'discardable'));
        $draft = $this->save(['name' => 'Neu'] + ApiDefinitions::antrag(), 'draft');
        self::assertTrue(ApiHarness::at($draft, 'discardable'));
        self::assertTrue(ApiHarness::at($this->api->send('GET', '/workflows/antrag'), 'discardable'));
        self::assertFalse(ApiHarness::at($this->api->send('GET', '/workflows/antrag/versions/1'), 'discardable'));

        $discard = fn (mixed $revision): \Psr\Http\Message\ResponseInterface => $this->api->send('POST', '/workflows/antrag/discard-draft', $revision === null ? [] : ['revision' => $revision]);
        self::assertSame(422, $discard(null)->getStatusCode());
        $stale = $discard('anders');
        self::assertSame([409, 'stale'], [$stale->getStatusCode(), ApiHarness::at($stale, 'error.code')]);

        $done = $discard(ApiHarness::at($draft, 'revision'));
        self::assertSame(200, $done->getStatusCode(), (string) $done->getBody());
        self::assertSame([1, 'active', 1, false], array_map(static fn (string $key): mixed => ApiHarness::at($done, $key), ['version', 'status', 'activeVersion', 'discardable']));

        $active = $discard(ApiHarness::at($done, 'revision'));
        self::assertSame([409, 'not_deletable'], [$active->getStatusCode(), ApiHarness::at($active, 'error.code')]);
        self::assertSame('Verwerfen lässt sich nur ein Entwurf.', ApiHarness::at($active, 'error.message'));
        self::assertSame(404, $this->api->send('POST', '/workflows/fehlt/discard-draft', ['revision' => 'x'])->getStatusCode());
    }

    public function testDeleteAWorkflowWithAllVersions(): void
    {
        $saved = $this->save(ApiDefinitions::antrag());
        self::assertSame([false, 0], [ApiHarness::at($saved, 'deletable'), ApiHarness::at($saved, 'totalInstances')]);
        $delete = fn (mixed $revision): \Psr\Http\Message\ResponseInterface => $this->api->send('DELETE', '/workflows/antrag' . (is_string($revision) ? "?revision={$revision}" : ''));
        self::assertSame(422, $delete(null)->getStatusCode());
        $stale = $delete('anders');
        self::assertSame([409, 'stale'], [$stale->getStatusCode(), ApiHarness::at($stale, 'error.code')]);
        $active = $delete(ApiHarness::at($saved, 'revision'));
        self::assertSame([409, 'not_deletable', 'active'], [$active->getStatusCode(), ApiHarness::at($active, 'error.code'), ApiHarness::at($active, 'error.details.reason')]);

        $run = $this->api->h->engine->start('antrag', ['antragId' => 'A-1']);
        $off = $this->save(ApiDefinitions::antrag(), 'inactive');
        self::assertFalse(ApiHarness::at($off, 'deletable'));
        $open = $delete(ApiHarness::at($off, 'revision'));
        self::assertSame(['open_instances', 1, 0], [ApiHarness::at($open, 'error.details.reason'), ApiHarness::at($open, 'error.details.running'), ApiHarness::at($open, 'error.details.failed')]);
        self::assertSame('Es gibt noch offene Durchläufe: 1 laufend oder wartend.', ApiHarness::at($open, 'error.message'));

        $this->api->h->engine->cancel($run->id);
        $read = $this->api->send('GET', '/workflows/antrag');
        self::assertSame([true, 1], [ApiHarness::at($read, 'deletable'), ApiHarness::at($read, 'totalInstances')]);
        self::assertTrue(ApiHarness::at($this->api->send('GET', '/workflows'), 'definitions.0.deletable'));

        $this->save(['id' => 'eltern', 'startStep' => 'kind', 'steps' => ['kind' => ['action' => 'start_workflow', 'config' => ['workflowId' => 'antrag']]]], 'inactive', 'eltern');
        $used = $delete(ApiHarness::at($off, 'revision'));
        self::assertSame('Der Workflow wird noch verwendet: Workflow eltern v1 (kind).', ApiHarness::at($used, 'error.message'));
        self::assertSame([['definitionId' => 'eltern', 'version' => 1, 'step' => 'kind']], ApiHarness::at($used, 'error.details.workflows'));
        self::assertSame(204, $this->api->send('DELETE', '/workflows/eltern?revision=' . $this->text($this->api->send('GET', '/workflows/eltern')))->getStatusCode());

        $gone = $delete(ApiHarness::at($off, 'revision'));
        self::assertSame(204, $gone->getStatusCode(), (string) $gone->getBody());
        self::assertSame(404, $delete(ApiHarness::at($off, 'revision'))->getStatusCode());
        self::assertSame(404, $this->api->send('GET', '/workflows/antrag')->getStatusCode());
        self::assertSame([], ApiHarness::at($this->api->send('GET', '/workflows'), 'definitions'));
        self::assertSame(200, $this->api->send('GET', "/instances/{$run->id}")->getStatusCode());
        self::assertSame(3, ApiHarness::at($this->save(ApiDefinitions::antrag()), 'version'), 'die Nummern davor bleiben vergeben');
    }

    private function text(\Psr\Http\Message\ResponseInterface $read): string
    {
        $revision = ApiHarness::at($read, 'revision');

        return is_string($revision) ? $revision : '';
    }

    public function testValidateOnlyReports(): void
    {
        $ok = $this->api->send('POST', '/workflows/validate', ['definition' => ApiDefinitions::antrag()]);
        self::assertSame(['valid' => true, 'errors' => []], ApiHarness::json($ok));

        $broken = ApiDefinitions::antragWith('erfassen', ['action' => 'gibts_nicht', 'type' => 'automatic']);
        $report = $this->api->send('POST', '/workflows/validate', ['definition' => $broken]);
        self::assertSame(200, $report->getStatusCode());
        self::assertFalse(ApiHarness::at($report, 'valid'));
        self::assertSame('erfassen', ApiHarness::at($report, 'errors.0.step'));

        self::assertFalse(ApiHarness::at($this->api->send('POST', '/workflows/validate', ['definition' => ['steps' => []]]), 'valid'));
        self::assertSame([], ApiHarness::at($this->api->send('GET', '/workflows'), 'definitions'), 'nichts gespeichert');
    }
}
