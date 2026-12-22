<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Alles, was eine Vorlage zeigt. Texte sind roh; nur `$pageHtml` ist fertiges, bereinigtes HTML. */
final readonly class FormView
{
    /**
     * @param string                $url      Adresse der Seite: Ziel des Formulars und des Links «Aktualisieren»
     * @param string|null           $text     Warte- oder Schlusstext; `null` heisst Formular
     * @param string|null           $pageHtml bereinigte Seitenvorlage
     * @param string|null           $error    Meldung über dem Formular
     * @param list<FieldView>       $fields
     * @param array<string, string> $hidden   versteckte Felder, samt CSRF; alle gehören ins Formular
     * @param list<FormButton>      $buttons  je Ereignis einer; der erste gilt bei der Eingabetaste
     */
    public function __construct(
        public string $url,
        public string $status,
        public string $statusText,
        public string $title,
        public string $description = '',
        public bool $finished = false,
        public ?string $text = null,
        public ?string $pageHtml = null,
        public ?string $error = null,
        public array $fields = [],
        public array $hidden = [],
        public array $buttons = [],
        public ?FormButton $back = null,
    ) {
    }

    /** Dateien kommen nur mit `multipart/form-data` an. */
    public function hasFiles(): bool
    {
        return array_any($this->fields, static fn (FieldView $f): bool => $f->type === 'file' && $f->available);
    }

    /**
     * @return list<FieldView>
     */
    public function invalidFields(): array
    {
        return array_values(array_filter($this->fields, static fn (FieldView $f): bool => $f->error !== null));
    }
}
