<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Publication;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Exception\MissingInputException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\PublicationClosedException;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Publication\PublicationStarter;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryPublicationRepository;

/** Start eines Durchlaufs über eine öffentliche Adresse. */
final class PublicationStarterTest extends TestCase
{
    private EngineHarness $h;

    private InMemoryPublicationRepository $repo;

    private PublicationStarter $starter;

    protected function setUp(): void
    {
        $this->h = new EngineHarness();
        $definition = ApiDefinitions::antrag();
        $definition['inputs'] = [
            ['name' => 'antragId', 'label' => 'Antrag', 'required' => true],
            ['name' => 'team', 'label' => 'Team'],
        ];
        $this->h->define($definition);

        $this->repo = new InMemoryPublicationRepository();
        $this->starter = new PublicationStarter($this->repo, $this->h->engine, $this->h->clock);
    }

    private function publish(bool $active = true, ?string $validUntil = null): void
    {
        $this->repo->savePublication(new Publication(
            name: 'anmeldung',
            definitionId: 'antrag',
            title: 'Anmeldung',
            description: 'Kurz erklärt.',
            active: $active,
            validUntil: $validUntil,
            fixedInputs: ['team' => 'Da'],
            urlInputs: ['antragId'],
        ));
    }

    public function testStartsWithFixedValuesAndAllowedValuesFromTheAddress(): void
    {
        $this->publish();

        $instance = $this->starter->start(
            'anmeldung',
            ['antragId' => ' A-1 ', 'team' => 'Db', 'boese' => 'x'],
            ['link' => 'https://coach.example.org/flow/wfl_1'],
        );

        self::assertSame('A-1', $instance->context['antragId'], 'getrimmt');
        self::assertSame('Da', $instance->context['team'], 'ein fester Wert lässt sich über die Adresse nicht überschreiben');
        self::assertArrayNotHasKey('boese', $instance->context, 'nur erlaubte Angaben');
        self::assertSame('https://coach.example.org/flow/wfl_1', $instance->context['link']);
        self::assertSame(PublicationStarter::SUBJECT_TYPE, $instance->subjectType);
        self::assertSame('anmeldung', $instance->subjectId);
        self::assertSame(1, $this->repo->findPublication('anmeldung')?->starts);
    }

    /**
     * Geschützte Angaben fallen auch beim Start weg, nicht nur beim Speichern: etwa für
     * eine Veröffentlichung von früher, bevor die Host-App die Angabe geschützt hat.
     */
    public function testProtectedInputsAreDroppedFromTheAddressAtStart(): void
    {
        $this->repo->savePublication(new Publication('anmeldung', 'antrag', '', '', true, null, [], ['antragId', 'team']));
        $starter = new PublicationStarter($this->repo, $this->h->engine, $this->h->clock, ['team']);

        $instance = $starter->start('anmeldung', ['antragId' => 'A-1', 'team' => 'Db']);

        self::assertSame('A-1', $instance->context['antragId']);
        self::assertArrayNotHasKey('team', $instance->context);
    }

    public function testExtraContextCannotBeReplacedFromTheAddress(): void
    {
        $this->repo->savePublication(new Publication('anmeldung', 'antrag', '', '', true, null, [], ['antragId', 'team']));

        $instance = $this->starter->start('anmeldung', ['antragId' => 'A-1', 'link' => 'https://boese.example'], ['link' => 'https://coach.example.org/flow/wfl_1']);

        self::assertSame('https://coach.example.org/flow/wfl_1', $instance->context['link']);
    }

    public function testMissingRequiredValueStartsNothing(): void
    {
        $this->publish();

        foreach ([[], ['antragId' => ''], ['antragId' => str_repeat('x', 201)], ['antragId' => ['A-1']]] as $query) {
            try {
                $this->starter->start('anmeldung', $query);
                self::fail('ohne gültige Pflichtangabe darf kein Durchlauf entstehen: ' . json_encode($query));
            } catch (MissingInputException $e) {
                self::assertSame(['antragId'], $e->missing);
            }
        }
        self::assertSame(0, $this->repo->findPublication('anmeldung')?->starts);
    }

    public function testClosedOrUnknownPublicationsStartNothing(): void
    {
        $this->publish(active: false);
        try {
            $this->starter->start('anmeldung', ['antragId' => 'A-1']);
            self::fail('aus');
        } catch (PublicationClosedException) {
        }

        $this->publish(validUntil: '2026-10-30');
        try {
            $this->starter->page('anmeldung');
            self::fail('abgelaufen');
        } catch (PublicationClosedException) {
        }

        $this->publish(validUntil: '2026-10-31');
        self::assertSame('Anmeldung', $this->starter->page('anmeldung')->title, 'am letzten Tag noch offen');

        $this->expectException(NotFoundException::class);
        $this->starter->page('gibts-nicht');
    }
}
