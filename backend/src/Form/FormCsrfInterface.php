<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/**
 * CSRF-Schutz der Host-App für Formulare ohne JavaScript (ADR 19). Pflicht: ohne ihn gibt es
 * keine {@see StepForms}. Das Token gehört zur Sitzung, z. B. in Laravel `_token` und
 * `csrf_token()`.
 */
interface FormCsrfInterface
{
    /** Name des versteckten Felds; darf nicht mit `wf_` beginnen. */
    public function fieldName(): string;

    /** Token für das Formular, nie leer. */
    public function token(): string;

    /** Vergleicht in konstanter Zeit (`hash_equals()`). */
    public function isValid(string $token): bool;
}
