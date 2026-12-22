<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use Illuminate\Http\UploadedFile;
use WorkflowEngine\Form\FormUploadContext;
use WorkflowEngine\Form\FormUploadInterface;
use WorkflowEngine\Form\FormUploadResult;

final class DiskUploads implements FormUploadInterface
{
    /** @var list<FormUploadContext> */
    public static array $seen = [];

    public function store(mixed $file, FormUploadContext $context): FormUploadResult
    {
        if (!$file instanceof UploadedFile) {
            throw new \LogicException('Kein UploadedFile.');
        }
        self::$seen[] = $context;

        return match ($file->getClientOriginalName()) {
            'a.pdf' => FormUploadResult::stored('d-1'),
            'voll.pdf' => throw new \RuntimeException('Platte voll'),
            default => FormUploadResult::rejected('Nur PDF.'),
        };
    }
}
