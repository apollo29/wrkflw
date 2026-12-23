# 29. Eigener Weg nach einer abgelehnten Freigabe

Status: akzeptiert (2026-12-23, 4.1, #116). Ergänzt [ADR 18](0018-freigaben.md).

## Kontext

Eine Ablehnung beendete den Durchlauf sofort. Eine Absage mit eigener Vorlage oder eine Aufgabe danach liess sich nicht abbilden.

## Entscheid

- **Ein Übergang mit dem Ereignis `reject`** an der Freigabe statt einer neuen Angabe. Ziele, Bedingungen und die Prüfung auf
  Erreichbarkeit gelten damit unverändert. Jede Stufe hat ihren eigenen. Fehlt er oder trifft keine Bedingung zu, bleibt alles
  wie in 4.0.
- **Der Durchlauf endet als `rejected`,** nicht als `completed`. Listen und Eltern-Abläufe unterscheiden so weiterhin, was
  freigegeben wurde. `failed` und `cancelled` gehen vor, denn dort ist der Weg nicht zu Ende gegangen.
- **Der Grund steht im Kontext unter `rejection`,** ohne die Person. Er ist damit verschlüsselt (ADR 22), geht beim Löschen über das
  Subjekt (ADR 23) und gilt als heikles Feld, das die REST-API nicht ausgibt.
- **`__rejectedBy` hält fest, wer abgelehnt hat.** Der Eintrag bestimmt den Endstatus und erlaubt, beim Entfernen einer Person
  (ADR 21) die Kopie ihres Kommentars zu leeren. Er bleibt lesbar wie `__submittedBy`, sonst liesse sich nicht danach suchen.
- **Nach einer Ablehnung folgt keine Freigabe mehr.** Nachbessern und neu einreichen würde Stufen, Vier-Augen-Prinzip und die
  Bedeutung früherer Entscheide neu regeln; das ist eine eigene Aufgabe.
- **Entscheid und Übergang bleiben eine Transaktion** unter der Sperre des Durchlaufs. Alle Wege, auf denen abgelehnt wird, gehen
  durch `reject()`; zugleich Freigeben und Ablehnen ergibt einen Ausgang.

## Folgen

- Kein neues Schema. Bestehende Abläufe und laufende Durchläufe verhalten sich unverändert.
- `ApprovalListenerInterface::decided()` sieht bei einer Ablehnung nicht mehr zwingend den Status `rejected`.
- `POST /approvals/{id}/reject` kann mit `running` oder `waiting_event` antworten; `GET /approvals/{id}` nennt `rejectContinues`.
- 4.0 übergeht den Weg und schliesst einen Durchlauf, der schon darauf ist, als `completed` ab.
