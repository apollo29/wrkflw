<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Integration\Persistence;

use WorkflowEngine\Persistence\DatabasePublicationRepository;
use WorkflowEngine\Publication\Publication;
use WorkflowEngine\Tests\Support\FrozenClock;
use WorkflowEngine\Tests\Support\IntegrationTestCase;

final class DatabasePublicationRepositoryTest extends IntegrationTestCase
{
    private DatabasePublicationRepository $repo;

    protected function setUp(): void
    {
        parent::setUp();
        $this->repo = new DatabasePublicationRepository($this->connection(), new FrozenClock('2026-12-04 09:00:00'));
    }

    private static function publication(string $title = 'Anmeldung', ?string $validUntil = '2026-12-31'): Publication
    {
        return new Publication(
            name: 'anmeldung',
            definitionId: 'antrag',
            title: $title,
            description: 'Kurz erklärt.',
            active: true,
            validUntil: $validUntil,
            fixedInputs: ['team' => 'Da'],
            urlInputs: ['antragId'],
        );
    }

    public function testRoundTripKeepsTheStartsOnUpdate(): void
    {
        $this->repo->savePublication(self::publication());

        $found = $this->repo->findPublication('anmeldung');
        self::assertNotNull($found);
        self::assertSame('antrag', $found->definitionId);
        self::assertSame('2026-12-31', $found->validUntil);
        self::assertSame(['team' => 'Da'], $found->fixedInputs);
        self::assertSame(['antragId'], $found->urlInputs);
        self::assertSame(0, $found->starts);
        self::assertSame('2026-12-04 09:00:00', $found->updatedAt?->format('Y-m-d H:i:s'));

        $this->repo->recordStart('anmeldung');
        $this->repo->recordStart('anmeldung');
        $this->repo->savePublication(self::publication('Neu', null));

        $updated = $this->repo->findPublication('anmeldung');
        self::assertNotNull($updated);
        self::assertSame('Neu', $updated->title);
        self::assertNull($updated->validUntil);
        self::assertSame(2, $updated->starts, 'Speichern setzt den Zähler nicht zurück');

        self::assertCount(1, $this->repo->allPublications());
        self::assertTrue($this->repo->deletePublication('anmeldung'));
        self::assertFalse($this->repo->deletePublication('anmeldung'));
        self::assertNull($this->repo->findPublication('anmeldung'));
    }
}
