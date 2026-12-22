<?php

declare(strict_types=1);

namespace WorkflowEngine\Laravel\Storage;

/**
 * Verbindung und Präfix je Mandant. Die Klasse steht in `wrkflw.storage.locator`; das Paket fragt
 * sie einmal je Anfrage oder Job. Wechselt der Mandant innerhalb einer Anfrage oder eines
 * Kommandos, {@see StorageSwitch::using()} verwenden.
 */
interface StorageLocatorInterface
{
    /** Name aus `config/database.php`; null = Standardverbindung der App. */
    public function connection(): ?string;

    /** Etwa `wf_`: 1 bis 32 Buchstaben, Ziffern oder Unterstriche. */
    public function prefix(): string;
}
