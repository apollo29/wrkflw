# 27. Datum, Zahl und Auswahl: Der Server prüft die Werte

Status: akzeptiert (2026-12-23, 4.1, #106).

## Kontext

Eingabefelder gab es als Text, Ja/Nein und Datei. Ein Geburtsdatum oder ein Betrag kam als beliebiger Text in den Kontext
und fiel erst in einer Bedingung, einem Datenmodell oder einem API-Aufruf auf. Eine Auswahl liess sich gar nicht anbieten.

## Entscheid

- **Drei neue bekannte Arten:** `date`, `number`, `select`. Sie gelten auch für Definitionen, die sie schon nannten; bisher
  erschienen sie als Textfeld ohne Prüfung.
- **Geprüft wird in der Engine** (`FieldValueCheck`), zusammen mit den Pflichtfeldern (ADR 15), also vor der Aktion und für
  jede Oberfläche gleich. Alle Fehler kommen auf einmal: 422 `input_rejected`, Meldung je Feld.
- **Ungültiges wird nicht gespeichert.** Der frühere Wert bleibt, gültige Angaben daneben gelten. Das Formular zeigt die
  falsche Eingabe weiter. Knöpfe mit `skipRequired` gehen weiter und verwerfen Ungültiges.
- **Auch vorhandene Werte der Formularfelder** prüft das Absenden, wenn sie nicht mitkommen. Startwerte hat sonst niemand
  geprüft; bei einem öffentlichen Link stammen sie aus der Adresse. Ein ungültiger wird am Feld gemeldet und zugleich
  geleert. So bleibt niemand stecken, dessen Oberfläche das Feld nicht zeigt: Ein freiwilliges Feld hält nur einmal auf, ein
  Pflichtfeld wie jedes leere. Kommt das Feld mit, bleibt der alte Wert, denn dort lässt er sich berichtigen.
- **Gespeichert wird eindeutig:** Datum als `JJJJ-MM-TT`, Zahl als JSON-Zahl (Eingabe mit Punkt oder Komma), Auswahl als
  Wert der Option mit seinem Typ. Leer bleibt leer.
- **Nichts erraten, nichts runden:** `1'000`, `1.000,50` und `1e3` lehnt die Engine ab, Zahlen mit mehr als 14 Stellen ebenso:
  So viele gibt PHP in seiner Voreinstellung unverändert als Text aus, etwa in einer Mail. Ganze Zahlen im JSON der API
  dürfen länger sein, bis 9007199254740991.
- **Auswahl:** Werte und Beschriftungen stehen in `options`. Ein einfacher Text in der Liste ist hier Wert und Beschriftung
  zugleich; bei allen anderen Arten steht er weiterhin für seine Position. Ohne brauchbare Optionen ist das Feld ein
  Textfeld.
- **Zahl als Textfeld mit Zahlentastatur** statt `type="number"`: Dieses liefert bei einer falschen Eingabe nichts, verschluckt
  je nach Sprache das Komma und ändert sich beim Scrollen.
- **`otpCode` bleibt Text,** welche Art das Feld auch nennt: Ein Bestätigungscode darf mit 0 beginnen.

## Folgen

- Eine Zahl steht als Zahl im Kontext, nicht mehr als Text. `==`, `<` und `>` in Bedingungen wirken wie bisher; `===` mit einem
  Text trifft nicht mehr zu.
- `{{feld}}` in Mails und Vorlagen zeigt den gespeicherten Wert, die Freigabe das Datum in der Sprache der Seite und die
  Beschriftung der Auswahl.
- Knöpfe mit `skipRequired` lassen vorhandene Werte stehen, wie sie sind; ein späterer Schritt kann sich nach ihnen nicht
  darauf verlassen. Dasselbe gilt für Werte, die in keinem Formular als Feld stehen.
- PHP und TypeScript lesen Optionen nach denselben Beispielen: `docs/schema/options.examples.json`. Was der Server annimmt
  und wie er es speichert, zeigt `docs/schema/field-values.examples.json`.

Erwogen: neue Regeln nur für Felder, die der neue Editor angelegt hat. Dieselbe Angabe bedeutete dann zweierlei, und der
Server nähme bei der einen Hälfte weiter alles an.
