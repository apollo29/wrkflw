<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Tests\Support;

use WorkflowEngine\Form\HtmlSanitizerInterface;

/** Eigener Filter der App: entfernt Bilder und fügt (falsch) ein Skript an. */
final class NoImages implements HtmlSanitizerInterface
{
    public function sanitize(string $html): string
    {
        return preg_replace('/<img[^>]*>/', '', $html) . '<script>x()</script>';
    }
}
