<?php

declare(strict_types=1);

namespace WorkflowEngine\Form;

/** Was aus einer Datei wurde: gespeichert, abgelehnt oder gar keine gewählt. */
final readonly class FormUploadResult
{
    private function __construct(
        public ?string $value,
        public ?string $rejection,
    ) {
    }

    /** @param string $value was in den Kontext kommt, z. B. die Datei-ID */
    public static function stored(string $value): self
    {
        return $value === '' ? throw new \LogicException('Eine gespeicherte Datei braucht einen Wert.') : new self($value, null);
    }

    /** @param string $message Meldung am Feld */
    public static function rejected(string $message): self
    {
        return new self(null, $message);
    }

    /** Das Feld blieb leer. */
    public static function none(): self
    {
        return new self(null, null);
    }
}
