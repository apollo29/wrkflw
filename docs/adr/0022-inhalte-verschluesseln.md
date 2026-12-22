# 22. Inhalte der Durchläufe verschlüsselt ablegen

Status: akzeptiert (2026-12-22, 4.1, #103).

## Kontext

`wf_instance.context` enthält alle Eingaben als lesbares JSON. Fehlertexte, Kommentare und das Protokoll können
Eingaben ebenfalls enthalten. Host-Apps mit besonders schützenswerten Daten dürfen das nicht im Klartext ablegen.
Eine Unterklasse der Ablage reicht nicht: `forget` (ADR 21) speichert am üblichen Weg vorbei.

## Entscheid

- **Ein freiwilliger Port:** `ContentCipherInterface` mit `seal()` und `open()`. Verfahren und Schlüssel bestimmt
  der Host. Alle vier Ablagen nehmen ihn als letzten Parameter: Durchläufe, Freigaben, Datenquellen (Protokoll)
  und Veröffentlichungen. In Laravel schaltet ihn `storage.encrypt` ein.
- **An die Stelle gebunden:** `seal()` und `open()` erhalten den Zweck (`ContentPurpose`: Ablage, Feld, ID). Bindet
  der Port ihn, lässt sich ein Inhalt nicht unbemerkt in einen anderen Durchlauf kopieren; die Umsetzung für Laravel
  tut das. Für Verlauf und Protokoll steht die ID des Eintrags beim Schreiben noch nicht fest. Dort gelten der
  Durchlauf und das Objekt des Eintrags; vertauschte Einträge desselben Durchlaufs oder Objekts fallen nicht auf.
- **Alles ausser einer kurzen Liste.** Kontext, Verlauf und Protokoll werden als Ganzes verschlüsselt, nicht nur
  heikle Felder. Eine neue Angabe ist damit von selbst geschützt.
- **Lesbar bleibt, wonach die Engine sucht:** im Kontext `__startedBy`, `__submittedBy`, `__parent` und
  `__awaitWorkflow`, im Verlauf `actorId`. Das sind IDs, keine Eingaben.
- **Format:** in JSON-Spalten `{"__sealed": "wf-sealed:1:…"}`, in Textspalten `wf-sealed:1:…`. So bleibt die Spalte
  gültiges JSON, und alte Zeilen sind erkennbar. **Keine Migration nötig.**
- **Alte Zeilen bleiben lesbar.** Ein Durchlauf wird beim nächsten Speichern verschlüsselt.
- **Unlesbar heisst Fehler:** `ContentCipherException` nennt den Ort, nie den Wert, und hängt die Ursache nicht an.
  Das gilt auch, wenn der Port wieder ausgeschaltet ist. Gespeichert wird dann nichts.

### Der Hintergrundlauf

Ein einziger unlesbarer Durchlauf dürfte nicht alle anderen aufhalten. Er wird darum belegt und dem Lauf so
übergeben, wie er gespeichert ist, mit dem Zeichen `unread`. Die Engine arbeitet nie mit diesem Stand, sondern lädt
ihn vor dem ersten Schritt neu. Gelingt das, etwa nach einem kurzen Ausfall des Schlüsseldiensts, läuft er normal
weiter; sonst entsteht dabei der Fehler für das Log. In den Verlauf kommt er nicht: Der Eintrag wäre mit dem falschen Schlüssel verschlüsselt und machte den
Verlauf nach der Korrektur unlesbar. Speichern lehnt die Ablage bei ihm ab.
Dasselbe gilt, wenn sich nichts verschlüsseln lässt: Kein Ergebnis liesse sich speichern, und die Aktion liefe bei jedem
Lauf nochmals. Beim Belegen verschlüsselt die Ablage den Kontext darum zur Probe.

Ein unlesbarer Inhalt gilt nie als Fehlschlag der Aktion, auch wenn er erst in ihr auffällt. Er verbraucht keinen
Versuch und führt nicht zu `failed`. Nach Ablauf der Lease versucht es der Lauf erneut, mit dem richtigen Schlüssel
geht es also von selbst weiter. In einem Unter-Ablauf bleibt der Fehler bei diesem; der Eltern-Ablauf startete sonst
jedes Mal einen weiteren. Aus demselben Grund behält ein Trigger seine Sperre, sobald der Durchlauf angelegt ist.

Damit viele unlesbare Durchläufe die gesunden nicht verdrängen, belegt der Lauf gleich die nächsten, solange unter
den belegten unlesbare waren, höchstens 20 Sekunden lang. Das Log erhält je Lauf eine Zeile (`workflow.unreadable`).

### Listen und `forget`

Verlauf, Protokoll, Freigaben und Veröffentlichungen zeigen einen unlesbaren Eintrag mit einem Hinweis; die übrigen
bleiben sichtbar. `forget` ersetzt die lesbaren IDs auch ohne Schlüssel. Nur Kommentare im Protokoll lassen sich so
nicht leeren: Mit `clearComments` prüft es sie vorher und bricht ab, bevor sich etwas ändert.

## Folgen

- Eigene SQL-Abfragen des Hosts auf `context`, `detail`, `last_error` oder `comment` sehen verschlüsselten Text.
- Lesbar bleiben ausserdem Bezug (`subject_type`, `subject_id`), Schritt, Status, Zeiten, ID und Name der
  Entscheidenden und die Definitionen. Der Bezug soll darum eine technische ID sein.
- Zeilen in Verlauf, Freigaben und Protokoll ändern sich nach dem Schreiben nicht; alte bleiben unverschlüsselt.
  Dasselbe gilt für beendete Durchläufe.
- Der Schlüssel muss gesichert sein. Ein Wechsel verschlüsselt den Bestand nicht neu; der alte Schlüssel muss
  weiter lesen können.
- Der Fehlertext am Durchlauf ist auf 16 000 Byte gekürzt, damit er verschlüsselt in die Spalte passt. Der ganze
  Text steht im Verlauf.
- Der Port schützt die Tabellen der Engine, nicht das Log und nicht die Queue der Host-App. Von
  Datenbankfehlern stehen in Log und Verlauf nur Klasse, SQLSTATE und Fehlernummer (`DatabaseFailure`), denn auch
  die Meldung des Treibers nennt Werte; Mails gehen in Laravel als verschlüsselter Job in
  die Queue (ADR 20). Was der Host selbst loggt oder einreiht, bleibt seine Sache (`docs/betrieb.md`).
- Klartext nimmt die Ablage weiterhin an (alte Zeilen). Wer in die Datenbank schreiben kann, kann also einen
  verschlüsselten Inhalt durch lesbaren ersetzen.
- Die lesbaren IDs sind nicht gegen Änderungen in der Datenbank geschützt.
- `ContentCipherTest` geht jeden schreibenden Weg und durchsucht danach alle Tabellen; eine neue Tabelle mit
  Inhalten fällt dort auf. `SealedActorEraserTest` wiederholt alle Tests von ADR 21 mit Verschlüsselung.
