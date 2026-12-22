<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Ein Feld für die Vorlage. Alle Texte sind roh; escapen muss die Vorlage. */
final readonly class FieldView
{
    /**
     * @param string      $input     Name im Formular (`wf_f0`), auch Grundlage der `id`
     * @param string      $type      `text`, `number`, `date`, `select`, `boolean`, `file` oder `display`; eine unbekannte wie `text`
     * @param string      $value     Eingabe bzw. angezeigter Text; bei Dateien immer leer
     * @param string|null $hint      Hinweis, z. B. «Bereits hochgeladen.»
     * @param bool        $available `false` bei einem Datei-Feld ohne Upload der Host-App
     * @param list<FieldChoice> $choices Einträge einer Auswahl, ohne die leere Zeile
     */
    public function __construct(
        public string $input,
        public string $name,
        public string $label,
        public string $type,
        public bool $required = false,
        public string $value = '',
        public bool $checked = false,
        public ?string $hint = null,
        public ?string $error = null,
        public bool $available = true,
        public array $choices = [],
    ) {
    }
}
