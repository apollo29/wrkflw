-- Weitere Datenbanken neben MARIADB_DATABASE: Demo (docs/demo.md) und Integrationstests (README.md).
-- Läuft nur beim ersten Start mit leerem Volume.
CREATE DATABASE IF NOT EXISTS workflow_demo CHARACTER SET utf8mb4;
CREATE DATABASE IF NOT EXISTS workflow_test CHARACTER SET utf8mb4;
