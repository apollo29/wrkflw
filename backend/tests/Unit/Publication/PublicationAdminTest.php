<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Unit\Publication;

use PHPUnit\Framework\TestCase;
use WorkflowEngine\Definition\DefinitionParser;
use WorkflowEngine\Definition\DefinitionStatus;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Publication\PublicationAdmin;
use WorkflowEngine\Publication\PublicationValidationException;
use WorkflowEngine\Tests\Support\ApiDefinitions;
use WorkflowEngine\Tests\Support\EngineHarness;
use WorkflowEngine\Tests\Support\InMemoryPublicationRepository;
use WorkflowEngine\Tests\Support\LegacyDefinitionRepository;

/** Regeln beim Speichern einer Veröffentlichung. */
final class PublicationAdminTest extends TestCase
{
    private EngineHarness $h;

    private InMemoryPublicationRepository $repo;

    private PublicationAdmin $admin;

    protected function setUp(): void
    {
        $h = $this->h = new EngineHarness();
        $definition = ApiDefinitions::antrag();
        $definition['inputs'] = [
            ['name' => 'antragId', 'label' => 'Antrag', 'required' => true],
            ['name' => 'team', 'label' => 'Team'],
        ];
        $h->define($definition);

        $this->repo = new InMemoryPublicationRepository();
        $this->admin = new PublicationAdmin($this->repo, $h->repo);
    }

    /**
     * @param array<string, mixed> $override
     *
     * @return array<string, mixed>
     */
    private static function input(array $override = []): array
    {
        return array_replace([
            'name' => 'anmeldung',
            'definitionId' => 'antrag',
            'title' => 'Anmeldung',
            'description' => 'Kurz erklärt.',
            'active' => true,
            'validUntil' => null,
            'fixedInputs' => ['team' => 'Da', 'antragId' => ''],
            'urlInputs' => ['antragId'],
        ], $override);
    }

    /**
     * @param array<string, mixed> $input
     *
     * @return array<string, list<string>>
     */
    private function errors(array $input): array
    {
        try {
            $this->admin->save($input);
        } catch (PublicationValidationException $e) {
            return $e->errors;
        }
        self::fail('erwartet: Prüfung schlägt fehl');
    }

    public function testSavesAndKeepsTheStartsOnUpdate(): void
    {
        $saved = $this->admin->save(self::input());

        self::assertSame(['team' => 'Da'], $saved->fixedInputs, 'leere feste Werte gelten als nicht gesetzt');
        self::assertSame(['antragId'], $saved->urlInputs);

        $this->repo->recordStart('anmeldung');
        $this->admin->save(self::input(['title' => 'Neu']));

        $updated = $this->repo->findPublication('anmeldung');
        self::assertNotNull($updated);
        self::assertSame('Neu', $updated->title);
        self::assertSame(1, $updated->starts);
    }

    public function testNameMustFitIntoAnAddress(): void
    {
        foreach (['Anmeldung', 'an meldung', '-anmeldung', 'anmeldung-', 'an--meldung', '', str_repeat('a', 65)] as $name) {
            self::assertArrayHasKey('name', $this->errors(self::input(['name' => $name])), "Name '{$name}'");
        }
        $this->admin->save(self::input(['name' => 'anmeldung-2027']));
        self::assertNotNull($this->repo->findPublication('anmeldung-2027'));
    }

    public function testWorkflowMustExist(): void
    {
        self::assertArrayHasKey('definitionId', $this->errors(self::input(['definitionId' => 'gibts-nicht'])));
    }

    public function testOnlyDeclaredInputsAndEachOnlyOnce(): void
    {
        self::assertArrayHasKey('fixedInputs', $this->errors(self::input(['fixedInputs' => ['unbekannt' => 'x']])));
        self::assertArrayHasKey('urlInputs', $this->errors(self::input(['urlInputs' => ['antragId', 'unbekannt']])));
        self::assertArrayHasKey('urlInputs', $this->errors(self::input(['fixedInputs' => ['team' => 'Da', 'antragId' => 'A-1'], 'urlInputs' => ['antragId']])), 'fest oder aus der Adresse, nicht beides');
    }

    public function testEveryRequiredInputIsCovered(): void
    {
        $errors = $this->errors(self::input(['urlInputs' => []]));

        self::assertArrayHasKey('inputs', $errors);
        self::assertStringContainsString('antragId', implode(' ', $errors['inputs']));
        $this->admin->save(self::input(['fixedInputs' => ['antragId' => 'A-1'], 'urlInputs' => []]));
    }

    /** Gestartet wird die aktive Version (#108), ein Entwurf daneben zählt nicht. */
    public function testInputsAreCheckedAgainstTheActiveVersion(): void
    {
        $draft = ['inputs' => [['name' => 'anders', 'label' => 'Anders', 'required' => true]]] + ApiDefinitions::antrag();
        $this->h->repo->save(DefinitionParser::fromArray($draft), DefinitionStatus::Draft);

        self::assertSame(['antragId'], $this->admin->save(self::input())->urlInputs);

        $this->h->repo->save(DefinitionParser::fromArray($draft), DefinitionStatus::Inactive);
        self::assertArrayHasKey('urlInputs', $this->errors(self::input()), 'Ohne aktive Version zählt die neueste.');
    }

    /** Eine Ablage nach den Regeln von 4.0 kennt neben einem Entwurf keine aktive Version. */
    public function testAnOlderRepositoryOfTheHostKeepsItsRules(): void
    {
        $this->admin = new PublicationAdmin($this->repo, new LegacyDefinitionRepository($this->h->repo));
        self::assertSame(['antragId'], $this->admin->save(self::input())->urlInputs);

        $draft = ['inputs' => [['name' => 'anders', 'label' => 'Anders', 'required' => true]]] + ApiDefinitions::antrag();
        $this->h->repo->save(DefinitionParser::fromArray($draft), DefinitionStatus::Draft);

        self::assertArrayHasKey('urlInputs', $this->errors(self::input()));
    }

    public function testValidUntilIsADate(): void
    {
        self::assertArrayHasKey('validUntil', $this->errors(self::input(['validUntil' => '31.12.2026'])));
        self::assertArrayHasKey('validUntil', $this->errors(self::input(['validUntil' => '2026-02-30'])));
        self::assertSame('2026-12-31', $this->admin->save(self::input(['validUntil' => '2026-12-31']))->validUntil);
    }

    /**
     * Was die Host-App als Kennung einer Person liest (etwa `antragId` hier), darf
     * nicht von Unbekannten über die Adresse kommen. Ein fester Wert bleibt erlaubt:
     * den setzt der Admin.
     */
    public function testProtectedInputsNeverComeFromTheAddress(): void
    {
        $h = new EngineHarness();
        $definition = ApiDefinitions::antrag();
        $definition['inputs'] = [['name' => 'antragId', 'label' => 'Antrag', 'required' => true]];
        $h->define($definition);
        $admin = new PublicationAdmin($this->repo, $h->repo, ['antragId']);

        try {
            $admin->save(self::input(['fixedInputs' => [], 'urlInputs' => ['antragId']]));
            self::fail('erwartet: Prüfung schlägt fehl');
        } catch (PublicationValidationException $e) {
            self::assertSame(["'antragId' darf nicht aus der Adresse kommen."], $e->errors['urlInputs'] ?? null);
        }

        $saved = $admin->save(self::input(['fixedInputs' => ['antragId' => 'A-1'], 'urlInputs' => []]));
        self::assertSame(['antragId' => 'A-1'], $saved->fixedInputs);
    }

    public function testDeleteNeedsAnExistingPublication(): void
    {
        $this->admin->save(self::input());
        $this->admin->delete('anmeldung');
        self::assertNull($this->repo->findPublication('anmeldung'));

        $this->expectException(NotFoundException::class);
        $this->admin->delete('anmeldung');
    }
}
