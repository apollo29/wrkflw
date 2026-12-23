<?php

declare(strict_types=1);

namespace WorkflowEngine\Privacy;

use WorkflowEngine\Contracts\ActorEraserInterface;
use WorkflowEngine\Contracts\ApprovalRepositoryInterface;
use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Contracts\WorkflowRepositoryInterface;
use WorkflowEngine\Exception\ContentCipherException;
use WorkflowEngine\Exception\ErasureException;
use WorkflowEngine\Rest\Actor;

/**
 * Entfernt eine Person aus allen Ablagen der Engine (ADR 21), wenn die Host-App sie löscht oder
 * anonymisiert. Die Host-App sperrt zuerst das Konto und ruft dann {@see forget()} auf.
 */
final readonly class ActorEraser
{
    /** So viele Durchgänge, bis nichts mehr da sein muss. Üblich sind zwei. */
    private const int MAX_PASSES = 10;

    /** @var list<ActorEraserInterface> */
    private array $others;

    /**
     * Dieselben Ablagen wie für die Engine. Ohne Freigaben oder Protokoll null.
     *
     * @param ActorEraserInterface ...$others weitere Ablagen mit Personen, etwa jene der Aufgaben (ADR 26)
     */
    public function __construct(
        private WorkflowRepositoryInterface $workflows,
        private ?ApprovalRepositoryInterface $approvals,
        private ?AuditLogInterface $audit,
        ActorEraserInterface ...$others,
    ) {
        $this->others = array_values($others);
    }

    /**
     * Die startende Person entfällt; sonst steht statt der ID ein zufälliges Pseudonym und statt
     * des Namens `$name`. Wiederholbar: Ein abgebrochener Aufruf lässt sich einfach neu starten.
     *
     * @param bool $clearComments leert auch die Kommentare der Person an Freigaben und Aufgaben. Später geht das
     *                            nicht mehr, weil dann niemand mehr weiss, welche ihre waren.
     *
     * @throws ContentCipherException ein Kommentar liess sich nicht lesen und darum nicht leeren (nichts geändert)
     * @throws ErasureException       eine Ablage kann es nicht (nichts geändert) oder die Person ist noch aktiv
     */
    public function forget(
        #[\SensitiveParameter]
        string $actorId,
        bool $clearComments = false,
        string $name = 'Gelöschte Person',
    ): ErasureReport {
        if ($actorId === '') {
            throw ErasureException::emptyId();
        }
        $storages = $this->storages();
        $erasure = new ActorErasure($actorId, new Actor('erased:' . bin2hex(random_bytes(16)), $name), $clearComments);
        foreach ($storages as $storage) {
            if ($storage instanceof ErasureCheckInterface) {
                $storage->assertErasable($erasure);
            }
        }

        // Bis ein Durchgang nichts mehr findet: Endet unterdessen ein Unter-Ablauf, gibt er seine
        // Einreichenden an den Eltern-Ablauf weiter, der vielleicht schon an der Reihe war.
        $total = new ErasureReport(commentsCleared: $clearComments);
        for ($pass = 0; $pass < self::MAX_PASSES; ++$pass) {
            $found = new ErasureReport();
            foreach ($storages as $storage) {
                $found = $found->plus($storage->eraseActor($erasure));
            }
            if ($found->isEmpty()) {
                return $total;
            }
            $total = $total->plus($found);
        }

        throw ErasureException::stillActive();
    }

    /**
     * Prüft alle, bevor die erste etwas ändert.
     *
     * @return list<ActorEraserInterface>
     */
    private function storages(): array
    {
        $storages = [];
        foreach ([$this->workflows, $this->approvals, $this->audit, ...$this->others] as $storage) {
            if ($storage === null) {
                continue;
            }
            if (!$storage instanceof ActorEraserInterface) {
                throw ErasureException::unsupported($storage);
            }
            if (!in_array($storage, $storages, true)) {
                $storages[] = $storage;
            }
        }

        return $storages;
    }
}
