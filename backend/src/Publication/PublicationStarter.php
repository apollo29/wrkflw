<?php

declare(strict_types=1);

namespace WorkflowEngine\Publication;

use Psr\Clock\ClockInterface;
use WorkflowEngine\Contracts\PublicationRepositoryInterface;
use WorkflowEngine\Engine\SystemClock;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Exception\MissingInputException;
use WorkflowEngine\Exception\NotFoundException;
use WorkflowEngine\Exception\PublicationClosedException;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Startet einen Workflow über eine öffentliche Adresse. Ruft die Host-App auf, nachdem sie
 * Captcha und Ratenbegrenzung geprüft hat; HTTP gehört nicht hierher.
 */
final readonly class PublicationStarter
{
    /** Subjekt der Durchläufe, die über eine öffentliche Adresse entstehen. */
    public const string SUBJECT_TYPE = 'publication';

    /** Längere Werte aus der Adresse gelten als nicht gesetzt. */
    private const int VALUE_MAX = 200;

    /**
     * @param list<string> $protectedInputs dieselbe Liste wie für `PublicationAdmin`. Hier
     *                                      greift sie auch für Veröffentlichungen, die vor
     *                                      dem Schutz einer Angabe gespeichert wurden.
     */
    public function __construct(
        private PublicationRepositoryInterface $publications,
        private WorkflowEngine $engine,
        private ClockInterface $clock = new SystemClock(),
        private array $protectedInputs = [],
    ) {
    }

    /**
     * Die Veröffentlichung für die Startseite.
     *
     * @throws NotFoundException          unbekannter Name
     * @throws PublicationClosedException ausgeschaltet oder abgelaufen
     */
    public function page(string $name): Publication
    {
        $publication = $this->publications->findPublication($name)
            ?? throw new NotFoundException("Veröffentlichung '{$name}' nicht gefunden.");
        if (!$publication->isOpen($this->clock->now())) {
            throw PublicationClosedException::for($name);
        }

        return $publication;
    }

    /**
     * Aus der Adresse kommen nur erlaubte Angaben, als Text und begrenzt. Feste Werte
     * gewinnen, und `$context` der Host-App (etwa `link`) gewinnt über beide.
     *
     * @param array<string, mixed> $query   Parameter der öffentlichen Adresse
     * @param array<string, mixed> $context Werte der Host-App
     *
     * @throws NotFoundException|PublicationClosedException|MissingInputException
     */
    public function start(string $name, array $query, array $context = []): WorkflowInstance
    {
        $publication = $this->page($name);

        $fromAddress = [];
        foreach (array_diff($publication->urlInputs, $this->protectedInputs) as $input) {
            $value = $query[$input] ?? null;
            if (!is_string($value)) {
                continue;
            }
            $value = trim($value);
            if ($value !== '' && mb_strlen($value) <= self::VALUE_MAX) {
                $fromAddress[$input] = $value;
            }
        }

        $instance = $this->engine->start(
            $publication->definitionId,
            array_replace($fromAddress, $publication->fixedInputs, $context),
            self::SUBJECT_TYPE,
            $publication->name,
        );
        $this->publications->recordStart($publication->name);

        return $instance;
    }
}
