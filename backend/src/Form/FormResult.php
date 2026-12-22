<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Antwort von {@see StepForms}: HTML-Ausschnitt für die Seite des Hosts, mit Status und Headern. */
final readonly class FormResult
{
    /** Das Formular enthält Token und Eingaben; es gehört in keinen Zwischenspeicher. */
    public const array HEADERS = ['Content-Type' => 'text/html; charset=utf-8', 'Cache-Control' => 'no-store'];

    /**
     * @param bool $accepted angenommen: Die Host-App leitet mit 303 auf die Seite um, damit ein
     *                       Neuladen nichts nochmals sendet; `$html` ist dann leer
     * @param string|null $instanceId nach dem Annehmen: der Durchlauf, der weitergeht. «Zurück»
     *                                aus einem Unter-Ablauf kann in den Eltern-Ablauf führen
     */
    public function __construct(
        public int $status,
        public string $html,
        public bool $accepted = false,
        public ?string $instanceId = null,
    ) {
    }
}
