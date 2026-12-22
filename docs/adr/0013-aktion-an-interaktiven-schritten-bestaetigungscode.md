# 13. Aktion an interaktiven Schritten, Bestätigungscode

Status: akzeptiert (2026-12-03, 3.2.0); Bremse für Mails in 3.3 nachgeschärft (siehe Nachtrag)

## Kontext

Abläufe sollen eine Person per Einmal-Code bestätigen: Sie gibt eine Kennung ein (E-Mail
oder Nummer), die Engine sucht dazu einen Datensatz, schickt an dessen E-Mail-Adresse einen
Code, und erst mit dem richtigen Code geht es weiter.

Bis 3.1 führten nur automatische Schritte Aktionen aus, und es gab kein «Eingabe
abgelehnt, Schritt bleibt». Ein falscher Code hätte sich nur über einen Umweg aus
automatischen Schritten und Rücksprüngen abbilden lassen — mit einer Meldung, die nicht am
Feld steht, und einem Verlauf voller Schleifen.

## Entscheid

**Aktion an interaktiven Schritten.** Ein interaktiver Schritt darf eine `action` tragen.
Sie läuft beim Ereignis, nachdem die (gefilterten, ADR 6) Eingaben im Kontext sind, und
bevor der Übergang gewählt wird. `actionOn` nennt die Ereignisse, bei denen sie läuft
(Standard: alle); «Neuen Code anfordern» soll den leeren Code nicht prüfen.

**Ablehnen.** `ActionResult::reject(fieldErrors, context)`: Die Engine übernimmt den
Kontext (etwa den Zähler der Versuche), speichert, lässt den Schritt stehen und wirft
`InputRejectedException`. Die API antwortet 422 `input_rejected` mit `details.fields`
(Feld → Meldungen), dem Format der übrigen Formularfehler. Ein abgelehntes Ereignis gilt
als nicht angewendet: derselbe Idempotenz-Schlüssel darf es erneut versuchen.

**Technische Fehler** einer solchen Aktion ändern den gespeicherten Durchlauf nicht und
gehen als 503 `action_failed` an den Aufrufer, ohne Einzelheiten. Ein Wiederholungs-Timer
wie bei automatischen Schritten hälfe der Person nicht, die gerade auf eine Antwort wartet.

**Bestätigungscode** als zwei Aktionen mit eigener Karte im Editor:
- `otp_request` (Tabelle, Suchfeld, E-Mail-Feld, Vorlage, Gültigkeit) sucht mit
  `DataGateway::find()` genau einen Datensatz und schickt einen 6-stelligen Code. Gibt es
  keinen eindeutigen Datensatz mit Adresse, geht keine Mail hinaus, nach aussen sieht es
  gleich aus: wer Kennungen ausprobiert, erfährt nicht, welche es gibt. Innerhalb von 60 s
  geht an dieselbe Kennung keine zweite Mail.
- `otp_verify` prüft den Code (Ablauf, Versuche je Code) und liest wie der Datencheck die
  ID und gewählte Felder des Datensatzes in den Kontext.

**Was die Engine nicht verlässt:** Der Code steht nur im lokalen Render-Kontext der Mail.
Gespeichert wird ein HMAC mit Salz unter dem internen Schlüssel `__otp`, den weder API noch
Platzhalter noch Verlauf zeigen; der Verlauf nennt seit 3.2 auch keine internen
Ergebnis-Namen mehr. Der eingegebene Code wird im Kontext sofort geleert. Meldungen am
Feld enthalten keine Daten.

## Folgen

- Die Host-App bestimmt, welche Tabellen und Felder es gibt; die Engine sucht nur über
  Datenmodelle (F-110 ff.). Ob der Vergleich Gross-/Kleinschreibung beachtet, hängt an der
  Persistenz (MariaDB mit `_ci`-Kollation: nein; Arbeitsspeicher: ja).
- Die Missbrauchsbremse gegen viele Anfragen (Rate-Limit je IP oder Link) liegt bei der
  Host-App; die Engine begrenzt Versuche je Code und Mails je Kennung.
- Weitere Aktionen an interaktiven Schritten sind möglich (etwa eine Prüfung gegen einen
  Dienst), ohne die Engine zu ändern.

## Nachtrag 3.3 (2026-12-04): Bremse über Durchläufe hinweg

Eine Sicherheitsprüfung hat gezeigt, dass sich die Sperre von 60 s umgehen liess. Sie stand
nur unter `__otp` im Kontext des Durchlaufs und galt für den Hash der zuletzt eingegebenen
Kennung. Wer zwischen zwei Kennungen wechselte (A, B, A …) oder neue Durchläufe startete,
löste jedes Mal eine Mail an A aus. Auch ohne Wechsel ging dauerhaft eine Mail pro Minute an
dieselbe Adresse, weil eine Obergrenze pro Stunde fehlte. Empfänger sind nur Adressen aus
den Daten der Host-App: Der Schaden ist Spam und der Ruf des Absenders, kein Datenabfluss.

**Entscheid:** Die Sperre bleibt in der Engine, die laut «Folgen» die Mails je Kennung
begrenzt. Sie zieht aber aus dem Durchlauf aus. Ein neuer Port `OtpThrottleInterface`
vermerkt erlaubte Sendungen über Anfragen und Durchläufe hinweg; `PdoOtpThrottle` legt sie
in `wf_otp_throttle` ab (Migration `3.3.0-001-otp-throttle.sql`, auch in `schema.sql`).

- `otp_request` fragt den Port vor jeder Mail, unabhängig vom Zustand des Durchlaufs.
  Grenzen: je Kennung und je Adresse eine Mail pro `RESEND_SECONDS` (60 s), je Adresse
  höchstens `MAX_PER_HOUR` (5) in der letzten Stunde, gleitend gezählt.
- Der Port sieht nur SHA-256-Hashes: die Kennung zusammen mit Tabelle und Suchfeld, die
  Adresse klein geschrieben. Klartext steht nirgends, und eine Zeile lebt höchstens eine
  Stunde. Die Hashes sind ohne geheimen Schlüssel gebildet: Wer die Tabelle liest und eine
  Adresse vermutet, kann die Vermutung prüfen. Das nehmen wir hin, weil dieselbe Adresse
  ohnehin in der Datenbank der Host-App steht und die Zeile nach einer Stunde verschwindet.
- Prüfen und Vermerken sind ein Schritt (`acquire`), damit parallele Anfragen die Grenzen
  nicht gemeinsam überschreiten. Abgelehnte Anfragen zählen nicht. Sonst hielte ein
  Angreifer mit einer Anfrage pro Minute die Sperre für eine Adresse dauerhaft zu, und die
  Person bekäme nie einen Code. Eine vermerkte Sendung bleibt vermerkt, auch wenn der
  Versand scheitert: im Zweifel lieber keine zweite Mail.
- Gebremst geht keine Mail hinaus, und nach aussen sieht es aus wie bei einer unbekannten
  Kennung. Galt im selben Durchlauf schon ein Code für dieselbe Kennung, gilt er weiter.
- **Zielkonflikt:** Die Obergrenze je Adresse kennt den Anfragenden nicht. Wer die Kennung
  einer Person kennt, kann ihr Kontingent laufend aufbrauchen, mit einer Anfrage alle zwölf
  Minuten. Solange er das tut, bekommt die Person über diesen Ablauf keinen neuen Code; die
  Mails erreichen sie zwar, gelten aber nur in den Durchläufen des Angreifers. Das nehmen
  wir hin: Statt beliebig vieler Mails gehen höchstens fünf pro Stunde hinaus, und eine
  Meldung «gebremst» würde verraten, dass die Kennung existiert. Eine Grenze je
  Anfragendem (IP, Sitzung) kann nur die Host-App ziehen, vor der Aktion wie das Limit je
  Link in der Coach-Admin; sie dämpft auch diesen Fall. *Seit 3.5 gelöst, siehe
  Nachtrag 3.5.*
- Der Parameter ist optional, damit bestehende Host-Apps unverändert weiterlaufen (Q-10).
  Ohne ihn gilt nur die Sperre im Kontext wie in 3.2.0. Host-Apps mit öffentlichen Links
  sollten `PdoOtpThrottle` oder eine eigene Umsetzung übergeben.

**Verworfen:**
- Sperre weiter im Kontext, nur je Kennung statt für die zuletzt eingegebene: hilft nicht
  gegen neue Durchläufe.
- Sperre allein bei der Host-App (Rate-Limit je Link): Die Host-App kennt die Adresse
  nicht, über viele Links oder Durchläufe ginge die Mail weiter an dieselbe Person. Eine
  Bremse je Link bleibt daneben sinnvoll.
- Ein Zähler je Schlüssel mit Zeilensperre (`SELECT … FOR UPDATE`): mehr Sperrlogik für
  denselben Zweck. Eine Zeile je Sendung reicht und räumt sich selbst auf.

## Nachtrag 3.5 (2026-12-04): Grenze je Anfragendem

Der Zielkonflikt aus 3.3 wiegt schwerer als angenommen. Wer die Kennung einer Person kennt
(oft nur ihre E-Mail-Adresse), drückt fünfmal «Code senden» und sperrt sie für eine Stunde
aus. Das geht mit wenig Aufwand und ist kaum zu bemerken.

**Entscheid:** Die Obergrenze je Stunde zählt je Adresse **und Anfragendem**. Wer fremde
Kennungen eingibt, braucht nur sein eigenes Kontingent auf.

- Neuer Port `RequestOriginInterface`: Die Host-App nennt den Anfragenden der laufenden
  Anfrage, etwa die IP (bei IPv6 das /64). Die Engine gibt ihn nur als Hash weiter. Ohne
  Port oder ohne Wert (Cron, Kommandozeile) ist er leer, und alle teilen sich ein
  Kontingent wie in 3.3.
- Neuer Port `RequesterAwareOtpThrottleInterface extends OtpThrottleInterface` mit
  `acquireFrom(…, $requesterKey, …, $perRequesterHour, $perHour)`. `otp_request` nutzt ihn,
  wenn die Bremse ihn umsetzt: je Adresse und Anfragendem höchstens `MAX_PER_HOUR` (5), je
  Adresse insgesamt höchstens `MAX_PER_HOUR_OVERALL` (20), gegen Spam über viele
  Anschlüsse. Die Sperre von 60 s je Kennung und je Adresse gilt weiter für alle.
- `PdoOtpThrottle` setzt ihn um, mit der neuen Spalte `requester_key` (Migration
  `3.4.0-001-otp-requester.sql`, auch in `schema.sql`). Sein `acquire()` aus 3.3 zählt wie
  bisher alle zusammen.
- Gebremst sieht es nach aussen weiter aus wie eine unbekannte Kennung.
- Restrisiko: Wer über mehrere Anschlüsse verfügt, kann die Person weiterhin aussperren,
  braucht dafür aber vier verschiedene (4 × 5 = 20) statt eines. Dagegen hilft nur ein
  Limit der Host-App vor der Aktion.

**Verworfen:**
- Die Signatur von `OtpThrottleInterface::acquire` ändern: Der Port ist mit 3.3 veröffentlicht,
  das wäre eine neue Hauptversion (Q-10). Umsetzungen von 3.3 laufen unverändert weiter und
  bekommen wie bisher `MAX_PER_HOUR` je Adresse.
- Grenze je Anfragendem allein bei der Host-App: Die Host-App kennt die Adresse nicht. Sie
  könnte nur alle Code-Mails eines Anschlusses bremsen, nicht die an eine Person.
- Eine Meldung «gebremst»: verriete, dass die Kennung existiert.

## Nachtrag 3.7.1 und 4.0.1: Fehler bei `otp_request`

**Entscheid:** Auch ein Fehler ändert nichts daran, was nach aussen sichtbar ist.

- Die Vorlage liest die Aktion vor der Suche. Fehlt sie, scheitert der Schritt mit 503 `action_failed`.
- Was nach der Suche scheitert (Bremse, Platzhalter, Versand), steht nur im Log: `workflow.otp_mail_failed` mit der
  Klasse des Fehlers, ohne seinen Text, weil er oft die Adresse nennt. Der Ablauf geht weiter.
- Ohne `logger` geht der Eintrag ins Fehlerprotokoll von PHP. Still darf er nicht verschwinden.
- **Folge:** Bei gestörtem Versand sieht die Person keinen Fehler. Betreiber überwachen das Log.
