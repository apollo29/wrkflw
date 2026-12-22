<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

/**
 * Ersetzt gefährliche Adressen in E-Mails durch `#`, etwa `javascript:` in einem Button. Läuft beim Versand
 * nach dem Einsetzen der Platzhalter und erfasst damit auch bestehende Vorlagen, Inhalte im Schritt und
 * Adressen aus dem Kontext. Kein vollständiger HTML-Filter: Geprüft sind nur `href`, `src`, `action` und
 * `formaction`.
 *
 * Tags liest die Prüfung wie ein Browser, aber ab jedem `<` mit Buchstabe, auch in Kommentaren und
 * Attributen; so lässt sich keines verstecken. Eine solche Lesart kann falsch sein. Darum entfernt sie nie
 * Leerraum, Anführungszeichen, `=`, `<` oder `>`: Text kann dadurch nicht zum Attribut werden.
 *
 * Dieselbe Regel gilt im Quelltext-Modus des Editors (`email-addresses.ts`), gemeinsame Fälle in
 * `docs/schema/email-addresses.examples.json`.
 *
 * @internal
 */
final class EmailAddresses
{
    /** Ein Attribut: Name, Wert in `"`, in `'` oder ohne; Gruppe 5, wenn der Wert fehlt oder nicht endet. */
    private const string ATTRIBUTE = '~\G[\t\n\f\r /]*+(=?[^\t\n\f\r />=]*+)(?:[\t\n\f\r ]*+=[\t\n\f\r ]*+(?:"([^"]*+)"|\'([^\']*+)\'|([^\t\n\f\r >"\'][^\t\n\f\r >]*+)|(["\'>]|\z)))?~';

    /** Schemas, die der Editor in Links zulässt. */
    private const string LINK = '/^(https?|ftps?|mailto|tel|callto|sms|cid|xmpp)$/i';

    /** Bilder; eingebettete gelten nur in `<img>`, dort führen sie nichts aus. */
    private const string SOURCE = '/^(https?|cid)$/i';

    private function __construct()
    {
    }

    /**
     * @param-out int $replaced so viele Adressen hat die Prüfung ersetzt
     */
    public static function check(string $html, ?int &$replaced = null): string
    {
        $found = self::unsafe($html);
        $replaced = count($found);
        ksort($found);

        $out = '';
        $done = 0;
        foreach ($found as $at => $length) {
            $out .= substr($html, $done, $at - $done) . '#';
            $done = $at + $length;
        }

        return $out . substr($html, $done);
    }

    /**
     * @return array<int, int> Stelle => Länge des Stücks, das `#` ersetzt
     */
    private static function unsafe(string $html): array
    {
        $found = [];
        /** @var array<int, true> $seen ab hier ist schon gelesen; hält verschachtelte Tags linear */
        $seen = [];
        $offset = 0;
        while (preg_match('~<([a-z][^\t\n\f\r />]*+)~i', $html, $tag, \PREG_OFFSET_CAPTURE, $offset) === 1) {
            $offset = $tag[0][1] + 2;
            $image = strtolower($tag[1][0]) === 'img';
            $at = $tag[0][1] + strlen($tag[0][0]);
            while (!isset($seen[$at])
                && preg_match(self::ATTRIBUTE, $html, $m, \PREG_OFFSET_CAPTURE | \PREG_UNMATCHED_AS_NULL, $at) === 1) {
                $seen[$at] = true;
                $name = strtolower((string) $m[1][0]);
                if ($name === '' || ($m[5][0] ?? null) !== null) {
                    break;
                }
                $at = $m[0][1] + strlen((string) $m[0][0]);
                [$value, $start] = $m[2][0] !== null ? $m[2] : ($m[3][0] !== null ? $m[3] : $m[4]);
                if ($value === null
                    || !in_array($name, ['href', 'xlink:href', 'src', 'action', 'formaction'], true)
                    || self::isSafe($value, $name === 'src', $image)) {
                    continue;
                }
                $start += strspn($value, "\t\n\f\r ");
                $found[$start] = strcspn($html, "\t\n\f\r \"'<>=", $start);
            }
        }

        return $found;
    }

    private static function isSafe(string $value, bool $source, bool $image): bool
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
            || ($source && $image && preg_match('/^data:image\//i', $address) === 1);
    }
}
