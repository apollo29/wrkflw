-- Migration 3.3: Bremse für Mails mit Bestätigungscode, über Anfragen und Durchläufe
-- hinweg (ADR 13, Nachtrag). Läuft genau einmal; wiederholbar formuliert.

-- Bremse für Mails mit Bestätigungscode (ADR 13, Nachtrag): je Sendung die Hashes von
-- Kennung und Adresse, nie Klartext. Zeilen leben höchstens eine Stunde.
CREATE TABLE IF NOT EXISTS wf_otp_throttle (
    id             BIGINT       NOT NULL AUTO_INCREMENT,
    identifier_key CHAR(64)     NOT NULL,
    recipient_key  CHAR(64)     NOT NULL,
    sent_at        DATETIME     NOT NULL,
    PRIMARY KEY (id),
    KEY idx_identifier (identifier_key, sent_at),
    KEY idx_recipient (recipient_key, sent_at),
    KEY idx_sent (sent_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
