<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

/**
 * Ersetzt gefährliche Adressen in E-Mails durch `#`, etwa `javascript:` in einem Button. Läuft beim Versand
 * nach dem Einsetzen der Platzhalter und erfasst damit auch bestehende Vorlagen, Inhalte im Schritt und
 * Adressen aus dem Kontext. Alles andere bleibt Zeichen für Zeichen.
 *
 * Gesucht wird jede Stelle, die ein Adress-Attribut sein könnte, ohne Rücksicht auf ihr Umfeld. So lässt sich
 * keine hinter Kommentaren oder Anführungszeichen verstecken. Dieselbe Regel gilt im Quelltext-Modus des
 * Editors (`email-addresses.ts`), gemeinsame Fälle in `docs/schema/email-addresses.examples.json`.
 *
 * @internal
 */
final class EmailAddresses
{
    private const string ATTRIBUTE = '/(?<=[\t\n\f\r \/"\'])((?:xlink:)?href|action|formaction|src)[\t\n\f\r ]*=[\t\n\f\r ]*(?:"([^"]*)"|\'([^\']*)\'|([^\t\n\f\r >"\'][^\t\n\f\r >]*))/i';

    /** Schemas, die der Editor in Links zulässt. */
    private const string LINK = '/^(https?|ftps?|mailto|tel|callto|sms|cid|xmpp)$/i';

    /** Bilder: Eingebettete bleiben, sie führen nichts aus. */
    private const string SOURCE = '/^(https?|cid)$/i';

    private function __construct()
    {
    }

    public static function check(string $html): string
    {
        $offset = 0;
        while (preg_match(self::ATTRIBUTE, $html, $m, \PREG_OFFSET_CAPTURE | \PREG_UNMATCHED_AS_NULL, $offset) === 1) {
            [$value, $at] = match (true) {
                $m[2][0] !== null => $m[2],
                $m[3][0] !== null => $m[3],
                default => $m[4],
            };
            if ($value !== null && !self::isSafe($value, strtolower((string) $m[1][0]) === 'src')) {
                $html = substr_replace($html, '#', $at, strlen($value));
            }
            // Im Wert weitersuchen: Er kann ein Attribut nur vortäuschen, und das echte beginnt darin.
            $offset = $at;
        }

        return $html;
    }

    private static function isSafe(string $value, bool $source): bool
    {
        $address = preg_replace_callback(
            // Anders als `html_entity_decode()` auch ohne Semikolon und für Steuerzeichen, wie im Browser.
            '/&#(?:x([0-9a-f]+)|([0-9]+));?/i',
            static function (array $m): string {
                $code = $m[1] !== '' ? hexdec($m[1]) : (int) $m[2];

                return $code > 0 && $code < 128 ? chr((int) $code) : '!';
            },
            $value,
        ) ?? $value;
        $address = str_ireplace(['&colon;', '&Tab;', '&NewLine;'], [':', '', ''], $address);
        // Browser übergehen Leer- und Steuerzeichen im Schema.
        $address = preg_replace('/[\x00-\x20]/', '', $address) ?? $address;
        if (preg_match('/^([^\/?#{]*?):/', $address, $m) !== 1) {
            return true;
        }

        return preg_match($source ? self::SOURCE : self::LINK, $m[1]) === 1
            || ($source && preg_match('/^data:image\//i', $address) === 1);
    }
}
