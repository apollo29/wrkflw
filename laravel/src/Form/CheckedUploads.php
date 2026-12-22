<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Form;

use Illuminate\Contracts\Debug\ExceptionHandler;
use Illuminate\Http\UploadedFile;
use WorkflowEngine\Form\FormMessages;
use WorkflowEngine\Form\FormUploadContext;
use WorkflowEngine\Form\FormUploadInterface;
use WorkflowEngine\Form\FormUploadResult;
use WorkflowEngine\Laravel\Support\Reportable;

/**
 * Vor der Klasse der App: Sie bekommt nur ganz angekommene Dateien, und ihre Ausnahmen stehen im Log.
 *
 * @internal
 */
final readonly class CheckedUploads implements FormUploadInterface
{
    public function __construct(
        private FormUploadInterface $uploads,
        private FormMessages $messages,
        private ExceptionHandler $errors,
    ) {
    }

    public function store(mixed $file, FormUploadContext $context): FormUploadResult
    {
        $failed = FormUploadResult::rejected($this->messages->get('runner.file.failed'));
        if (!$file instanceof UploadedFile || !$file->isValid()) {
            return $failed;
        }
        try {
            return $this->uploads->store($file, $context);
        } catch (\Exception $e) {
            $this->errors->report(Reportable::of($e));

            return $failed;
        }
    }
}
