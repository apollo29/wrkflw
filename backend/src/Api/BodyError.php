<?php

declare(strict_types=1);

namespace WorkflowEngine\Api;

/** Warum sich ein Body nicht lesen lässt. Die Meldung nennt nichts aus seinem Inhalt. */
enum BodyError
{
    /** Anderer Content-Type als JSON, etwa ein HTML-Formular. */
    case NotJson;

    /** Kein gültiges JSON oder kein Objekt, etwa eine Liste oder ein abgeschnittener Text. */
    case Unreadable;

    public function message(): string
    {
        return match ($this) {
            self::NotJson => 'Der Body muss JSON sein (Content-Type: application/json).',
            self::Unreadable => 'Der Body ist kein gültiges JSON-Objekt.',
        };
    }
}
