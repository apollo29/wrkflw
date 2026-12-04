-- Migration 3.3: Öffentliche Adressen, über die Unbekannte einen Workflow starten. Läuft genau einmal.

CREATE TABLE IF NOT EXISTS wf_publication (
    name           VARCHAR(64)  NOT NULL,
    definition_id  VARCHAR(64)  NOT NULL,
    title          VARCHAR(255) NOT NULL DEFAULT '',
    description    TEXT         NULL,
    active         TINYINT(1)   NOT NULL DEFAULT 0,
    valid_until    DATE         NULL,
    fixed_inputs   JSON         NOT NULL,
    url_inputs     JSON         NOT NULL,
    starts         INT          NOT NULL DEFAULT 0,
    created_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at     DATETIME     NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (name),
    KEY idx_definition (definition_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
