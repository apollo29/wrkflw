<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence\Schema;

use WorkflowEngine\Exception\WorkflowException;

/**
 * Namen der Tabellen der Engine mit einstellbarem Präfix (#44, ADR 17).
 *
 * Im Code heissen die Tabellen wie mit dem Standardpräfix (`wf_instance`); {@see self::of()}
 * macht daraus den Namen in der Datenbank (`coach_instance` mit dem Präfix `coach_`). Ein
 * Präfix der Verbindung (Laravel: `prefix` in `config/database.php`) setzt der Builder
 * zusätzlich davor.
 *
 * Migrator und alle Klassen der Ablage müssen dasselbe Präfix bekommen.
 */
final readonly class TableNames
{
    public const string DEFAULT_PREFIX = 'wf_';

    /** Höchstens 32 Zeichen: MariaDB und MySQL erlauben 64 für den ganzen Namen. */
    private const string PATTERN = '/^[A-Za-z_][A-Za-z0-9_]{0,31}$/D';

    public function __construct(public string $prefix = self::DEFAULT_PREFIX)
    {
        if (preg_match(self::PATTERN, $prefix) !== 1) {
            throw new WorkflowException(
                "Ungültiges Tabellen-Präfix '{$prefix}': 1 bis 32 Buchstaben, Ziffern oder '_', nicht mit einer Ziffer am Anfang.",
            );
        }
    }

    /**
     * @param string $table Name mit Standardpräfix, auch mit Alias (`wf_instance as i`)
     */
    public function of(string $table): string
    {
        if (!str_starts_with($table, self::DEFAULT_PREFIX)) {
            throw new \LogicException("'{$table}' ist keine Tabelle der Engine.");
        }

        return $this->prefix . substr($table, strlen(self::DEFAULT_PREFIX));
    }
}
