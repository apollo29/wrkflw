# Vertrag der Schritt-UI

Was eine Oberfläche über einen Schritt weiss, was sie anzeigt und was sie der Engine schickt.
Der Vertrag gilt für den mitgelieferten Client und für eigene Oberflächen einer Host-App.

- Schema: [`schema/step-ui.v1.json`](schema/step-ui.v1.json), Version **1.1** (JSON Schema 2020-12)
- Hintergründe: [ADR 19](adr/0019-client-architektur-v4.md)

## `ui` in der Definition

Die Wurzel des Schemas ist das Objekt `ui` eines Schritts:

```json
{
  "title": "Spesen erfassen",
  "description": "Bitte vollständig ausfüllen.",
  "fields": [
    { "name": "betrag", "label": "Betrag", "type": "text", "required": true },
    { "name": "iban", "label": "IBAN", "type": "text", "sensitive": true },
    { "name": "beleg", "label": "Beleg", "type": "file", "handler": "beleg_pdf" },
    { "name": "bestaetigt", "label": "Angaben stimmen", "type": "boolean", "required": true }
  ]
}
```

| Angabe | Bedeutung |
| --- | --- |
| `title` | Überschrift, sonst der Name des Schritts; an einer Freigabe der Titel in «Meine Freigaben» |
| `description` | Erklärung, reiner Text |
| `fields` | Felder in Anzeigereihenfolge, nur an interaktiven Schritten |
| `template` | ID einer Seitenvorlage über den Feldern |
| `back` | `true` erlaubt «Zurück» |
| `public`, `showSensitive` | Angaben für die öffentliche Seite der Host-App; die Engine reicht sie nur durch |

`templateId`, `events` und `eventLabels` stammen aus 2.x. Neue Definitionen verwenden `template`
und `label` am Übergang.

### Felder

| Angabe | Bedeutung |
| --- | --- |
| `name` | Pflicht. Schlüssel im Kontext; Namen mit `__` gehören der Engine |
| `label` | Beschriftung, sonst `name` |
| `type` | siehe unten, Standard `text` |
| `required` | Pflichtfeld ([ADR 15](adr/0015-pflichtfelder.md)) |
| `sensitive` | heikles Feld ([ADR 18](adr/0018-freigaben.md)): die API gibt den Wert nicht aus |
| `handler` | nur `file`: Prüfung der Host-App |
| `options` | Auswahl bei `select`, sonst Beschriftungen zu Werten, siehe unten |

`required` und `sensitive` gelten nur bei genau `true`; der Text `"true"` zählt nicht.

| `type` | Darstellung | Wert im Ereignis |
| --- | --- | --- |
| `text` | Eingabefeld | Text |
| `boolean` | Kästchen | `true` oder `false` |
| `file` | Datei-Auswahl | Wert, den der Upload der Host-App liefert |
| `display` | Wert aus dem Kontext, ohne Eingabe | nichts |
| `date` (1.1) | Datumsfeld | Text `JJJJ-MM-TT` |
| `number` (1.1) | Textfeld mit Zahlentastatur | Text oder Zahl |
| `select` (1.1) | Auswahlliste aus `options`, erste Zeile leer | Wert der Option als Text |
| jede andere Art | wie `text` | Text |

### Datum, Zahl und Auswahl (ab 1.1)

Die Engine prüft diese drei Arten bei jedem Ereignis ([ADR 27](adr/0027-feldarten.md)). Was nicht passt, lehnt sie mit
422 `input_rejected` am Feld ab und speichert es nicht; der frühere Wert bleibt, die übrigen Angaben gelten.

| `type` | angenommen | gespeichert |
| --- | --- | --- |
| `date` | ein Tag, den es gibt, als `1990-02-03` | derselbe Text |
| `number` | `12`, `-3`, `12.5` oder `12,5`, höchstens 14 Stellen; keine Tausendertrennzeichen, kein `1e3` | eine Zahl: `12.5` |
| `select` | ein Wert aus `options` | dieser Wert, wie er dort steht: Text, Zahl oder `true`/`false` |

- Leer ist erlaubt, ausser am Pflichtfeld. `0` und eine Option mit dem Wert `false` gelten als ausgefüllt.
- Geprüft wird auch, was schon im Kontext steht und nicht mitkommt, etwa ein Startwert aus einem öffentlichen Link. Ist es
  ungültig, kommt die Meldung am Feld, und der Wert wird geleert. Zeigt eine Oberfläche ein freiwilliges Feld nicht, geht es
  beim nächsten Absenden also weiter.
- An Knöpfen mit `skipRequired` fällt Ungültiges ohne Meldung weg; was schon im Kontext steht, bleibt dort unverändert.
- Ein `select` ohne brauchbare `options` ist ein Textfeld. Ein Feld `otpCode` ist es immer.
- Die Oberfläche zeigt eine abgelehnte Eingabe weiter an. Ein Datumsfeld des Browsers kann das nicht; dort hilft für diesen
  Fall ein Textfeld.
- Die Zahlentastatur von iPhones hat kein Minus. Wo negative Zahlen vorkommen, passt ein Feld `text` besser.
- `{{feld}}` in Mails und Vorlagen zeigt den gespeicherten Wert, also `1990-02-03` und nicht die Beschriftung.
- Beispiele für eigene Oberflächen: [`schema/field-values.examples.json`](schema/field-values.examples.json).

### Beschriftungen (`options`)

An einem `select` ist `options` die Auswahl. An allen anderen Arten beschriftet es nur Werte, etwa an einem
Anzeigefeld oder in der Freigabe.

| Form | Bedeutung |
| --- | --- |
| `{"reise": "Reise"}` | Wert → Text |
| `[{"value": "reise", "label": "Reise"}]` | dasselbe als Liste; ohne `label` gilt der Wert |
| `["Nein", "Ja"]` | Text → **Position**: dasselbe wie `{"0": "Nein", "1": "Ja"}`. **An einem `select`** ist der Text selbst der Wert |

- Die API gibt `{"0": "Nein", "1": "Ja"}` als `["Nein", "Ja"]` aus, weil PHP beides gleich ablegt.
  Weil ein einfacher Text für seine Position steht, bleibt die Zuordnung gleich.
- `["1", "2", "3"]` beschriftet also den Wert `1` mit «2». Wer Werte selbst nennen will, nimmt
  `{value, label}`; für Zahlen und `true`/`false` ist das immer die klarste Form.
- An einem `select` nimmt man darum auch für die Werte `0`, `1`, … die Form `{value, label}`: `{"0": "Nein", "1": "Ja"}`
  käme als `["Nein", "Ja"]` zurück und böte «Nein» und «Ja» als Werte an. Leere und doppelte Werte lässt die Auswahl weg.
  Der Editor schreibt immer `{value, label}`.
- Verglichen wird als Text: `1` und `"1"` sind gleich, `true` ist `"true"`.
- Ein Wert ohne Beschriftung erscheint unverändert.
- Beispiele, die Web Component, Angular-Runner und PHP-Renderer gemeinsam prüfen:
  [`schema/options.examples.json`](schema/options.examples.json).

## Anzeigen und absenden

`GET /instances/{id}/current-step` liefert den aktuellen Schritt (`#/$defs/currentStep`):

| Lage | Anzeige |
| --- | --- |
| `finished` | Ende; `status` sagt, wie (`completed`, `failed`, `cancelled`, `rejected`) |
| `interactive` und `status: waiting_event` | Formular aus `ui`, ein Knopf je Eintrag in `events`, «Zurück» bei `canGoBack` |
| `type: approval` und `status: waiting_event` | wartet auf eine Freigabe; `approval` nennt ID, Rolle, Stufe und Frist |
| `type: tasks` und `status: waiting_event` | wartet auf Aufgaben; `tasks` nennt den Stand (`done`, `total`) |
| `status: running` | läuft im Hintergrund, nach kurzer Zeit neu abfragen |
| sonst | wartet auf Zeit oder einen verknüpften Ablauf |

Felder füllt die Oberfläche aus `context` vor. Heikle Werte stehen dort nur, solange genau
dieses Formular offen ist.

Ein Knopfdruck ist `POST /instances/{id}/events` mit `#/$defs/eventRequest`:

```json
{ "event": "einreichen", "payload": { "betrag": "120", "iban": "CH93…", "bestaetigt": true } }
```

- Der Header `Idempotency-Key` ist je Knopfdruck neu und bleibt bei einer Wiederholung nach einem
  Netzfehler gleich. Ein Doppelklick wirkt so einmal.
- 422 `input_rejected` (`#/$defs/inputRejected`) nennt Meldungen je Feld. Der Schritt bleibt offen,
  die Meldung gehört an das Feld, auch an Kästchen und Datei-Felder.
- Die Oberfläche kennzeichnet Pflichtfelder, geprüft wird in der Engine.

## Freigaben

An einem Schritt der Art `approval` gibt es keine Knöpfe aus `events`; entschieden wird über die
Freigabe ([`freigaben.md`](freigaben.md)).

| Was | Route | Schema |
| --- | --- | --- |
| Meine Freigaben | `GET /approvals` | `#/$defs/approvalList` |
| Detail | `GET /approvals/{id}` | `#/$defs/approval` |
| Entscheid | `POST /approvals/{id}/approve`, `…/reject` | `#/$defs/decisionRequest` |

- `fields` enthält die eingereichten Angaben mit Beschriftung. Ein Eintrag hat entweder `value`
  oder `hidden: true`. Bei `hidden` zeigt die Oberfläche, dass ein Wert verborgen ist; ob das Feld
  ausgefüllt wurde, sagt die API nicht.
- Entscheiden bietet die Oberfläche nur bei `canDecide` an. Sonst erklärt sie `blockedReason`:

  | `blockedReason` | Grund |
  | --- | --- |
  | `submitter` | selbst eingereicht |
  | `other_level` | schon eine andere Stufe entschieden |
  | `role` | Rolle fehlt (nur Admins sehen die Freigabe trotzdem) |
  | `not_open` | schon entschieden, abgebrochen oder neu angefragt |

- Bei `rejectContinues` (1.1) geht es nach einer Ablehnung auf einem eigenen Weg weiter; sonst endet der Durchlauf damit. Das gehört in
  die Rückfrage vor dem Ablehnen.
- `previous` sind frühere Entscheide mit Person, Zeit und Kommentar.
- Der Kommentar ist freiwillig und höchstens 2000 Zeichen lang.

## Aufgaben

An einem Schritt der Art `tasks` sind mehrere Aufgaben zugleich offen ([`aufgaben.md`](aufgaben.md)). Knöpfe aus `events` gibt es nicht;
nach der letzten geht der Durchlauf von selbst weiter.

| Was | Route | Schema |
| --- | --- | --- |
| Meine Aufgaben | `GET /tasks` | `#/$defs/taskList` |
| Aufgaben eines Durchlaufs | `GET /instances/{id}/tasks` | `#/$defs/instanceTasks` |
| Erledigen | `POST /tasks/{id}/complete` | `#/$defs/completeTaskRequest` |

- «Erledigen» bietet die Oberfläche nur bei `canComplete` an; in «Meine Aufgaben» gilt es für jede Zeile.
- `round` zählt, wie oft der Durchlauf an einem solchen Schritt ankam; `done` und `total` gelten für die neueste Runde.
- `doneBy` und `comment` fehlen ohne Admin-Recht.

## Regeln für Oberflächen

1. **Unbekanntes übergehen.** Neue Angaben kommen in 1.x dazu; eine Oberfläche darf daran nicht
   scheitern.
2. **Beim Speichern nichts verlieren.** Wer Definitionen bearbeitet, erhält jede Angabe, auch
   unbekannte und solche, die er nicht anzeigt: Ohne `sensitive` gäbe die API den Wert aus. Der
   mitgelieferte Editor reicht Unbekanntes unverändert durch. Eigene Angaben gehören in `ui`
   (auch an die Felder darin) oder `config`: An anderen Stellen verwirft sie die Engine beim
   Speichern.
3. **Alles escapen.** Titel, Beschriftungen und Werte sind Text, nie HTML. Eine Seitenvorlage ist
   HTML: Werte darin escapen, das Ergebnis bereinigen.
4. **Nachsichtig lesen.** Die Engine prüft `ui` beim Speichern nicht gegen das Schema; alte
   Definitionen können abweichen. Einträge ohne gültigen Namen weglassen, fehlende Texte ersetzen.

## Versionen

Der Vertrag hat eine eigene Version, unabhängig von Engine und Client.

| Änderung | Version |
| --- | --- |
| neue freiwillige Angabe, neue bekannte Feldart | 1.x, gleiche Datei |
| Angabe entfernt, umbenannt oder mit anderer Bedeutung, neue Pflicht für Oberflächen | neue Datei `step-ui.v2.json`, nur mit einer neuen Hauptversion der Engine |

Neue Werte in `status`, `type` eines Schritts oder `blockedReason` können ebenfalls in 1.x
dazukommen; eine Oberfläche zeigt für unbekannte einen allgemeinen Text.

In PHP prüfen (`opis/json-schema` bringt die Engine mit):

```php
$validator = new Opis\JsonSchema\Validator();
$validator->resolver()->registerFile(
    'urn:apollo29:wrkflw:step-ui:1',
    'vendor/apollo29/workflow-engine/docs/schema/step-ui.v1.json',
);
$result = $validator->validate($ui, 'urn:apollo29:wrkflw:step-ui:1');   // $ui als Objekt, nicht als Array
```

Ein Teil des Vertrags: `'urn:apollo29:wrkflw:step-ui:1#/$defs/currentStep'`.
