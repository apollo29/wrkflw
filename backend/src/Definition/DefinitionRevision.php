<?php

declare(strict_types=1);

namespace WorkflowEngine\Definition;

/**
 * Kennzeichen des Stands einer Definition. Wer es beim Speichern mitgibt, überschreibt keine fremde
 * Änderung ({@see \WorkflowEngine\Contracts\DefinitionRepositoryInterface::saveIf()}).
 *
 * Die Versionsnummer allein genügt nicht: Entwürfe überschreiben ihre Version.
 */
final class DefinitionRevision
{
    /** @param string $json das gespeicherte JSON der Version */
    public static function of(int $version, DefinitionStatus $status, string $json): string
    {
        return hash('sha256', $version . '|' . self::content($status, $json));
    }

    /** Status und Inhalt ohne Version; gleich, wenn dasselbe schon gespeichert ist. */
    public static function content(DefinitionStatus $status, string $json): string
    {
        // Datenbanken ordnen die Schlüssel in JSON-Spalten um.
        return hash('sha256', $status->value . '|' . json_encode(self::sorted(json_decode($json, true, 512, JSON_THROW_ON_ERROR)), JSON_THROW_ON_ERROR));
    }

    /** Das JSON, das die Ablage speichert; die Version steht in einer eigenen Spalte. */
    public static function json(WorkflowDefinition $definition): string
    {
        $data = $definition->toArray();
        unset($data['version']);

        return json_encode($data, JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    }

    private static function sorted(mixed $value): mixed
    {
        if (!is_array($value)) {
            return $value;
        }
        if (!array_is_list($value)) {
            ksort($value, SORT_STRING);
        }

        return array_map(self::sorted(...), $value);
    }
}
