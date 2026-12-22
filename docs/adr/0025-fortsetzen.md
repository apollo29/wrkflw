# 25. Fehlgeschlagene Durchläufe fortsetzen, stehen gebliebene erkennen

Status: akzeptiert (2026-12-22, 4.1, #17).

## Kontext

Nach dem letzten Versuch war ein Durchlauf `failed` und blieb es. Wer die Ursache behoben hatte, musste ihn neu starten oder
die Zeile in `wf_instance` ändern. Zwei weitere Fälle standen ohne Hinweis still: ein Eltern-Ablauf, dessen Unter-Ablauf
beendet war, ohne dass die Rückgabe ankam, und ein Durchlauf, dessen Inhalt sich nicht entschlüsseln liess (ADR 22).

## Entscheid

- **`resume()` von Hand, nie von selbst.** Unter der Sperre wird aus `failed` wieder `running`, ohne Fehlertext und mit null
  Versuchen, und der Verlauf erhält `resumed` mit der ID der Person. Danach läuft derselbe Schritt samt Aktion. Bricht der
  Prozess ab, übernimmt der Hintergrundlauf nach Ablauf der Lease.
- **Die Aktion läuft nochmals.** Die Engine weiss nicht, was sie vor dem Fehler bewirkt hat; die Oberfläche sagt es in der
  Rückfrage. Hat der Schritt auf einen Unter-Ablauf gewartet, der schon beendet ist, bleibt dessen Ergebnis, und es entsteht
  kein zweiter.
- **Nur aus `failed`,** nicht nach dem Löschen der Inhalte (ADR 23), und nur mit der Definition. Alles wird vor der ersten
  Änderung geprüft. Ein ausgeschalteter Ablauf hindert nicht, er sperrt nur Starts.
- **`cancel()` auch aus `failed`.** So lässt sich ein Fehlschlag abschliessen.
- **Der Eltern-Ablauf hört genau einmal von einem Unter-Ablauf.** Hat er den Fehler übernommen, bleibt es dabei. Wartet er
  noch, erhält er den Ausgang nach dem Fortsetzen oder Abbrechen. Die Rückgabe prüft unter der Sperre des Eltern-Ablaufs, ob
  das Kind noch beendet ist.
- **Verlorene Rückgaben** holt der Hintergrundlauf nach. Er sucht wartende Eltern-Abläufe mit beendetem oder fehlendem Kind,
  zwei Abfragen je 200 wartende Eltern-Abläufe und Lauf. Dass mehrere Prozesse denselben finden, schadet nicht: Wer die Sperre
  zuerst hat, gibt zurück.
- **Nicht lesbare Durchläufe** bekommen ein lesbares Zeichen mit Zeitpunkt im Kontext (`__blocked`), nur beim ersten Mal und
  ohne `updated_at` zu ändern. Das nächste Speichern entfernt es.
- **Freiwillige Ports** `WaitingParentsInterface` und `BlockedInstancesInterface`. Ohne sie gilt das Verhalten von 4.0.
- **Eigenes Recht:** in Laravel `wrkflw.resume`, vorgegeben ist `wrkflw.admin`; sonst entscheidet der Guard je Route.

## Folgen

- Keine Änderung am Schema.
- Eltern-Abläufe, die seit einer früheren Version auf einen beendeten Unter-Ablauf warten, gehen nach dem Update weiter.
- `HistoryKind` hat einen neuen Wert; ein `match` ohne `default` im Host muss ihn kennen.
- Eine Aktion, die nicht zweimal wirken darf, muss das selbst sicherstellen, wie schon bei den Wiederholungen.
