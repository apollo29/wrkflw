-- Migration 3.4: Endpunkte für den Schritt «API-Aufruf» (ADR 14). Läuft genau einmal.

-- Methode, Pfad, Payload-Schema und Antwort-Felder als JSON; nicht versioniert.
CREATE TABLE IF NOT EXISTS wf_rest_endpoint (
    name          VARCHAR(64)   NOT NULL,
    label         VARCHAR(255)  NOT NULL,
    connection_id VARCHAR(64)   NOT NULL,
    spec          JSON          NOT NULL,
    updated_at    DATETIME      NOT NULL DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (name),
    KEY idx_connection (connection_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
