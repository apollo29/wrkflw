# Umstieg von 4.0 auf 4.1

4.1 ist rückwärtskompatibel: Ports und API behalten ihre Form, und Neues bleibt aus, bis es jemand nutzt. Drei Dinge verlangen
trotzdem einen Blick: die Datenbank, ausgeschaltete Abläufe und von Hand geschriebene Feldarten, die neu der Server prüft. Voraussetzungen und
Abhängigkeiten sind dieselben wie bei 4.0.

**Direkt auf 4.1.2 gehen.** 4.1.0 und 4.1.1 haben dieselbe Datenbank. Wer eine davon schon installiert hat, aktualisiert Engine und
Client auf 4.1.2, in Laravel auch die Dateien der Oberfläche (Schritt 5), und prüft die Ausdrücke (Schritt 6); eine Migration braucht
es nicht.

Von 3.x her zuerst [migration-v4.md](migration-v4.md) lesen; die Datenbank hebt 4.1 auch von dort in einem Zug.

## Was betrifft mich?

| Ihre App … | … dann |
| --- | --- |
| hat Entwürfe über einer aktiven Version | Der Ablauf war schon aus und bleibt es; neu steht er auf «Inaktiv» (Schritt 1) |
| hat Felder mit `type` `date`, `number` oder `select` von Hand geschrieben | [Werte prüft neu der Server](migration-v4.md#datum-zahl-und-auswahl-ab-41-106); Nummern mit führender Null vorher auf `text` ändern |
| startet Unter-Abläufe und wartet auf sie | Hängen gebliebene Eltern-Abläufe gehen weiter und können Mails senden ([Abfrage](betrieb.md#verlorene-rückgaben-von-unter-abläufen)) |
| fragt `wf_definition` selbst ab | `active` = 1 trägt neu die Version, die über Starts bestimmt; startbar ist `active = 1 AND status = 'active'` |
| hat einen eigenen Guard oder Regeln je Route | neue Routen einordnen (unten) |
| hat ein `match` ohne `default` über Enums der Engine | neue Fälle ergänzen (unten) |
| hat eigene Ablagen | nichts nötig; neue Funktionen brauchen freiwillige Ports ([CHANGELOG](../CHANGELOG.md)) |

**Neue Routen:** `POST /instances/{id}/resume`, `POST /workflows/{def}/discard-draft`, `DELETE /workflows/{def}`, `GET /roles`, sowie
für Aufgaben `GET /tasks`, `GET /instances/{id}/tasks` und `POST /tasks/{id}/complete`.

**Neue Enum-Fälle:** `StepType::Tasks`, `ValidationCode::TasksInvalid`, `HistoryKind::Resumed`, `WaitTasks` und `TaskDone`,
`VersionDeleteBlock::Current`.

## Schritt für Schritt

Zuerst auf einer Kopie der Datenbank durchspielen.

1. **Vorher ansehen,** welche Abläufe ein Entwurf ausgeschaltet hat:

   ```sql
   SELECT d.id, d.version, d.name FROM wf_definition d
   WHERE d.status = 'draft' AND d.active = 1 AND 'active' = (
     SELECT g.status FROM wf_definition g WHERE g.id = d.id AND g.status <> 'draft' ORDER BY g.version DESC LIMIT 1
   );
   ```

2. **Anhalten und sichern:** Hintergrundlauf und Queue stoppen, Wartungsmodus einschalten, Datenbank sichern.
3. **Engine und Client zusammen aktualisieren:**

   ```bash
   composer require apollo29/workflow-engine:^4.1.2
   npm install @apollo29/workflow-client@^4.1.2     # nur mit Angular
   ```

   Slim-Apps nennen `slim/slim` und `slim/psr7` schon selbst; daran ändert sich nichts.

4. **Datenbank heben.**

   ```bash
   php artisan migrate                                              # Laravel
   php vendor/apollo29/workflow-engine/backend/bin/migrate.php      # sonst
   ```

   | Migration | Wirkung |
   | --- | --- |
   | `4.1.0-001-draft-off` | setzt Entwürfe, die einen Ablauf ausgeschaltet haben, auf «Inaktiv»; der Inhalt bleibt |
   | `4.1.0-002-definition-deleted` | neue Spalte `wf_definition.deleted_at`, überall leer |
   | `4.1.0-003-task` | neue Tabelle `wf_task` |

5. **Laravel:** `php artisan vendor:publish --tag=wrkflw-assets --force`, falls das nicht nach jedem Update von selbst läuft.
6. **Ausdrücke prüfen:** Seit 4.1.2 gilt für Bedingungen und Zeitpunkte eine [feste Regel](betrieb.md#ausdrücke-in-abläufen). Der
   Befehl nennt Ausdrücke, die nicht dazu passen, und ändert nichts:

   ```bash
   php artisan wrkflw:check                                              # Laravel
   php vendor/apollo29/workflow-engine/backend/bin/check-definitions.php  # sonst
   ```

7. **Prüfen und einschalten:** Übersicht, Editor und einen wartenden Durchlauf ansehen. Abläufe aus Schritt 1, die laufen sollen,
   im Editor als «Aktiv» speichern. Danach Queue und Hintergrundlauf starten.

**Ohne Wartungsmodus** zuerst migrieren, dann den neuen Code ausliefern: Ohne `wf_task` scheitern in Laravel die Übersicht mit wartenden
Durchläufen, Abbrechen und `wrkflw:forget`.

**Erst wenn alle Prozesse auf 4.1 sind** (Web, Scheduler, Queue): Abläufe mit [Aufgaben](aufgaben.md) oder einem
[Weg nach einer Ablehnung](freigaben.md#eigener-weg-nach-einer-ablehnung) veröffentlichen und die
[Verschlüsselung](betrieb.md#inhalte-verschlüsseln) einschalten.

## Zurück auf 4.0.1

War die Verschlüsselung nie eingeschaltet, geht es ohne Eingriff in die Datenbank; die Migrationen stören 4.0.1 nicht. Engine und Client gemeinsam zurücksetzen
(`composer require apollo29/workflow-engine:4.0.1`, `npm install @apollo29/workflow-client@4.0.1`). Was inzwischen genutzt wurde,
verhält sich dort so:

| Genutzt in 4.1 | Unter 4.0.1 |
| --- | --- |
| Verschlüsselung | **4.0.1 kann die Inhalte nicht lesen, hält die Durchläufe aber nicht an:** Der Hintergrundlauf führt Aktionen mit leeren Eingaben aus und verschickt etwa leere Mails. Hintergrundlauf, Queue und App anhalten, bis die Sicherung von vor dem Einschalten eingespielt ist, oder auf 4.1 bleiben |
| Aufgaben | Der Ablauf ist nicht lesbar. Seine Durchläufe vorher beenden oder abbrechen, dann ihn ersetzen |
| Weg nach einer Ablehnung | Eine Ablehnung beendet den Durchlauf sofort; einer, der schon auf dem Weg ist, endet als `completed`. Hat die Freigabe nur diesen Weg, scheitert dort das Freigeben |
| Entwurf neben der aktiven Version | Der Ablauf ist aus, bis ihn jemand als «Aktiv» speichert oder 4.1 wieder läuft |
| gelöschte Abläufe | Jene mit beendeten Durchläufen erscheinen wieder, als «Inaktiv»; nicht einschalten |
| Datum, Zahl und Auswahl | Der Server prüft nicht mehr; Zahlen bleiben als Zahl gespeichert |

Ein Entwurf, den 4.0.1 neu anlegt, schaltet den Ablauf auch danach unter 4.1 aus.
