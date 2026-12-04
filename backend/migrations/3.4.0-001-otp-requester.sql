-- Migration 3.4: Grenze je Anfragendem für Mails mit Bestätigungscode (ADR 13, Nachtrag 3.4).
-- Läuft genau einmal. Bestehende Zeilen bekommen '' (unbekannter Anfragender) und
-- verschwinden ohnehin nach einer Stunde.

ALTER TABLE wf_otp_throttle ADD COLUMN requester_key CHAR(64) NOT NULL DEFAULT '' AFTER recipient_key;
