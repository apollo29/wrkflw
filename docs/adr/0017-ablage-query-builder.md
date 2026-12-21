# 17. Ablage über den Query-Builder von `illuminate/database`

Status: akzeptiert (2026-12-21, 4.0, #43)

## Kontext

Bis 3.x schrieben die acht Klassen `backend/src/Persistence/Pdo*` ihr SQL von Hand, mit
MariaDB-Syntax wie `ON DUPLICATE KEY UPDATE`, `FOR UPDATE SKIP LOCKED`, `IF(…)` oder
`SHOW TABLES`. Das Schema stand in `schema.sql` und acht SQL-Dateien unter `migrations/`,
eingespielt vom `SchemaMigrator`, der Anweisungen per regulärem Ausdruck zerlegte und für
MySQL umschrieb (#44, Kommentar zu PR #48). `PdoTablePersistence` setzte die Abfragen auf
Tabellen der Host-App aus Textbausteinen zusammen.

Für 4.0 soll wrkflw in Hosts mit anderem Stack laufen (#47), zuerst in der Coach-Admin auf
Laravel 13. Dort ist rohes SQL nur mit Begründung erlaubt (ADR 0002 der Coach-Admin), und
die Engine soll die Verbindung der App nutzen statt einer zweiten. Ziel sind MariaDB ≥ 10.6,
MySQL ≥ 8.4 und SQLite für schnelle Tests.

## Entscheid

### Query- und Schema-Builder von `illuminate/database`

Die Ablage verwendet kein handgeschriebenes SQL mehr. Alle Zugriffe laufen über den
Query-Builder, das Schema über den Schema-Builder von `illuminate/database` (^12 oder ^13).
Das Paket ist eine Abhängigkeit des Kerns.

| Variante | Für | Gegen |
| --- | --- | --- |
| **A. `illuminate/database`** (gewählt) | In Laravel dieselbe Verbindung wie die App (`DB::connection()`), Transaktionen der App gelten mit; ausserhalb von Laravel eigenständig über `Capsule`; eine Implementierung für alle Hosts; `upsert`, `insertOrIgnore`, Schema-Builder mit `hasColumn`/`hasIndex`, `json`-Spalten | Bringt `illuminate/support` und Carbon mit (siehe Folgen); kein `skipLocked()` im Builder (siehe unten) |
| B. `doctrine/dbal` | Framework-neutral, `forUpdate(SKIP_LOCKED)` im QueryBuilder | In Laravel eine zweite Verbindung oder eine eigene Brücke; zwei Abstraktionen im selben Host; Schema-Vergleich statt Migrationen |

A ist der kleinste Weg für den ersten Host (Laravel) und kostet Slim-Hosts nur die
Verbindung, die sie ohnehin aus der DSN bauen.

### Klassen

- Die Ports bleiben (`WorkflowRepositoryInterface`, `DefinitionRepositoryInterface`,
  `PersistenceInterface`, …). Nur die Implementierungen wechseln: `DatabaseWorkflowRepository`,
  `DatabaseTemplateRepository`, `DatabaseTriggerLock`, `DatabaseOtpThrottle`,
  `DatabasePublicationRepository`, `DatabaseDataSourceStore` und `DatabaseTablePersistence`
  nehmen eine `Illuminate\Database\Connection`. Die Engine kennt den Builder nicht (ADR 1).
- `DatabaseConnection` liefert die Verbindung ausserhalb von Laravel: `create(array)` über
  `Capsule` (Konfiguration wie in `config/database.php`), `fromPdo(\PDO)` für Hosts aus
  3.x und `fromDsn()` für `WF_DB_DSN` (`bin/`, Demo, Tests). Andere Treiber als MariaDB,
  MySQL und SQLite weist sie ab.
- Übergang: die `Pdo*`-Klassen bleiben bis 5.0 als veraltete Unterklassen, die ein `\PDO`
  nehmen und an `fromPdo()` weitergeben; Hosts aus 3.x laufen so ohne Codeänderung.
- Bezeichner aus Datenmodellen (`DatabaseTablePersistence`) prüft die Engine weiter gegen
  ein einfaches Muster; quotieren tut der Builder.
- Zählungen in Unterabfragen (Übersicht der Abläufe und Versionen) baut `Rows::count()`
  aus einer Builder-Abfrage; den Text erzeugt die Grammatik wie bei `->count()`.

### Belegen fälliger Durchläufe (ADR 4)

- **MariaDB und MySQL:** wie bisher `SELECT … FOR UPDATE SKIP LOCKED` in einer Transaktion.
  Der Builder kennt `lockForUpdate()`, aber kein `skipLocked()` (auch Laravel 13 nicht);
  `lock()` nimmt die Klausel als Text. `for update skip locked` ist deshalb der **einzige
  SQL-Text** in `backend/src`, als Konstante in `DatabaseWorkflowRepository` und als einzige
  Ausnahme der Prüfung `NoRawSqlTest`.
- **Ausweichweg ohne `SKIP LOCKED`** (SQLite, ältere Server): «Vergleichen und Setzen».
  Kandidaten werden ohne Sperre gelesen; belegt wird jede Zeile einzeln mit
  `UPDATE … WHERE id = ? AND status = <gelesen> AND updated_at = <gelesen>`. Nur wer eine
  Zeile ändert (eine betroffene Zeile), hat sie; wer verliert, lässt sie aus. Das braucht
  nur atomare Einzelzeilen-Updates, die jede unterstützte Datenbank bietet. Nachteil: Bei
  vielen parallelen Läufen lesen alle dieselben Kandidaten und die Verlierer bekommen
  kleinere Stapel; doppelt verarbeitet wird nichts.
- Welcher Weg gilt, entscheidet `ClaimStrategy::for()` nach der Verbindung; der Host kann
  ihn am `DatabaseWorkflowRepository` festlegen.
- Bricht InnoDB eine Claim-Transaktion als Deadlock ab (parallele Läufe, Lückensperren auf
  den Indizes; schon in 3.x), wiederholt der Builder sie bis zu fünfmal (ADR 4, Nachtrag).
- Die Reihenfolge bleibt die von 3.x (`wake_at`, leere zuletzt, dann `updated_at`): zwei
  Abfragen, zuerst die mit Weckzeit, dann die ohne, statt `ORDER BY wake_at IS NULL`.

### Schema und Migrationen

- `Schema\Tables` beschreibt die Tabellen auf dem Schema-Builder, JSON-Spalten als `json`
  (MariaDB: LONGTEXT mit Prüfung, MySQL: JSON, SQLite: TEXT). Indexnamen bleiben die von
  3.x; SQLite kennt Indexnamen nur einmal je Datenbank, dort steht der Tabellenname davor.
- `Schema\Migrations` enthält die Migrationen seit 2.x, nachgebaut auf dem Schema-Builder,
  unter den Namen von 3.x ohne `.sql`. Jede prüft über `hasTable`/`hasColumn`/`hasIndex`,
  ob sie nötig ist; MariaDB-Syntax wie `ADD COLUMN IF NOT EXISTS` entfällt.
- Der `SchemaMigrator` legt eine leere Datenbank in der heutigen Form an und vermerkt alle
  Migrationen; eine 2.x-Datenbank durchläuft alle; eine 3.x-Datenbank behält ihre
  Buchführung (`wf_schema_version` mit `.sql`-Namen gilt weiter) und braucht keine
  Änderung. `schema.sql` und `migrations/*.sql` entfallen; der Bestand von 3.x liegt als
  Testfall in `tests/Fixtures/schema-3x.sql`.
- Tabellen-Präfix und das Einreihen der Migrationen in `php artisan migrate` folgen mit
  #44 und #46.

### Kein neues Roh-SQL

`tests/Unit/Persistence/NoRawSqlTest` prüft jede Datei unter `backend/src` mit dem
Tokenizer:

- Aufrufe, die SQL als Text annehmen (`raw`, `selectRaw`, `whereRaw`, …, `statement`,
  `unprepared`, `selectOne`, `scalar`, PDO `exec`/`prepare`), und der Griff zum PDO
  (`getPdo()`, `getReadPdo()`, …);
- `Illuminate\Database\Query\Expression` in jeder Schreibweise (`new Expression`, voll
  qualifiziert, über `use … as`);
- Aufrufe auf einer Verbindung: Parameter und Eigenschaften vom Typ `Connection` (auch
  über `use … as`) oder `\PDO`, `getConnection()`, `connection()` und `DB::` dürfen nur
  die Einstiege in den Builder aufrufen (`table`, `query()` ohne Argument, `transaction`,
  `getSchemaBuilder`, Lesefunktionen). `select($sql)`, `insert($sql)` oder PDO
  `query($sql)` fallen so auf, auch wenn das SQL in einer Variablen steht;
- `lock()` nur mit `self::SKIP_LOCKED` (eigene Methoden `$this->lock()` ausgenommen);
- Zeichenketten, die wie SQL aussehen, auch über `.` verkettet, mit Variablen darin oder
  als Heredoc.

Die Prüfung ist eine Heuristik ohne Typanalyse: Wer sie umgehen will, kann es (etwa mit
einer Verbindung in einer untypisierten Variablen). Sie fängt die üblichen Wege; der Rest
bleibt Sache des Reviews. Eine neue Ausnahme braucht einen Eintrag dort und eine
Begründung hier.

## Folgen

- In Laravel nutzt die Engine die Verbindung der App; deren Präfix und Transaktionen gelten.
  Slim-Hosts bauen die Verbindung mit `DatabaseConnection::create()` oder `fromPdo()`.
- Neue Abhängigkeiten im Kern: `illuminate/database` mit `illuminate/{collections,
  conditionable,container,contracts,macroable,reflection,support}`,
  `laravel/serializable-closure`, `nesbot/carbon` (mit `symfony/translation`,
  `symfony/clock`), `doctrine/inflector`, `brick/math`, `voku/portable-ascii`,
  `psr/simple-cache`. Kein `laravel/framework`, kein PSR-7; `tools/check-core.sh` prüft,
  dass von Laravel nicht mehr kommt.
- Die Integrationstests laufen gegen MariaDB, MySQL und SQLite (`WF_DB_DSN=sqlite:…`).
  Die CI prüft MariaDB 10.6 (tiefste Kombination), MySQL 8.4 (höchste) und SQLite als
  Schritt in der tiefsten Kombination, ohne zusätzlichen Job (#53).
- `ClaimDueInstancesTest` startet parallele Prozesse für beide Wege und prüft, dass jede
  Instanz genau einmal belegt wird.
- SQLite sperrt die ganze Datenbank statt Zeilen; für Produktion bleiben MariaDB und MySQL
  das Ziel.
