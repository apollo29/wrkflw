# 19. Client-Architektur 4.x: Web Components, Vertrag der Schritt-UI

Status: akzeptiert (2026-12-21, 4.0, #45). Ergänzt ADR 12 und löst dessen Punkt «Eine
API-Schicht» ab, sobald die Angular-Wrapper stehen (Teil 5, siehe unten). Die Mindestversion aus
ADR 12 bleibt: `@apollo29/workflow-client` verlangt auch in 4.x Angular ≥ 22, die Elemente
brauchen kein Angular.

## Kontext

Der Client 3.x ist eine Angular-Library (ADR 12). Für 4.0 soll wrkflw auch in Hosts mit Blade,
Hotwire (Turbo, Stimulus) und Lit laufen (#47). Solche Hosts müssten heute die
Angular-Laufzeit mitliefern oder die Oberfläche nachbauen. Öffentliche Formulare (Links für
Personen ohne Konto) sollen zudem ohne JavaScript funktionieren. Angular-Hosts dürfen dabei
nichts verlieren: `@apollo29/workflow-client` behält seine API.

Dazu kommen die Freigaben (ADR 18), für die es noch keine Oberfläche gibt.

## Entscheid

### Web Components mit Lit als gemeinsame Basis

Neues Paket `@apollo29/workflow-elements` (`frontend/projects/workflow-elements`) mit Custom
Elements auf Lit 3:

| Element | Inhalt | Teil |
| --- | --- | --- |
| `<wf-runner>` | Durchlauf für Endnutzer | 2 |
| `<wf-approvals>`, `<wf-approval>` | «Meine Freigaben», Freigabe mit Entscheid-Dialog | 3a |
| `<wf-overview>`, `<wf-templates>` | Übersicht, Vorlagen | 3b |
| `<wf-editor>` | Editor | 4 |
| `<wf-instances>` | Durchläufe mit Status, Verlauf und Abbrechen | #76 |
| `<wf-publication-manager>` | Veröffentlichungen | #76 |
| `<wf-source-manager>` | Datenquellen: Verbindungen, Modelle, Endpunkte, Trigger | #76 |
| `<wf-admin-nav>` | Navigation der Verwaltung | #76 |

| Variante | Für | Gegen |
| --- | --- | --- |
| **A. Lit** (gewählt) | Läuft ohne Framework und in Angular; kleine Laufzeit; escapt Texte von sich aus; der erste Host nutzt Lit schon | Der Client wird Stück für Stück neu geschrieben |
| B. Angular Elements | Bestehender Code bleibt | Jeder Host lädt die Angular-Laufzeit; genau das soll wegfallen |
| C. Custom Elements ohne Bibliothek | Keine Abhängigkeit | Eigene Lösung für Rendern, Escapen und Aktualisieren |
| D. Zwei Oberflächen (Angular und Blade) | Jede passt genau | Doppelte Pflege, sie laufen auseinander |

Kein Tag-Name ist ein Selektor des Angular-Clients (dort `wf-workflow-runner`,
`wf-workflow-overview`, `wf-template-manager`, `wf-workflow-editor`, `wf-my-approvals`,
`wf-approval-detail`). Beide lassen sich
deshalb auf einer Seite verwenden.

### Drei Schichten

1. **Kern** ohne DOM und ohne Lit: Typen, API-Zugriff, Nachrichtenkatalog, Regeln wie
   `runner-model.ts` oder `definition-mapping.ts`. Der bestehende Code dieser Art ist schon frei
   von Angular und zieht hierher um; bis dahin bleibt er, wo er ist.
2. **Elemente** auf Lit.
3. **Angular-Wrapper** in `@apollo29/workflow-client`: gleiche Selektoren, Eingaben, Ausgaben,
   `provideWorkflowAdmin()` und Routen wie heute. Sie reichen einen API-Zugriff über den
   `HttpClient` hinein, damit Interceptors der Host-App weiter gelten. Der Wrapper lädt das Element
   erst im Browser nach; so bleibt es ein eigener Teil des Bundles, und Server-Rendering geht.
   Die Elemente sind eine gewöhnliche Abhängigkeit in genau derselben Version. Verworfen: sie in den
   Client einzupacken; ein Host mit beiden Paketen hätte sie doppelt.

Bis Teil 5 laufen die Angular-Komponenten unverändert; die Demo bleibt nach jedem Teil lauffähig.
Teil 5 geht je Komponente: zuerst der Runner, dann Übersicht und Vorlagen, zuletzt der Editor. Ob die
öffentliche API gleich bleibt, prüft `npm run api:check` an den gebauten Typen gegen
`public-api.txt`.

### Auslieferung

- Fertiges ESM-Bundle, Lit inbegriffen, einbindbar über `<script type="module">` oder eine
  Import-Map; dazu das npm-Paket. Ein Host baut nichts. Das Bundle hängt samt
  SHA-256-Prüfsumme auch am GitHub-Release, weil GitHub Packages selbst zum Lesen ein Token verlangt.
- Was TipTap braucht, ist ein eigener Einstieg: `wf-templates.js` (rund 530 KB, 165 KB gezippt)
  neben `wf-elements.js` (rund 110 KB). Wer nur den Runner braucht, lädt es nicht. Jeder Einstieg ist
  eine Datei für sich und bringt Lit selbst mit; das kostet wenig, und ein Host liefert keine
  Teildateien mit wechselnden Namen aus. Die Einstellungen liegen deshalb auf der Seite
  (`Symbol.for`), nicht im Modul: Ein Aufruf gilt für alle Einstiege.
- `<wf-editor>` ist der dritte Einstieg, `wf-editor.js` (rund 140 KB, 45 KB gezippt). Den
  HTML-Editor holt er erst für ein HTML-Feld aus `wf-templates.js` daneben, als einzige Datei, die
  ein Einstieg nachlädt. Verworfen: TipTap ein zweites Mal einzupacken. Fehlt die Datei, bleibt der
  Quelltext bearbeitbar.
- Die Verwaltung ist der vierte Einstieg, `wf-admin.js`, ohne TipTap (#76): Instanzen, Veröffentlichungen,
  Datenquellen und Navigation. Nur Admins brauchen sie, darum wächst `wf-elements.js` nicht mit.
- Engine, Elemente und Angular-Client tragen dieselbe Hauptversion.

### Einbinden

- **Attribute** für Einfaches (`api-base`, `instance-id`), **Properties und eine
  Konfigurationsfunktion** für Funktionen des Hosts (Header, Upload, Texte). CSRF-Token und
  Anmeldung kommen aus einer Funktion, damit sie nach einer Turbo-Navigation nicht veralten. Sie
  gehen wie in ADR 12 nur an `api-base`.
- **Ereignisse** als `CustomEvent` mit Präfix `wf-`, `bubbles` und `composed`, damit Stimulus
  sie weiter aussen empfangen kann.
- **Turbo:** `connectedCallback` startet, `disconnectedCallback` beendet Abfragen, Timer und
  Listener über einen `AbortController`. Beides darf mehrfach laufen. Der Inhalt steht im Shadow
  DOM; eine Seite aus dem Turbo-Cache enthält nur das leere Tag und lädt neu.

### Gestaltung

- Shadow DOM, offen. Von aussen gelten nur Custom Properties `--wfb-*` und `::part`. Teile sind
  Teil der API: umbenennen heisst neue Hauptversion.
- Keine festen Farben und keine eigene Schrift: Schrift und Textfarbe erbt das Element, ohne
  Token gelten die Systemfarben des Browsers (`Field`, `ButtonFace`, …).
- Spalten über Container Queries wie in ADR 12, nutzbar ab 320 px Breite.
- Stile über `adoptedStyleSheets`, damit eine strenge Content-Security-Policy keine Ausnahme braucht.
  Inline-Stile aus Vorlagen (Ausrichtung, Tabellenrahmen) setzt der HTML-Editor über das CSSOM.

### Sicherheit

- Texte aus Definitionen, Kontext und Eingaben gehen nur als Text in Templates.
- Einzige Stelle mit HTML ist die Seitenvorlage (`ui.template`). Angular bereinigt sie heute
  selbst, Lit nicht. Platzhalterwerte werden escapt, danach geht das Ergebnis durch DOMPurify.
  Ein Test lässt `unsafeHTML` an keiner anderen Stelle zu. Erlaubt sind Text, Gliederung, Tabellen, Bilder
  und Links, aber kein `class`: Im Shadow DOM gälten die Klassen des Runners, eine Vorlage könnte also
  Meldungen und Knöpfe nachahmen oder Text verstecken. Für PHP steht dieselbe Liste in
  `HtmlSanitizerInterface`.
- Die Vorschau in `<wf-templates>` zeigt den Inhalt einer Vorlage unverändert, aber in einem
  `iframe` mit `sandbox` ohne `allow-scripts`; darin läuft nichts.
- Heikle Felder zeigt die Oberfläche als verborgen. Den Wert bekommt sie gar nicht erst (ADR 18).

### Formulare ohne JavaScript

Ein Renderer in PHP (`WorkflowEngine\Form`, Teil 2) baut aus einem Schritt ein gewöhnliches
HTML-Formular, mit Vorlagen, die der Host überschreiben kann.

- Alle Werte werden escapt.
- Das CSRF-Feld liefert der Host über eine Schnittstelle; ohne sie erzeugt der Renderer kein
  Formular. So geht der Schutz nicht vergessen.
- Eingaben nimmt nur die Engine an, mit denselben Prüfungen wie über die API (ADR 6, 13, 15).
  Meldungen erscheinen am Feld.
- Er setzt auf `WorkflowApi::handle()` auf, nicht direkt auf die Engine: Zugriff, Guard, heikle
  Felder und Vier-Augen-Prinzip gelten so ohne zweite Umsetzung.
- **Seitenvorlage (`ui.template`):** Platzhalterwerte werden escapt, dann bereinigt die Host-App das
  Ergebnis über `HtmlSanitizerInterface`. Ein Schritt mit Vorlage, aber ohne Bereinigung, ist ein
  Fehler in der Einrichtung und wirft; still weglassen oder ungeprüft ausgeben wäre schlechter.
  Eine gelöschte Vorlage fehlt wie im Runner einfach. Verworfen: `symfony/html-sanitizer` als feste
  Abhängigkeit, denn die meisten Hosts brauchen sie nicht oder haben schon eine.
- **Datei-Felder:** Die Engine nimmt keine Dateien an. Die Host-App prüft und speichert sie über
  `FormUploadInterface` und gibt den Wert zurück oder lehnt ab. Ohne diese Schnittstelle steht am
  Feld nur ein Hinweis. Ein als Text geschickter Wert für ein Datei-Feld wird verworfen, sonst
  liesse sich eine fremde Datei-ID unterschieben.
- **Doppelklick und altes Formular:** Ein versteckter Schlüssel je Formular geht als
  Idempotenz-Schlüssel mit. Der Schrittname geht auch mit; ist der Durchlauf weiter, wird nichts
  übernommen (409).
- Er kennt weder Slim noch Laravel (ADR 16). Die Blade-Anbindung kommt mit #46.

### Vertrag der Schritt-UI

`docs/schema/step-ui.v1.json` (JSON Schema 2020-12) beschreibt, was in `ui` steht und was eine
Oberfläche von der Engine bekommt: aktueller Schritt, Ereignisse, abgelehnte Eingaben, Freigaben
und Entscheid. Bedeutung und Regeln: [`docs/schritt-ui.md`](../schritt-ui.md).

- **Eine Quelle:** `openapi.yaml` verweist darauf, statt die Formen zu wiederholen.
- **Eigene Version**, unabhängig von der Engine. Ergänzungen erhöhen die zweite Stelle, ein Bruch
  ergibt `step-ui.v2.json` und braucht eine neue Hauptversion der Engine.
- **Geprüft:** Ein Test in PHP hält die Antworten der Anwendungsschicht dagegen, ein Test im Client
  prüft, dass der Editor jede Angabe erhält.
- **Der Editor verliert nichts:** Angaben, die er nicht kennt, reicht er auf jeder Ebene unverändert
  durch; ein Rundlauf-Test hält das fest. `<wf-editor>` übernimmt Regel und Test.
  Bewusst weggelassen werden nur überholte 2.x-Schlüssel und Angaben, die zur Art des Schritts
  nicht passen. Die Engine selbst behält Unbekanntes bisher nur in `ui` und `config`.
- **Die Engine lehnt nichts deswegen ab:** `ui` bleibt offen (F-50). Das Schema beim Speichern
  durchzusetzen, bräche bestehende Definitionen.

Verworfen: die Version in jeder Antwort mitzugeben. Oberflächen übergehen Unbekanntes, und ein
Bruch fällt ohnehin mit einer Hauptversion zusammen.

### Umsetzung in Teilen

Die Aufteilung folgt #45, je ein PR nach dem anderen: (1) dieser ADR, Vertrag und Fix im Editor,
(2) Paket, Runner und PHP-Renderer, (3a) Freigaben, (3b) Übersicht und Vorlagen, (4) Editor,
(5) Angular-Wrapper und Demo ohne Framework, mit axe-Prüfung auf beiden. Tests der Elemente
laufen im bestehenden Frontend-Job, ohne neuen CI-Job (#53).

## Folgen

- Zwischen Teil 2 und 5 gibt es Runner, Übersicht und Vorlagen doppelt. Fehler dort sind an
  beiden Stellen zu beheben.
- Der Rahmen (`wf-admin-shell`) bleibt Angular (#76). Seine Aufgabe ist das Umschalten zwischen Seiten, und das
  erledigt der Router. Ohne Angular ist jeder Teil eine Seite des Hosts mit dessen eigenem Kopf und Layout;
  gemeinsam ist nur die Navigation, `<wf-admin-nav>` mit gewöhnlichen Links. Verworfen: ein Element, das selbst
  zwischen den Teilen wechselt. Es bräuchte einen eigenen Router und lüde alle Bundles auf einer Seite.
- Links im Angular-Client: Die Elemente bekommen echte Adressen aus dem Router, der Wrapper übernimmt den
  gewöhnlichen Klick. Das Element kennt den Router nicht, und «In neuem Tab öffnen» geht.
- Unter Trusted Types läuft das Lesen von Vorlagen über die eigene Policy `wrkflw-html`. Sie prüft nichts, denn
  das HTML landet nur in einem Dokument, das nichts ausführt, und ein Filter verlöre beim Speichern Angaben der
  Vorlage. Sie bleibt im Modul, für andere Skripte nicht erreichbar.
- Freigaben haben im Angular-Client eigene Routen (`workflowApprovalRoutes`) statt eines Reiters der
  Admin-Oberfläche: Wer freigibt, ist meist nicht Admin.
- Datum und Zeit folgen der Einstellung `locale` (Standard `de-CH`), nicht dem `lang` der Seite: Es sagt nichts
  darüber, in welcher Sprache die Texte sind.
- `lit` ist auch eine gewöhnliche Abhängigkeit des npm-Pakets, nur für die Typen: Ohne sie bricht ein
  Host mit `skipLibCheck: false` ab. Der Build prüft, dass die Typen sonst kein fremdes Paket brauchen.
- Neue Abhängigkeiten im Client: `lit` und `dompurify`, fest versioniert und im Bundle enthalten; TipTap
  steckt nur in `wf-templates.js`. Die Lizenztexte liegen dem Paket bei.
- Wer eine eigene Oberfläche baut, hat mit dem Vertrag eine feste Grundlage.
