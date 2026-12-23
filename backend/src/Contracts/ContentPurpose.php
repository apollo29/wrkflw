<?php

declare(strict_types=1);

namespace WorkflowEngine\Contracts;

/**
 * Wozu ein verschlüsselter Inhalt gehört (ADR 22). Bindet ihn der {@see ContentCipherInterface}, fällt
 * auf, wenn jemand ihn in der Datenbank an eine andere Stelle kopiert. Beim Öffnen sind die Angaben
 * dieselben wie beim Verschlüsseln.
 *
 * | Ablage        | Feld                    | ID                                              |
 * | ------------- | ----------------------- | ----------------------------------------------- |
 * | `instance`    | `context`, `last_error` | Durchlauf                                       |
 * | `history`     | `detail`                | Durchlauf; die des Eintrags steht noch nicht fest |
 * | `approval`    | `comment`               | Freigabe                                        |
 * | `task`        | `comment`               | Aufgabe                                         |
 * | `audit`       | `detail`                | Objekt, etwa `approval:17`; ebenso              |
 * | `publication` | `fixed_inputs`          | Name der Veröffentlichung                       |
 */
final readonly class ContentPurpose
{
    public function __construct(
        public string $storage,
        public string $field,
        public string $id,
    ) {
    }

    /** Eindeutig, einzeilig und unveränderlich, etwa als zusätzliche Daten (AAD) einer Verschlüsselung. */
    public function toString(): string
    {
        return json_encode([$this->storage, $this->field, $this->id], \JSON_THROW_ON_ERROR);
    }
}
