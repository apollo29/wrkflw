<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Storage;

use Illuminate\Database\Connection;
use WorkflowEngine\Persistence\Schema\TableNames;

/** Wo die Tabellen der Engine liegen: Verbindung und Präfix, je Anfrage aufgelöst. */
final readonly class WorkflowStorage
{
    public function __construct(public Connection $connection, public TableNames $names)
    {
    }
}
