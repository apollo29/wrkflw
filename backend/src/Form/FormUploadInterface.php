<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Nimmt Dateien aus einem Formular an. Die Engine selbst speichert keine Dateien. */
interface FormUploadInterface
{
    /**
     * Prüft und speichert eine Datei. Prüfen heisst hier: Grösse, Typ nach Inhalt, Name.
     *
     * @param mixed $file wie sie die Host-App {@see StepForms::submit()} gibt, z. B. ein Eintrag
     *                    aus `$_FILES` oder ein `UploadedFile`
     */
    public function store(mixed $file, FormUploadContext $context): FormUploadResult;
}
