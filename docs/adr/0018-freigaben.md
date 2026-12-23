# 18. Freigaben als Schrittart mit Rolle und Vier-Augen-Prinzip

Status: akzeptiert (2026-12-21, 4.0, #50)

Ergänzt durch [ADR 29](0029-weg-nach-ablehnung.md): Eine Ablehnung kann einen eigenen Weg haben.

## Kontext

Die Coach-Admin kennt in ihrer eigenen kleinen Engine Freigaben: Ein eingereichtes Formular
geht an eine Person mit einer bestimmten Rolle, wahlweise über zwei Stufen; sie gibt frei
oder lehnt ab. wrkflw konnte das nur annähern (interaktiver Schritt mit zwei Knöpfen), ohne
Rolle, ohne Schutz vor Selbstfreigabe und ohne Nachweis, wer entschieden hat. Für 4.0 soll
die Engine dieselben Regeln selbst durchsetzen (#47, #50), damit kein Host sie nachbaut.

## Entscheid

### Eigene Schrittart `approval`

Ein Schritt `{"type": "approval", "role": "leitung", "dueDays": 7}` hält den Durchlauf an
(`waiting_event`, Verlauf `wait_approval`) und legt eine **Freigabe** an: eine Zeile in
`wf_approval` mit Rolle, Stufe, Frist und später Person, Zeit und Kommentar. Ereignisse
kommen an diesem Schritt nicht vorbei; weiter geht es nur mit `approve()` oder `reject()`.
«Ablehnen» beendet den Durchlauf mit dem neuen Status `rejected`.

Erwogen: ein interaktiver Schritt mit Zusatzangaben. Dagegen sprach, dass jede Stelle, die
Ereignisse annimmt, die Sonderregeln kennen müsste, und eine Lücke dort eine Freigabe
umginge.

### Stufen, nicht freie Anordnung

Der `DefinitionValidator` (Code `approval_invalid`) verlangt:

- vor der ersten Freigabe auf jedem Weg ein Formularschritt (interaktiv, mit Eingabefeld);
- jede weitere Freigabe folgt direkt auf die vorangehende, mit einer anderen Rolle;
- höchstens `maxApprovalLevels` Stufen, Standard 2, 0 schaltet Freigaben aus;
- keine Aktion und keine Ereignisse am Freigabeschritt; Frist 0 bis 365 Tage.

So ist nie mehr als eine Stufe offen, und zwischen den Stufen ändert niemand die Daten.

### Rollen vom Host, Regeln in der Engine

Der Port `ApproverResolverInterface` beantwortet nur zwei Fragen: welche Rollen eine Person
hat und ob zwei Actor-IDs dieselbe Person sind. Die Engine prüft daraus bei jedem Entscheid:

1. Die Person hat die Rolle des Schritts.
2. Sie hat in diesem Durchlauf nichts eingereicht (gilt auch fürs Ablehnen).
3. Sie hat keine andere Stufe entschieden.

Der Host kann die Identität erweitern (zwei IDs, eine Person), die Regeln aber nicht
abschalten. Wer eingereicht hat, hält die Engine beim `handleEvent()` fest (`__submittedBy`),
auch über verknüpfte Abläufe hinweg.

### Ein Entscheid, ganz oder gar nicht

`ApprovalRepositoryInterface::exclusively()` sperrt die Zeile des Durchlaufs in einer
Transaktion. Darin liest die Engine den Stand neu, prüft die Regeln, setzt den Entscheid
(`UPDATE … WHERE state = 'open'`), schreibt Verlauf und Protokoll und stellt den Durchlauf
schon auf den nächsten Schritt. Erst nach der Transaktion laufen Benachrichtigung und
folgende Schritte. Daraus folgt:

- Von zwei gleichzeitigen Entscheiden gilt einer; der andere bekommt 409.
- Derselbe Entscheid derselben Person ein zweites Mal hat keine Wirkung (Doppelklick).
- Nach einem Absturz direkt nach dem Entscheid nimmt der Hintergrundlauf den Durchlauf über
  die Lease wieder auf (ADR 4), am nächsten Schritt.
- `cancel()` nimmt dieselbe Sperre; ein Abbruch zwischen zwei Stufen geht nicht verloren.
- `handleEvent()` speichert unter derselben Sperre und nur, wenn der Durchlauf noch am selben
  Schritt wartet. Eine überlappende Einreichung (langsame Formular-Aktion) setzt also keinen
  entschiedenen Durchlauf zurück, sondern bekommt 409. Ihre Aktion ist dann schon gelaufen;
  das steht im Verlauf.

Gesperrt wird mit einem `UPDATE` ohne Änderung statt mit `lockForUpdate()`: Das wirkt auf
MariaDB und MySQL gleich und nimmt auf SQLite die Schreibsperre sofort. Kein Roh-SQL (ADR 17).

Eine Freigabe gilt für die Daten, für die sie angefragt wurde. Kommt der Durchlauf erneut zum
Schritt, schliesst die Engine die alte Anfrage (`skipped`) und stellt eine neue. «Zurück» geht
an einer Freigabe nicht, und danach nicht hinter sie.

### Nachweis und Datenschutz

Der Verlauf nennt Rolle, Stufe und Actor-ID (F-91: keine Werte). Name und Kommentar stehen
an der Freigabe und, wenn der Host ein `AuditLogInterface` angibt, im Protokoll
(`approved`/`rejected`). Die API zeigt Person und Kommentar nur Admins, der Rolle dieser oder
einer späteren Stufe und den Einreichenden. Wer eine Freigabe nicht sehen darf, bekommt 404
wie bei einer unbekannten ID.

Die Detailansicht zeigt eingereichte Angaben mit Beschriftung. Werte von Feldern mit
`sensitive: true` gibt die API nirgends aus, ausser im offenen Formular, das sie abfragt. Die
Namen dieser Felder hält der Durchlauf in `__sensitive` fest und gibt sie an verknüpfte
Abläufe weiter, in beide Richtungen: So bleibt ein Wert heikel, wenn die andere Definition das
Feld nicht kennt oder ihn unter einem anderen Namen erhält. Verborgen wird nach Name, auch in
verschachtelten Werten; lieber ein Feld zu viel als eines zu wenig.

### Erweiterungspunkte

`ApprovalListenerInterface` meldet Anfrage und Entscheid nach der Transaktion, etwa für
Mails. Erinnerung und Eskalation sind nicht Teil von 4.0; Frist (`due_at`) und Index dafür
sind da.

## Folgen

- Eine Engine ohne `ApprovalGate` kennt keine Freigaben: Die Routen `/approvals*` fehlen, und
  ein Durchlauf scheitert an einem solchen Schritt mit klarer Meldung. Hosts ohne Bedarf
  ändern nichts.
- `InstanceStatus` hat einen Fall mehr (`rejected`); ein `match` ohne `default` im Host muss
  ihn kennen.
- Wer `handleEvent()` selbst aufruft, muss den `Actor` mitgeben, sonst kann die Engine die
  Selbstfreigabe nicht erkennen.
- Meldungen an den Listener können nach einem Absturz fehlen, werden aber nie doppelt gesendet.
- `ApprovalConcurrencyTest` lässt zwei Prozesse um je 25 Freigaben laufen (Freigabe gegen
  Freigabe, Ablehnung, Abbruch und Doppelklick), auf MariaDB, MySQL und SQLite.
- ~~Bestehende Grenze: Ein `cancel()`, während eine **Aktion** läuft, kann vom Ende dieser Aktion
  überschrieben werden.~~ Behoben, siehe Nachtrag.

## Nachtrag 4.0 (2026-12-22, #62): Abbruch über mehrere Ebenen

Ein Abbruch, der Erfolg meldet, gilt; ein beendeter Durchlauf läuft nie weiter.

- **Speichern:** Jedes Ergebnis eines Schritts speichert die Engine unter der Sperre des
  Durchlaufs und nur, wenn er unterdessen nicht beendet wurde. Sonst gilt der gespeicherte
  Stand. Eine Aktion, die beim Abbruch schon läuft, läuft zu Ende; danach folgt kein Schritt mehr.
- **Eltern-Ablauf wecken:** Er wird erst unter seiner Sperre gelesen. Ist er beendet oder wartet er
  nicht mehr auf dieses Kind, bleibt er unverändert.
- **Reihenfolge der Sperren:** immer der Eltern-Ablauf vor dem Kind. `cancel()` sperrt den Durchlauf
  und die Kinder, auf die er wartet; «Zurück» sperrt ihn und seine Eltern-Abläufe. Gesperrt wird
  alles, bevor der erste Stand gelesen wird: Auf MariaDB und MySQL gälte sonst der Stand des
  ersten Lesens auch für die später gesperrten Zeilen.
- **Kind, das während des Abbruchs startet:** wird gleich mit abgebrochen.
- **Transaktion des Hosts:** Dort hat oft schon ein früheres Lesen den Stand festgelegt. Die Ablage
  liest einen Durchlauf in einer Transaktion darum sperrend und erhält so immer den neuesten Stand.
  Die Reihenfolge der Sperren ist dort nicht gesichert, weil sie bis zum Ende der Transaktion gelten;
  ein Deadlock kommt als Ausnahme beim Host an.
- `CancelConcurrencyTest` prüft das mit zwei und drei Prozessen über drei Ebenen, mit und ohne
  Freigaben, mit und ohne Transaktion des Hosts.
