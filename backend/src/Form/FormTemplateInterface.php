<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/**
 * Baut das HTML eines Schritts. Für ein paar andere Klassen oder Elemente genügt es,
 * {@see FormTemplate} zu erweitern; eine eigene Umsetzung (z. B. mit Blade) muss selbst escapen
 * und alle versteckten Felder ausgeben.
 */
interface FormTemplateInterface
{
    public function render(FormView $view): string;
}
