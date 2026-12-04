# 14. Schritt «API-Aufruf» mit JSON-Schema-Payload

Status: akzeptiert (2026-12-04, 3.4.0)

## Kontext

REST-Verbindungen kannten bis 3.3 nur REST-Datenmodelle (ADR 10): flache Felder mit
Punkt-Pfaden, gelesen und geschrieben über Laden, Suchen, Ändern, Anlegen. Viele APIs
erwarten aber einen verschachtelten Payload mit Objekten und Arrays, von denen vieles
optional ist. Ein optionales Feld, dessen Variable leer ist, soll **nicht** gesendet
werden, auch kein leeres optionales Objekt oder Array.

Gesucht war eine Library, die einen Payload aus einem JSON Schema und einer
Feld-Zuordnung baut und leere optionale Teile weglässt. Es gibt keine:

- Validatoren (opis/json-schema, justinrainbow/json-schema) prüfen nur.
- Mapping-Sprachen (JSONata, JMESPath) bilden ab, kennen aber kein Schema; die PHP-Umsetzung
  von JSONata ist eine frühe 0.x-Version, und wir hätten eine zweite Ausdruckssprache neben
  der Symfony ExpressionLanguage.
- Formular-Bausteine im Browser (JSON Forms, ngx-formly, ngx-schema-form) erzeugen
  Formulare für Werte, keine Zuordnung zu Variablen, und brauchen Angular Material, zone.js
  oder kennen nur Draft-07.
- Vorlagen (Twig, Liquid) erzeugen Text; gültiges JSON und das Weglassen hängen dann an
  jeder einzelnen Vorlage.

## Entscheid

**Endpunkte an der Verbindung.** Ein Endpunkt (`wf_rest_endpoint`, Migration
`3.4.0-001`) gehört zu einer Verbindung und hat Methode, Pfad mit Parametern
(`/kunden/{kundeId}`), bei POST/PUT/PATCH optional ein JSON Schema des Payloads und die
Antwort-Felder (Name und Pfad), die ein Ablauf übernehmen darf. Wie bei den Modellen gibt
es kein «alles aus der Antwort».

**Schritt «API-Aufruf»** (`api_call`): Endpunkt wählen, Pfad- und Query-Parameter und die
Felder des Schemas belegen, Ergebnis-Variable. In den Kontext kommen `<as>Status`,
`<as>Ok` und `<as>_<feld>` je Antwort-Feld. Ein 404 ist ein Ergebnis, auf das der Ablauf
verzweigen kann; 408/425/429/5xx und Netzfehler werden wiederholt (Q-01), andere 4xx und
ein ungültiger Payload lassen den Schritt sofort fehlschlagen.

**Eigener PayloadBuilder, opis/json-schema zur Prüfung.** Der Builder läuft Schema und
Zuordnung gemeinsam ab:

- Text mit genau `{{variable}}` übernimmt den Wert mit Typ, sonst wird der Text gefüllt.
  Danach wird in den Typ des Schemas umgewandelt («42» → 42, «ja» → true).
- Objekte werden verschachtelt zugeordnet; Arrays mit festen Einträgen
  (`{"items": […]}`) oder je Element einer Listen-Variable
  (`{"each": "{{liste}}", "item": …}`, im Element `{{item.feld}}`). Ganze Arrays oder
  Objekte lassen sich mit `{{variable}}` übernehmen.
- **Weglassen:** nicht gesetzt, `null` und leerer Text gelten als leer. Leere Felder fehlen
  im Payload, ebenso Objekte, Arrays und Array-Einträge, die danach leer sind. `false` und
  `0` sind Werte. Ein Pflicht-Objekt oder -Array bleibt leer stehen; fehlt ein
  Pflicht-Wert, meldet das die Prüfung. Ein `default` des Schemas setzt der Builder nicht
  ein – das ist Sache der API.

Danach prüft opis/json-schema (Draft 2020-12, Apache-2.0) den fertigen Payload. Die
Fehler nennen Pfad und Regel (`«adresse.ort» fehlt`), **nie Werte**: Verlauf und Log
können Personendaten sonst weitertragen.

**Unterstützte Schemas.** Alles, was sich Feld für Feld zuordnen lässt: `type`,
`properties`, `required`, `items`, interne Referenzen (`#/$defs/…`) und alle Prüfregeln.
Varianten (`oneOf`, `anyOf`, `allOf`, `not`, `if`, `patternProperties`, `prefixItems`)
und externe Referenzen werden beim Speichern abgewiesen; sie bräuchten eine Auswahl im
Editor, die es nicht gibt.

**Editor.** Eigenes Mapping-Formular statt fremdem Formular-Baustein: Schema als Baum mit
Pflicht-Markierung, je Feld Variable oder eigener Wert, Arrays fest oder aus Liste, und
eine Vorschau des Payloads mit derselben Weglass-Regel. Beim Speichern prüft die Engine
(`ApiCallStepRule`), dass der Endpunkt existiert und Pfad-Parameter und Pflichtfelder belegt
sind.

## Folgen

- Neue Abhängigkeit opis/json-schema (mit opis/string, opis/uri), Apache-2.0.
- Host-Apps registrieren `api_call` und `ApiCallStepRule` und geben `DataSourceAdmin` und
  `DataSources` die Endpunkt-Ablage (`PdoDataSourceStore` erfüllt sie). Ohne sie bleibt
  alles wie in 3.3.
- Endpunkte sind wie Modelle nicht versioniert. Gelöscht werden kann ein Endpunkt auch,
  wenn ein Ablauf ihn nennt; das fällt beim nächsten Speichern des Ablaufs und im
  Durchlauf (dauerhafter Fehler) auf.
- Der Editor rechnet die Vorschau selbst; massgeblich ist der Builder der Engine.
