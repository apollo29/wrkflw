<?php

declare(strict_types=1);

namespace WorkflowEngine\Persistence;

use Illuminate\Database\Capsule\Manager as Capsule;
use Illuminate\Database\Connection;
use Illuminate\Database\MariaDbConnection;
use Illuminate\Database\MySqlConnection;
use Illuminate\Database\SQLiteConnection;
use WorkflowEngine\Exception\WorkflowException;

/**
 * Verbindung für die Ablage über `illuminate/database` (ADR 17).
 *
 * - In Laravel übergibt die Host-App ihre Verbindung (`DB::connection()`) direkt.
 * - Eigenständig (Slim, Demo) baut {@see self::create()} sie über `Capsule` aus einer
 *   Konfiguration wie in Laravel (`driver`, `host`, `database`, …).
 * - Wer schon ein `\PDO` hat (Hosts aus 3.x, `bin/`), umhüllt es mit {@see self::fromPdo()}.
 *
 * Unterstützt: MariaDB ≥ 10.6, MySQL ≥ 8.4, SQLite (schnelle Tests).
 */
final class DatabaseConnection
{
    private function __construct()
    {
    }

    /**
     * Eigenständige Verbindung über `Capsule`, Konfiguration wie in `config/database.php`.
     *
     * @param array<string, mixed> $config
     */
    public static function create(array $config): Connection
    {
        $capsule = new Capsule();
        $capsule->addConnection($config);

        $connection = $capsule->getConnection();
        self::assertSupported($connection);

        return $connection;
    }

    /**
     * Umhüllt ein bestehendes `\PDO`. Fehler werfen danach Ausnahmen (wie in 3.x).
     *
     * `$database` braucht nur, wer Tabellen auflisten oder alle entfernen will (Tests);
     * Ablage und {@see SchemaMigrator} arbeiten in der Datenbank der Verbindung.
     */
    public static function fromPdo(\PDO $pdo, string $database = '', string $prefix = ''): Connection
    {
        $pdo->setAttribute(\PDO::ATTR_ERRMODE, \PDO::ERRMODE_EXCEPTION);
        $driver = $pdo->getAttribute(\PDO::ATTR_DRIVER_NAME);
        $config = ['database' => $database, 'prefix' => $prefix, 'name' => 'wrkflw'];

        $connection = match ($driver) {
            'sqlite' => new SQLiteConnection($pdo, $database, $prefix, ['driver' => 'sqlite'] + $config),
            'mysql' => self::isMariaDb($pdo)
                ? new MariaDbConnection($pdo, $database, $prefix, ['driver' => 'mariadb'] + $config)
                : new MySqlConnection($pdo, $database, $prefix, ['driver' => 'mysql'] + $config),
            default => throw new WorkflowException(sprintf(
                "Die Datenbank '%s' wird nicht unterstützt (MariaDB, MySQL, SQLite).",
                is_string($driver) ? $driver : '?',
            )),
        };
        if ($connection instanceof SQLiteConnection) {
            // SQLite prüft Fremdschlüssel nur auf Wunsch (Verlauf hängt am Durchlauf).
            $connection->getSchemaBuilder()->enableForeignKeyConstraints();
        }

        return $connection;
    }

    /**
     * Verbindung aus einer PDO-DSN, wie sie `WF_DB_DSN` enthält (`mysql:host=…;dbname=…`
     * oder `sqlite:/pfad/datei.db`).
     */
    public static function fromDsn(string $dsn, string $user = '', string $password = '', string $prefix = ''): Connection
    {
        $database = str_starts_with($dsn, 'sqlite:')
            ? substr($dsn, strlen('sqlite:'))
            : (preg_match('/(?:^|[:;])dbname=([^;]+)/', $dsn, $m) === 1 ? $m[1] : '');

        return self::fromPdo(new \PDO($dsn, $user, $password), $database, $prefix);
    }

    /** MariaDB oder MySQL (beide unterstützen `SKIP LOCKED`, ADR 4). */
    public static function isMySqlFamily(Connection $connection): bool
    {
        return $connection instanceof MySqlConnection;
    }

    private static function isMariaDb(\PDO $pdo): bool
    {
        $version = $pdo->getAttribute(\PDO::ATTR_SERVER_VERSION);

        return is_string($version) && str_contains($version, 'MariaDB');
    }

    private static function assertSupported(Connection $connection): void
    {
        if (!$connection instanceof MySqlConnection && !$connection instanceof SQLiteConnection) {
            throw new WorkflowException(sprintf(
                "Die Datenbank '%s' wird nicht unterstützt (MariaDB, MySQL, SQLite).",
                $connection->getDriverName(),
            ));
        }
    }
}
