-- Migration 001: Template-Typ (email|page) fuer wf_template.
--
-- Nachtraeglich fuer Datenbanken, die vor der Einfuehrung des Typs angelegt wurden.
-- Wiederholbar: der SchemaMigrator legt die Spalte nur an, wenn sie fehlt (information_schema);
-- ADD COLUMN IF NOT EXISTS gibt es nur in MariaDB, nicht in MySQL 8.
-- Bestehende Zeilen erhalten den Default 'email'.
ALTER TABLE wf_template
    ADD COLUMN type VARCHAR(16) NOT NULL DEFAULT 'email' AFTER name;
