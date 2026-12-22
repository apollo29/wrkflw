<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Form;

use Symfony\Component\HtmlSanitizer\HtmlSanitizer;
use Symfony\Component\HtmlSanitizer\HtmlSanitizerConfig;
use WorkflowEngine\Form\HtmlSanitizerInterface;
use WorkflowEngine\Laravel\Exception\ConfigurationException;

/**
 * Filtert Seitenvorlagen mit denselben Listen wie `<wf-runner>`. Ein eigener Filter der App läuft
 * davor und kann nur mehr entfernen.
 *
 * @internal
 */
final readonly class PageSanitizer implements HtmlSanitizerInterface
{
    public function __construct(private ?HtmlSanitizerInterface $before = null)
    {
    }

    public function sanitize(string $html): string
    {
        if (!class_exists(HtmlSanitizer::class)) {
            throw ConfigurationException::sanitizerNeeded();
        }
        // Ohne -1 schneidet Symfony lange Vorlagen still ab.
        $config = (new HtmlSanitizerConfig())->allowRelativeLinks()->allowRelativeMedias()->withMaxInputLength(-1);
        foreach (self::ALLOWED_ELEMENTS as $element) {
            $config = $config->allowElement($element, self::ALLOWED_ATTRIBUTES);
        }

        return (new HtmlSanitizer($config->forceAttribute('a', 'rel', 'noopener')))
            ->sanitize($this->before?->sanitize($html) ?? $html);
    }
}
