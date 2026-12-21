<?php

declare(strict_types=1);

namespace WorkflowEngine\Tests\Support;

use WorkflowEngine\Contracts\AuditLogInterface;
use WorkflowEngine\Rest\AuditEntry;

final class ArrayAuditLog implements AuditLogInterface
{
    /** @var list<AuditEntry> */
    public array $entries = [];

    public function record(AuditEntry $entry): void
    {
        $this->entries[] = $entry;
    }

    public function entries(?string $objectType = null, ?string $objectId = null, int $limit = 100): array
    {
        return array_slice(array_reverse($this->entries), 0, $limit);
    }
}
