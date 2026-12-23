<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

use WorkflowEngine\Task\OpenTask;
use WorkflowEngine\Task\Task;
use WorkflowEngine\Task\TaskProgress;

/** Ablage der Aufgaben (ADR 26). */
interface TaskRepositoryInterface extends InstanceLockInterface
{
    /**
     * Speichert neue, offene Aufgaben und gibt sie mit ihren IDs zurück.
     *
     * @param non-empty-list<Task> $tasks
     *
     * @return non-empty-list<Task>
     */
    public function open(array $tasks): array;

    /** Speichert die erledigte Aufgabe, nur wenn sie noch offen ist; sonst false. */
    public function complete(Task $done): bool;

    /** Schliesst offene Aufgaben des Durchlaufs, ohne dass sie erledigt sind (`skipped`). */
    public function skipOpen(string $instanceId): void;

    public function findTask(int $id): ?Task;

    /**
     * Alle Aufgaben des Durchlaufs, auch aus früheren Runden. In einer Transaktion der neueste Stand, nicht
     * der beim ersten Lesen festgelegte: Daraus zählt die Engine, ob noch eine offen ist.
     *
     * @return list<Task> älteste zuerst
     */
    public function tasksOf(string $instanceId): array;

    /**
     * Offene Aufgaben dieser Rollen: älteste Frist zuerst, ohne Frist am Schluss.
     *
     * @param list<string> $roles
     *
     * @return list<OpenTask>
     */
    public function openFor(array $roles, int $limit = 50, int $offset = 0): array;

    /**
     * @param list<string> $roles
     */
    public function countOpenFor(array $roles): int;

    /**
     * Stand vieler Durchläufe auf einmal; ohne Aufgaben fehlt der Durchlauf.
     *
     * @param list<string> $instanceIds
     *
     * @return array<string, TaskProgress> nach ID des Durchlaufs
     */
    public function progressOf(array $instanceIds): array;
}
