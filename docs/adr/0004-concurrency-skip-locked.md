# 4. Nebenläufigkeit über FOR UPDATE SKIP LOCKED

Status: akzeptiert

## Kontext
Mehrere parallele Cron-Worker dürfen dieselbe fällige Instanz nicht doppelt
verarbeiten – ohne Message-Queue (ADR 2).

## Entscheidung
`PdoWorkflowRepository::claimDueInstances()` selektiert fällige Timer-Instanzen in einer
Transaktion mit `SELECT … FOR UPDATE SKIP LOCKED` und markiert sie atomar als `running`.
Bereits von anderen Workern gesperrte Zeilen werden übersprungen.

## Konsequenzen
- Sichere horizontale Skalierung des Runners ohne zusätzliche Infrastruktur.
- Setzt InnoDB und MariaDB ≥ 10.6 (`SKIP LOCKED`) voraus.
- Schlägt die Verarbeitung nach dem Claim fehl, bleibt die Instanz `running`. Für
  Action-Fehler greift Retry/Backoff (ADR 5); für Worker-Abstürze zwischen Claim und
  Verarbeitung holt der Runner `running`-Instanzen nach einem **Lease-Timeout**
  (`claimDueInstances(..., staleAfterSeconds)`, `updated_at`) erneut ab.

## Nachtrag 4.0 (2026-12-21, #43)

Die Ablage läuft über den Query-Builder von `illuminate/database` (ADR 17); der Claim heisst
`DatabaseWorkflowRepository::claimDue()`. Ziel sind MariaDB ≥ 10.6, MySQL ≥ 8.4 und SQLite.

- **MariaDB und MySQL:** unverändert `SELECT … FOR UPDATE SKIP LOCKED` in einer
  Transaktion. Der Builder hat `lockForUpdate()`, aber kein `skipLocked()`; die Klausel geht
  als Text an `lock()` (einzige Ausnahme von «kein Roh-SQL», ADR 17).
- **Deadlocks:** Parallele Läufe können sich auf InnoDB trotz `SKIP LOCKED` gegenseitig als
  Deadlock abbrechen, weil das Belegen den Status und damit Einträge der Indizes
  `idx_wake`/`idx_list` ändert, deren Lücken ein anderer Lauf gesperrt hat. Das war schon in
  3.x so (ein Lauf brach dann ab, doppelt belegt wurde nichts). Seit 4.0 wiederholt der
  Claim die Transaktion bis zu fünfmal (Builder: `transaction($work, 5)`). Hält der Host
  selbst eine Transaktion offen, wird nicht wiederholt, sondern der Fehler weitergegeben.
- **Ausweichweg ohne `SKIP LOCKED`** (SQLite, ältere Server): «Vergleichen und Setzen».
  Kandidaten ohne Sperre lesen, dann jede Zeile mit einem `UPDATE` belegen, das nur greift,
  wenn `status` und `updated_at` noch so sind wie gelesen. Wer die Zeile ändert, hat sie;
  andere Läufe lassen sie aus. Kein Doppel, aber bei vielen parallelen Läufen kleinere
  Stapel. `ClaimStrategy::for()` wählt den Weg nach der Verbindung; ein Host kann ihn am
  Repository festlegen.
- Lease-Timeout und Reihenfolge (`wake_at`, leere zuletzt, dann `updated_at`) bleiben.
- `ClaimDueInstancesTest` startet für beide Wege vier Prozesse gleichzeitig und prüft, dass
  jede von 120 fälligen Instanzen genau einmal belegt wird.
- Ein Entscheid zu einer Freigabe (ADR 18, #50) sperrt den Durchlauf und stellt ihn in
  derselben Transaktion auf den nächsten Schritt; stürzt der Prozess danach ab, holt ihn der
  Runner über die Lease.
