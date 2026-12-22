<?php

declare(strict_types=1);

namespace WorkflowEngine\Task;

/** Zustand einer Aufgabe. `skipped`: der Durchlauf endete vorher, oder der Schritt begann von vorn. */
enum TaskState: string
{
    case Open = 'open';
    case Done = 'done';
    case Skipped = 'skipped';
}
