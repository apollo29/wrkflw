<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Storage;

use WorkflowEngine\Laravel\Support\Settings;
use WorkflowEngine\Persistence\Schema\TableNames;

/** Vorgabe: Verbindung und Präfix aus `config/wrkflw.php`, für die ganze App gleich. */
final readonly class ConfigStorageLocator implements StorageLocatorInterface
{
    public function __construct(private Settings $settings)
    {
    }

    public function connection(): ?string
    {
        return $this->settings->text('storage.connection');
    }

    public function prefix(): string
    {
        return $this->settings->text('storage.prefix') ?? TableNames::DEFAULT_PREFIX;
    }
}
