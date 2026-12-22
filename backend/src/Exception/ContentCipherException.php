<?php

declare(strict_types=1);

namespace WorkflowEngine\Exception;

/**
 * Ein Inhalt liess sich nicht ver- oder entschlüsseln (ADR 22). Die Meldung nennt den Ort und die Art
 * der Ursache, nie den Wert; die Ursache selbst hängt nicht an, weil ihr Text ihn enthalten könnte.
 */
final class ContentCipherException extends WorkflowException
{
    /** Der Durchlauf, wenn ein Start scheiterte, nachdem er angelegt war; der Hintergrundlauf führt ihn weiter. */
    public ?string $createdInstanceId = null;

    /** @param string $where etwa «Durchlauf 4f1c…» */
    public static function unreadable(string $where, ?\Throwable $cause = null): self
    {
        return new self(sprintf(
            '%s: Der Inhalt lässt sich nicht entschlüsseln, er ist beschädigt oder gehört zu einem anderen Schlüssel oder an eine andere Stelle%s.',
            $where,
            $cause === null ? '' : ' (' . get_debug_type($cause) . ')',
        ));
    }

    public static function withoutCipher(string $where): self
    {
        return new self("{$where}: Der Inhalt ist verschlüsselt, aber zum Entschlüsseln ist nichts eingerichtet (ContentCipherInterface).");
    }

    public static function notSealed(string $where, string $cause): self
    {
        return new self("{$where}: Der Inhalt liess sich nicht verschlüsseln ({$cause}) und wurde darum nicht gespeichert.");
    }

    public static function wouldOverwrite(string $where): self
    {
        return new self("{$where}: Der Inhalt wurde nie entschlüsselt und wird darum nicht überschrieben.");
    }
}
