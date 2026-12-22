<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

use WorkflowEngine\Engine\FieldValueCheck;

/**
 * Mitgelieferte Vorlage: schlichtes HTML mit Klassen `wf-…`, ohne Stile und Skripte. Zum
 * Anpassen einzelne Teile überschreiben; Texte dort immer durch {@see e()} schicken.
 */
class FormTemplate implements FormTemplateInterface
{
    public function __construct(protected readonly FormMessages $messages = new FormMessages())
    {
    }

    public function render(FormView $view): string
    {
        return $view->text === null ? $this->form($view) : $this->state($view, $view->text);
    }

    /** Escapt Text für Inhalt und Attribute in Anführungszeichen. */
    final protected static function e(string $text): string
    {
        return htmlspecialchars($text, ENT_QUOTES | ENT_SUBSTITUTE | ENT_HTML5, 'UTF-8');
    }

    protected function form(FormView $view): string
    {
        // Ohne `required`: Ein Knopf darf Pflichtfelder überspringen (`skipRequired`, ADR 15).
        return '<form class="wf-form" method="post" action="' . self::e($view->url) . '" accept-charset="UTF-8" aria-labelledby="wf-title"'
            . ($view->hasFiles() ? ' enctype="multipart/form-data"' : '') . ">\n"
            . $this->hidden($view->hidden)
            . $this->head($view, $this->messages->get('runner.interactive'))
            . $this->errors($view)
            . ($view->pageHtml === null ? '' : '<div class="wf-page">' . $view->pageHtml . "</div>\n")
            . implode('', array_map($this->field(...), $view->fields))
            . $this->actions($view)
            . "</form>\n";
    }

    protected function state(FormView $view, string $text): string
    {
        return '<section class="wf-state wf-state-' . self::e($view->status) . '" aria-labelledby="wf-title">' . "\n"
            . $this->head($view, $view->statusText)
            . $this->errors($view)
            . '<p class="wf-text">' . self::e($text) . "</p>\n"
            . ($view->finished ? '' : '<p class="wf-actions"><a href="' . self::e($view->url) . '">' . self::e($this->messages->get('runner.refresh')) . "</a></p>\n")
            . "</section>\n";
    }

    protected function head(FormView $view, string $status): string
    {
        return ($status === '' ? '' : '<p class="wf-status">' . self::e($status) . "</p>\n")
            . '<h2 class="wf-title" id="wf-title">' . self::e($view->title) . "</h2>\n"
            . ($view->description === '' ? '' : '<p class="wf-description">' . self::e($view->description) . "</p>\n");
    }

    /** Meldung oben, mit Sprungmarken zu den Feldern. */
    protected function errors(FormView $view): string
    {
        $links = '';
        foreach ($view->invalidFields() as $field) {
            $links .= '<li><a href="#' . self::e(self::id($field)) . '">' . self::e($field->label) . '</a>: ' . self::e((string) $field->error) . '</li>';
        }
        $message = $view->error ?? ($links === '' ? null : $this->messages->get('error.fieldsTitle'));

        return $message === null ? '' : '<div class="wf-errors" role="alert"><p>' . self::e($message) . '</p>' . ($links === '' ? '' : "<ul>{$links}</ul>") . "</div>\n";
    }

    protected function field(FieldView $field): string
    {
        $id = self::e(self::id($field));
        $label = self::e($field->label);
        if ($field->type === 'display') {
            return "<div class=\"wf-field wf-field-display\"><span class=\"wf-label\">{$label}</span> <span class=\"wf-value\">" . self::e($field->value) . "</span></div>\n";
        }
        $label = "<label class=\"wf-label\" for=\"{$id}\">{$label}" . ($field->required ? ' *' : '') . '</label>';
        $input = $field->available ? $this->input($field) : '';

        return '<div class="wf-field wf-field-' . self::e($field->type) . '">'
            . ($field->type === 'boolean' ? $input . ' ' . $label : $label . $input)
            . ($field->hint === null ? '' : "<span class=\"wf-hint\" id=\"{$id}-hint\">" . self::e($field->hint) . '</span>')
            . ($field->error === null ? '' : "<span class=\"wf-error\" id=\"{$id}-error\">" . self::e($field->error) . '</span>')
            . "</div>\n";
    }

    protected function input(FieldView $field): string
    {
        $id = self::id($field);
        $describedBy = implode(' ', array_filter([$field->hint === null ? '' : $id . '-hint', $field->error === null ? '' : $id . '-error']));
        $attributes = ['id' => $id, 'name' => $field->input] + match ($field->type) {
            'boolean' => ['type' => 'checkbox', 'value' => '1'] + ($field->checked ? ['checked' => 'checked'] : []),
            'file' => ['type' => 'file'],
            // Einen ungültigen Wert zeigte ein Datumsfeld nicht. Ältere Browser ohne Datumsfeld zeigen das Format.
            'date' => ['type' => $field->value === '' || FieldValueCheck::isDate($field->value) ? 'date' : 'text', 'value' => $field->value, 'placeholder' => $this->messages->get('runner.date.format')],
            'number' => ['type' => 'text', 'inputmode' => 'decimal', 'value' => $field->value],
            'select' => [],
            default => ['type' => 'text', 'value' => $field->value],
        };
        if ($field->name === StepForms::OTP_CODE) {
            $attributes += ['autocomplete' => 'one-time-code', 'inputmode' => 'numeric'];
        }
        $attributes += array_filter([
            'aria-required' => $field->required ? 'true' : '',
            'aria-invalid' => $field->error === null ? '' : 'true',
            'aria-describedby' => $describedBy,
        ]);

        return $field->type === 'select' ? $this->select($field, $attributes) : '<input' . self::attributes($attributes) . '>';
    }

    /**
     * @param array<string, string> $attributes
     */
    protected function select(FieldView $field, array $attributes): string
    {
        $choices = [new FieldChoice('', $this->messages->get('runner.select.none')), ...$field->choices];
        if (!array_any($choices, static fn (FieldChoice $c): bool => $c->value === $field->value)) {
            // Nicht mehr angeboten: sichtbar lassen, der Server lehnt ihn ab.
            $choices[] = new FieldChoice($field->value, $field->value);
        }
        $options = '';
        foreach ($choices as $choice) {
            $options .= '<option' . self::attributes(['value' => $choice->value] + ($choice->value === $field->value ? ['selected' => 'selected'] : [])) . '>' . self::e($choice->label) . '</option>';
        }

        return '<select' . self::attributes($attributes) . ">{$options}</select>";
    }

    protected function actions(FormView $view): string
    {
        $buttons = array_map($this->button(...), [...$view->buttons, ...($view->back === null ? [] : [$view->back])]);

        return '<div class="wf-actions">' . implode(' ', $buttons) . "</div>\n";
    }

    protected function button(FormButton $button): string
    {
        return '<button' . self::attributes(['type' => 'submit', 'name' => $button->name, 'value' => $button->value]) . '>' . self::e($button->label) . '</button>';
    }

    /** `id` des Eingabefelds, auch Ziel der Sprungmarke. */
    final protected static function id(FieldView $field): string
    {
        return str_replace('_', '-', $field->input);
    }

    /**
     * @param array<string, string> $attributes
     */
    final protected static function attributes(array $attributes): string
    {
        $out = '';
        foreach ($attributes as $name => $value) {
            $out .= ' ' . $name . '="' . self::e($value) . '"';
        }

        return $out;
    }

    /**
     * @param array<string, string> $hidden
     */
    final protected function hidden(array $hidden): string
    {
        $out = '';
        foreach ($hidden as $name => $value) {
            $out .= '<input' . self::attributes(['type' => 'hidden', 'name' => $name, 'value' => $value]) . ">\n";
        }

        return $out;
    }
}
