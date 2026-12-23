<?php

declare(strict_types=1);

namespace WorkflowEngine\Task;

/** Eine Zeile der Liste «Meine Aufgaben»: die Aufgabe mit Ablauf, Bezug und Stand, ohne Eingaben. */
final readonly class OpenTask
{
    public function __construct(
        public Task $task,
        public TaskProgress $progress,
        public string $definitionId,
        public int $definitionVersion,
        public string $definitionName,
        public ?string $subjectType,
        public ?string $subjectId,
    ) {
    }
}
