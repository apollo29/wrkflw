<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use Psr\Log\AbstractLogger;

/** Ein Log, das nicht schreiben kann. */
final class ThrowingLogger extends AbstractLogger
{
    /**
     * @param array<mixed> $context
     */
    public function log($level, string|\Stringable $message, array $context = []): void
    {
        throw new \RuntimeException('Log voll');
    }
}
