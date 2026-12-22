<?php

declare(strict_types=1);

namespace WorkflowEngine\Action;

use Psr\Log\LoggerInterface;
use Psr\Log\LogLevel;
use WorkflowEngine\Definition\Step;
use WorkflowEngine\Exception\WorkflowException;
use WorkflowEngine\Instance\WorkflowInstance;

/**
 * Ersetzt gefährliche Adressen in E-Mails durch `#`, etwa `javascript:` in einem Button. Läuft beim Versand
 * nach dem Einsetzen der Platzhalter und erfasst damit auch bestehende Vorlagen, Inhalte im Schritt und
 * Adressen aus dem Kontext. Kein vollständiger HTML-Filter: Geprüft sind nur `href`, `src`, `action` und
 * `formaction`.
 *
 * Tags liest die Prüfung wie ein Browser, aber ab jedem `<` mit Buchstabe, auch in Kommentaren und
 * Attributen; so lässt sich keines verstecken. Eine solche Lesart kann falsch sein. Darum entfernt sie nie
 * Leerraum, Anführungszeichen, `=`, `<`, `>` oder ein Kommentarende: Text kann dadurch nicht zum Attribut werden. Kommentare zählen
 * mit, weil Outlook bedingte Kommentare (`<!--[if mso]>`) anzeigt.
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
     * Prüft einen Mail-Inhalt und warnt im Log, wenn etwas ersetzt wurde. Die Warnung nennt nur Schemas, die
     * schon in der Vorlage stehen: Was ein Platzhalter bringt, können Personendaten sein.
     *
     * @param string $template der Inhalt vor dem Einsetzen der Platzhalter
     * @param-out int $replaced so viele Adressen hat die Prüfung ersetzt
     */
    public static function checkMail(
        string $html,
        string $template,
        LoggerInterface $logger,
        WorkflowInstance $instance,
        Step $step,
        string $templateId,
        ?int &$replaced = null,
    ): string {
        $html = self::check($html, $schemes);
        $replaced = count($schemes);
        if ($replaced > 0) {
            self::check($template, $known);
            self::log($logger, LogLevel::WARNING, 'workflow.email_address_replaced', [
                'definition' => $instance->definitionId,
                'instanceId' => $instance->id,
                'step' => $step->name,
                'template' => $templateId === '' ? null : $templateId,
                'schemes' => array_values(array_unique($known)),
                'fromPlaceholder' => max(0, $replaced - count($known)),
            ]);
        }

        return $html;
    }

    /**
     * Schreibt ins Log. Scheitert das, geht die Mail trotzdem ihren Weg: Ein volles Log darf den Versand
     * nicht verhindern und bei `otp_request` nicht verraten, ob es den Datensatz gibt.
     *
     * @param array<string, mixed> $context
     */
    public static function log(LoggerInterface $logger, string $level, string $message, array $context): void
    {
        try {
            $logger->log($level, $message, $context);
        } catch (\Throwable) {
        }
    }

    /**
     * @param list<string>|null $schemes
     * @param-out list<string> $schemes je ersetzte Adresse das Schema, «?» für ein unlesbares
     */
    public static function check(string $html, ?array &$schemes = null): string
    {
        $found = self::unsafe($html);
        ksort($found);
        $schemes = array_column($found, 1);

        $out = '';
        $done = 0;
        foreach ($found as $at => [$length]) {
            $out .= substr($html, $done, $at - $done) . '#';
            $done = $at + $length;
        }

        return $out . substr($html, $done);
    }

    /**
     * @return array<int, array{int, string}> Stelle => Länge des Stücks, das `#` ersetzt, und Schema
     */
    private static function unsafe(string $html): array
    {
        $found = [];
        /** @var array<string, true> $seen ab hier ist schon gelesen; hält verschachtelte Tags linear */
        $seen = [];
        $offset = 0;
        while (preg_match('~<([a-z][^\t\n\f\r />]*+)~i', $html, $tag, \PREG_OFFSET_CAPTURE, $offset) === 1) {
            $offset = $tag[0][1] + 2;
            $image = strtolower($tag[1][0]) === 'img';
            $at = $tag[0][1] + strlen($tag[0][0]);
            while (!isset($seen[$key = $at . ($image ? 'i' : '')])
                && preg_match(self::ATTRIBUTE, $html, $m, \PREG_OFFSET_CAPTURE | \PREG_UNMATCHED_AS_NULL, $at) === 1) {
                $seen[$key] = true;
                $name = strtolower((string) $m[1][0]);
                if ($name === '' || ($m[5][0] ?? null) !== null) {
                    break;
                }
                $at = $m[0][1] + strlen((string) $m[0][0]);
                [$value, $start] = $m[2][0] !== null ? $m[2] : ($m[3][0] !== null ? $m[3] : $m[4]);
                if ($value === null
                    || !in_array($name, ['href', 'xlink:href', 'src', 'action', 'formaction'], true)
                    || ($scheme = self::unsafeScheme($value, $name === 'src', $image)) === null) {
                    continue;
                }
                $start += strspn($value, "\t\n\f\r ");
                $length = strcspn($html, "\t\n\f\r \"'<>=", $start);
                if (($html[$start + $length] ?? '') === '>') {
                    // Ein Kommentar darf durch die Prüfung nicht offen bleiben.
                    $length = strlen(preg_replace('/--!?$/D', '', substr($html, $start, $length)) ?? throw self::failure());
                }
                $found[$start] = [$length, $scheme];
            }
            self::assertSearched();
        }
        self::assertSearched();

        return $found;
    }

    /** Das Schema, wenn die Adresse nicht erlaubt ist, sonst null. */
    private static function unsafeScheme(string $value, bool $source, bool $image): ?string
    {
        $address = preg_replace_callback(
            // Anders als `html_entity_decode()` auch ohne Semikolon und für Steuerzeichen, wie im Browser.
            '/&#(?:x([0-9a-f]+)|([0-9]+));?/i',
            static function (array $m): string {
                $code = $m[1] !== '' ? hexdec($m[1]) : (int) $m[2];

                return $code > 0 && $code < 128 ? chr((int) $code) : '!';
            },
            $value,
        ) ?? throw self::failure();
        $address = str_ireplace(['&colon;', '&Tab;', '&NewLine;'], [':', '', ''], $address);
        // Browser übergehen Leer- und Steuerzeichen im Schema.
        $address = preg_replace('/[\x00-\x20]/', '', $address) ?? throw self::failure();
        if (preg_match('/^([^\/?#{]*?):/', $address, $m) !== 1) {
            self::assertSearched();

            return null;
        }

        if (preg_match($source ? self::SOURCE : self::LINK, $m[1]) === 1
            || ($source && $image && preg_match('/^data:image\//i', $address) === 1)) {
            return null;
        }

        return preg_match('/^[a-z][a-z0-9+.-]{0,63}$/iD', $m[1]) === 1 ? strtolower($m[1]) : '?';
    }

    /** Scheitert die Suche selbst (Grenzen von PCRE), geht keine ungeprüfte Mail hinaus. */
    private static function assertSearched(): void
    {
        if (preg_last_error() !== \PREG_NO_ERROR) {
            throw self::failure();
        }
    }

    private static function failure(): WorkflowException
    {
        return new WorkflowException('Die Adressen in der E-Mail liessen sich nicht prüfen: ' . preg_last_error_msg());
    }
}
