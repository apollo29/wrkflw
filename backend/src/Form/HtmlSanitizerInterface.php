<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/**
 * Bereinigt das HTML einer Seitenvorlage (`ui.template`), bevor es ins Formular kommt. Muss
 * Skripte, Ereignis-Attribute, `javascript:`-Adressen, Stile und Formularelemente entfernen,
 * z. B. mit `symfony/html-sanitizer`. Die Werte der Platzhalter sind schon escapt.
 */
interface HtmlSanitizerInterface
{
    public function sanitize(string $html): string;
}
