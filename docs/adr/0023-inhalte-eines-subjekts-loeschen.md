# 23. Alle Inhalte eines Subjekts löschen

Status: akzeptiert (2026-12-22, 4.1, #104).

## Kontext

Löscht die Host-App ein Subjekt (`subjectType`, `subjectId`), bleiben Eingaben, Kommentare und Fehlertexte seiner
Durchläufe zurück, und laufende gehen weiter. `cancel()` leert nichts, weckt den Eltern-Ablauf und ist in einer
offenen Transaktion der Host-App verboten. ADR 21 entfernt handelnde Personen, keine Inhalte.

## Entscheid

- **Ein Aufruf:** `SubjectEraser::erase($type, $id, $reason)`, in Laravel `php artisan wrkflw:erase-subject`. Er führt keine
  Aktion aus, benachrichtigt niemanden und darf in einer Transaktion der Host-App laufen.
- **Freiwillige Ports:** `SubjectEraserInterface` je Ablage mit Inhalten, dazu `SubjectInstancesInterface` für die
  Durchläufe und `SubjectApprovalsInterface` für die Freigaben. Fehlt einer, scheitert der Aufruf, bevor sich etwas ändert. Weitere Ablagen nimmt der Konstruktor an.
- **Laufende enden als `cancelled`** mit dem Grund im Verlauf; offene Freigaben werden geschlossen. Beendete behalten
  Status und Zeiten.
- **Im Kontext bleiben** Actor-IDs, der Verweis auf den Eltern-Ablauf und die lesbare Marke `__erased`. Eine
  Schemaänderung braucht es nicht.
- **Der Verlauf behält eine feste Liste technischer Angaben** (Ziel, Rolle, Stufe, IDs, Zeiten, Grund). Alles andere geht,
  auch Feldnamen und Meldungen. Eine neue Angabe ist damit gelöscht, bis jemand sie in die Liste aufnimmt.
- **Unlesbare Inhalte (ADR 22) werden auch gelöscht.** Was sich nicht entschlüsseln lässt, entfällt ganz.

### Gleichzeitige Durchläufe

- Gelöscht wird je Durchlauf in einer Transaktion unter der Sperre der Engine, der Eltern-Ablauf vor dem Kind. Der Aufruf
  wiederholt sich, bis ein Durchgang nichts mehr findet.
- Auf einen geleerten Durchlauf speichert die Ablage nichts mehr; späte Verlaufseinträge verlieren ihren Inhalt.
- Gespeicherte Durchläufe ändert die Ablage nur noch mit `UPDATE`. Früher legte ein verspätetes Speichern eine gelöschte
  Zeile wieder an. Fehlt sie, hält der Lauf still an.
- Eine Aktion läuft ohne Sperre und könnte danach einen Unter-Ablauf starten. Er nennt darum seinen Eltern-Ablauf
  (`__startedFrom`); ist dieser geleert oder gelöscht, entsteht er nicht. Sein Subjekt kommt aus der gespeicherten Zeile.
- In einer Transaktion der Host-App liest das Löschen sperrend, auch Freigaben und Protokoll. Ihr erstes Lesen legt auf
  MySQL und MariaDB sonst den Stand fest, und ein Kommentar von danach bliebe stehen.

### Verwandte Durchläufe eines anderen Subjekts

- **Ihr Inhalt bleibt**, denn er gehört jemand anderem. Er kann Kopien enthalten. Der Bericht nennt darum ihre Anzahl,
  `SubjectEraser::related()` ihre IDs, auch danach. Die Host-App entscheidet.
- Wartet ein geleerter auf ein solches Kind, wird das Kind abgebrochen wie bei `cancel()`.
- Wartet ein solcher Eltern-Ablauf auf einen geleerten, geht er weiter wie nach einem **abgebrochenen** Unter-Ablauf,
  auch wenn das Kind schon fertig war: Sein Ergebnis gibt es nicht mehr. Der Aufruf setzt nur die Marke
  `__subWorkflowDone`; den Übergang wählt der Hintergrundlauf nach Ablauf der Lease, ohne die Aktion zu wiederholen.

## Folgen

- Die Marke `__subWorkflowDone` setzt auch die gewöhnliche Rückgabe eines Unter-Ablaufs. Bricht der Lauf vor dem
  Übergang ab, startet er keinen zweiten Unter-Ablauf mehr.
- Unter-Abläufe aus der Zeit vor 4.1, auf die niemand wartete, kennen ihren Eltern-Ablauf nicht. Gefunden wird je
  Durchlauf nur der letzte, den der Kontext nennt.
- Die Suche nach Verwandten liest alle Durchläufe, wie bei ADR 21.
- Der Bezug bleibt. Mails in der Queue, Log, Sicherungen und Tabellen der App betrifft das Löschen nicht.
- Speichert eine neue Stelle Inhalte je Durchlauf, braucht sie den Port und einen Platz in `SubjectEraserTest`.
