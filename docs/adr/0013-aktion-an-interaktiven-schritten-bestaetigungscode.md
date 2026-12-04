# 13. Aktion an interaktiven Schritten, Bestätigungscode

Status: akzeptiert (2026-12-03, 3.2.0)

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
