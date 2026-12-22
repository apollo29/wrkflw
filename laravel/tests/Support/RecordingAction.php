<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Contracts\ActionInterface;
use WorkflowEngine\Contracts\ActionResult;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Engine\WorkflowEngine;
use WorkflowEngine\Instance\WorkflowInstance;

/** Aktion der Host-App. Verlangt die Engine im Konstruktor, wie eine echte es darf. */
final class RecordingAction implements ActionInterface
{
    /** @var list<string> */
    public static array $calls = [];

    public function __construct(public readonly WorkflowEngine $engine)
    {
    }

    public static function count(): int
    {
        return count(self::$calls);
    }

    public function execute(WorkflowInstance $instance, Step $step): ActionResult
    {
        self::$calls[] = $step->name;

        return ActionResult::of(['gemerkt' => $step->name]);
    }
}
