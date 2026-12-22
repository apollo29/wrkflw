<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Contracts\UploadHandler;
use WorkflowEngine\Contracts\UploadHandlerCatalogInterface;

final class PdfUploads implements UploadHandlerCatalogInterface
{
    public function handlers(): array
    {
        return [new UploadHandler('pdf', 'PDF')];
    }
}
