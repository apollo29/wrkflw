# @apollo29/workflow-elements

Web Components der Workflow-Engine für Hosts mit und ohne Framework (Blade, Hotwire, Lit,
Angular). Fertige ESM-Bundles, der Host baut nichts. Hintergrund:
`docs/adr/0019-client-architektur-v4.md`. Eine lauffähige Host-App ohne Framework beschreibt
`docs/demo.md`.

| Datei             | Import                                  | Elemente                                                                                                      |
| ----------------- | --------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `wf-elements.js`  | `@apollo29/workflow-elements`           | `<wf-runner>`, `<wf-approvals>`, `<wf-approval>`, `<wf-overview>`                                             |
| `wf-templates.js` | `@apollo29/workflow-elements/templates` | `<wf-templates>` mit HTML-Editor (TipTap), fünfmal so gross                                                   |
| `wf-editor.js`    | `@apollo29/workflow-elements/editor`    | `<wf-editor>`; lädt bei Bedarf `wf-templates.js` nach                                                         |
| `wf-admin.js`     | `@apollo29/workflow-elements/admin`     | `<wf-admin-nav>`, `<wf-instances>`, `<wf-publication-manager>`, `<wf-source-manager>`; nur für die Verwaltung |

In Laravel schreiben Blade-Komponenten die Elemente, ohne npm und Import-Map: `docs/laravel.md`.

## Einbinden

Die Bundles hängen mit Prüfsummen an jedem GitHub-Release `client-vX.Y.Z` und stecken im
npm-Paket (GitHub Packages, Token mit `read:packages`). Selbst ausliefern, z. B. unter `public/`:

```blade
<meta name="csrf-token" content="{{ csrf_token() }}">
<script type="importmap" nonce="{{ $nonce }}">
  { "imports": { "@apollo29/workflow-elements": "/vendor/wrkflw/wf-elements.js" } }
</script>
<script type="module" nonce="{{ $nonce }}">
  import { configureWorkflowElements } from '@apollo29/workflow-elements';

  configureWorkflowElements({
    headers: () => ({ 'X-CSRF-TOKEN': document.querySelector('meta[name=csrf-token]').content }),
  });
</script>

<wf-runner api-base="/api/wrkflw" instance-id="{{ $instance->id }}"></wf-runner>
```

`headers` ist eine Funktion, damit das Token nach einer Turbo-Navigation nicht veraltet. Die Header
gehen nur an `api-base`. Stile liegen in `adoptedStyleSheets`; eine strenge Content-Security-Policy
braucht dafür keine Ausnahme. Die Lizenztexte der enthaltenen Bibliotheken stehen in
`THIRD-PARTY-LICENSES.txt`; wer die Bundles weitergibt, liefert sie mit.

Mit `require-trusted-types-for 'script'` braucht die Policy `trusted-types lit-html dompurify`, bei
mehreren Bundles auf einer Seite dazu `'allow-duplicates'`. `wf-templates.js` braucht statt `dompurify`
`wrkflw-html ProseMirrorClipboard`. Beide prüfen nichts, und mit `'allow-duplicates'` schützt die Namensliste
kaum noch: Diese Angaben nur auf den Seiten setzen, die sie brauchen.

## Einstellungen

`configureWorkflowElements()` gilt für die ganze Seite, die Property `config` für ein Element (sie
geht vor). Beides darf nach dem Einhängen kommen und gilt für alle Bundles.

| Einstellung   | Bedeutung                                                                                                                                                                                                                                                                            |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `apiBase`     | Basis-URL der API, falls das Attribut `api-base` fehlt                                                                                                                                                                                                                               |
| `headers`     | `() => ({…})`, auch asynchron                                                                                                                                                                                                                                                        |
| `credentials` | Cookies, Standard `same-origin`                                                                                                                                                                                                                                                      |
| `uploadFile`  | `(file, {handler, instanceId, step, field}) => Promise<{value} \| {rejected}>`; ohne sie zeigt ein Datei-Feld nur einen Hinweis                                                                                                                                                      |
| `messages`    | ersetzt einzelne Texte; Schlüssel in `MESSAGES_ELEMENTS_DE`, `MESSAGES_TEMPLATES`, `MESSAGES_EDITOR` und `MESSAGES_ADMIN`                                                                                                                                                            |
| `locale`      | Sprache für Datum und Zeit, Standard `de-CH` wie die Texte; wer `messages` übersetzt, setzt sie dazu                                                                                                                                                                                 |
| `uploadImage` | `(file) => Promise<string>`: Adresse eines Bildes für eine Vorlage oder E-Mail, `https://…` oder `/…`; ohne sie gibt es nur «Bild-URL»                                                                                                                                               |
| `fileUrl`     | `({approvalId, instanceId, step, field, value}) => string \| null`: Adresse einer eingereichten Datei für `<wf-approval>`; ohne sie steht nur «Datei vorhanden». `value` ist eine ungeprüfte Eingabe und gehört in eine feste Adresse: `` `/dateien/${encodeURIComponent(value)}` `` |
| `fileOrigins` | weitere Herkunft, auf die `fileUrl` zeigen darf, z. B. `['https://dateien.example.org']`; sonst wird nur die eigene verlinkt                                                                                                                                                         |
| `hideDelete`  | `true` blendet «Workflow löschen» in Übersicht und Editor aus                                                                                                                                                                                                                        |
| `api`         | eigener Zugang zur API statt `fetch`; es genügt, was die Elemente der Seite brauchen (`WfRunnerApi`, `WfApprovalApi`, `WfOverviewApi`, `WfTemplatesApi`, `WfEditorApi`, `WfInstancesApi`)                                                                                            |

## `<wf-runner>`

|            |                                                                                                                                                                                                                  |
| ---------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute  | `api-base`, `instance-id`                                                                                                                                                                                        |
| Properties | `config`, `currentStep` (nur lesen)                                                                                                                                                                              |
| Methoden   | `refresh()`, `send(event)`, `back()`, `focus()` (Titel des Schritts)                                                                                                                                             |
| Ereignisse | `wf-step-change`, `wf-finished`; `detail`: `{instanceId, step, status, finished}`, ohne Eingaben                                                                                                                 |
| `::part`   | `card`, `head`, `label`, `title`, `description`, `page`, `field`, `field-label`, `input`, `checkbox`, `value`, `hint`, `error`, `actions`, `button`, `button-primary`, `button-back`, `status`, `text`, `banner` |

Die Ereignisse steigen auf und verlassen das Shadow DOM, z. B. für Stimulus:
`data-action="wf-finished->order#reload"`.

«Ein Schritt zurück» kann aus einem Unter-Ablauf in den Eltern-Ablauf führen. Das Element zeigt ihn
dann an und setzt sein Attribut `instance-id` darauf. Lädt die Person die Seite neu und der Host
rendert sie wieder mit der alten ID, steht dort «Der Ablauf wurde abgebrochen.» Steht die ID in der
Adresse, passt der Host sie darum an; `wf-step-change` nennt die neue:

```js
document.addEventListener('wf-step-change', ({ detail }) => {
  history.replaceState(history.state, '', `/antraege/${encodeURIComponent(detail.instanceId)}`);
});
```

## `<wf-approvals>` und `<wf-approval>`

```html
<wf-approvals api-base="/api/wrkflw"></wf-approvals>
<wf-approvals api-base="/api/wrkflw" detail-url="/freigaben/{id}"></wf-approvals>
<wf-approval api-base="/api/wrkflw" approval-id="7"></wf-approval>
```

`<wf-approvals>` zeigt die offenen Freigaben der eigenen Rollen und öffnet eine an Ort und Stelle.
Mit `detail-url` verlinkt es stattdessen eine Seite des Hosts, etwa mit `<wf-approval>`; so hat jede
Freigabe eine eigene Adresse. `<wf-approval>` zeigt Angaben, frühere Entscheide und zwei Knöpfe mit
Rückfrage und Kommentar.

|                            |                                                                                                                                                                                                 |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute                  | `api-base`; `detail-url` (`<wf-approvals>`); `approval-id` (`<wf-approval>`)                                                                                                                    |
| Methode                    | `refresh()`                                                                                                                                                                                     |
| Ereignis                   | `wf-approval-decided`; `detail`: `{approvalId, instanceId, decision, status}`, ohne Kommentar                                                                                                   |
| `::part`, beide            | `card`, `title`, `item`, `link`, `hint`, `text`, `overdue`, `actions`, `button`, `banner`                                                                                                       |
| `::part`, `<wf-approvals>` | `list`, `button-back`; dazu alle Teile von `<wf-approval>`                                                                                                                                      |
| `::part`, `<wf-approval>`  | `head`, `label`, `facts`, `fields`, `field`, `field-label`, `subtitle`, `value`, `previous`, `comment`, `status`, `button-primary`, `button-reject`, `dialog`, `dialog-title`, `input`, `error` |

Rolle, Vier-Augen-Prinzip und verborgene Felder prüft der Server; das Element zeigt nur, was er
liefert. Auch den Zugriff auf eine Datei hinter `fileUrl` muss der Host prüfen, und beim
Absenden, dass die Datei von ihm stammt ([Freigaben](../../../docs/freigaben.md#oberfläche)).

## `<wf-overview>`

```html
<wf-overview
  api-base="/api/wrkflw"
  new-url="/workflows/neu"
  editor-url="/workflows/{id}"
  version-url="/workflows/{id}/v/{version}"
></wf-overview>
```

Alle Abläufe mit Suche, Status, Durchläufen und älteren Versionen; entfernen lässt sich, worauf kein
Durchlauf mehr verweist. Die Adressen sind freiwillig: Ohne sie stehen Texte statt Links da.

«Workflow löschen» erscheint bei ausgeschalteten Workflows ohne laufende Durchläufe, hier und im Editor (seit
4.1); was sonst noch dagegen spricht, sagt die Meldung. `hide-delete` oder die Einstellung `hideDelete` blendet
den Knopf aus. Ein Schutz ist das nicht: Was erlaubt ist, entscheidet der Server. Wer die API selbst anbindet,
ergänzt dafür `deleteDefinition()` und `definition()`.

**Rechte:** Hier, bei `<wf-templates>`, `<wf-editor>` und `<wf-instances>` verlangt die API seit 4.0 das
Admin-Recht, sonst antwortet sie mit 403. Setzt der Host einen Guard (Parameter `guard` von `WorkflowApi` und
`ApiFactory`), entscheidet allein er, wer Abläufe, Vorlagen und Durchläufe sehen und ändern darf. Die Seite zu
schützen, genügt dann nicht.

|           |                                                                                                                                                                                                                                                                                                             |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `editor-url`, `version-url`, `new-url`, `hide-delete`                                                                                                                                                                                                                                           |
| Methode   | `refresh()`                                                                                                                                                                                                                                                                                                 |
| Ereignis  | `wf-definition-deleted` nach «Workflow löschen»; `detail`: `{definitionId}`                                                                                                                                                                                                                                 |
| `::part`  | `card`, `title`, `link`, `link-new`, `filters`, `field`, `field-label`, `input`, `list`, `item`, `row`, `thumbnail`, `name`, `pill`, `older`, `text`, `hint`, `error`, `notice`, `actions`, `button`, `button-older`, `button-remove`, `button-delete`, `button-danger`, `dialog`, `dialog-title`, `banner` |

## `<wf-templates>`

```html
<script type="module" src="/vendor/wrkflw/wf-templates.js" nonce="{{ $nonce }}"></script>
<wf-templates
  api-base="/api/wrkflw"
  type="email"
  template-id="antrag-ok"
  editor-url="/workflows/{id}"
  version-url="/workflows/{id}/v/{version}"
></wf-templates>
```

Vorlagen für E-Mails und Seiten: Liste, HTML-Editor, Vorschau mit Beispielwerten und die Abläufe, die
eine Vorlage verwenden. `type` und `template-id` nennen, was offen ist; das Element führt sie nach.

|           |                                                                                                                                                                                                                                                                                                                                                   |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `type` (`email`, `page`), `template-id`, `editor-url`, `version-url`                                                                                                                                                                                                                                                                  |
| Property  | `dirty` (nur lesen): Es gibt ungespeicherte Änderungen                                                                                                                                                                                                                                                                                            |
| Methoden  | `save()`, `refresh()`                                                                                                                                                                                                                                                                                                                             |
| Ereignis  | `wf-template-change`; `detail`: `{templateId, type}`, z. B. für die Adresse der Seite; auch, wenn ein Wechsel über die Attribute abgelehnt wird oder `type` nicht stimmte                                                                                                                                                                         |
| `::part`  | `card`, `title`, `layout`, `list`, `item`, `link`, `form`, `subtitle`, `field`, `field-label`, `input`, `hint`, `error`, `text`, `usage`, `notice`, `actions`, `button`, `button-new`, `button-primary`, `button-danger`, `dialog`, `dialog-title`, `banner`; vom HTML-Editor `editor`, `toolbar`, `content`, `source`, `bar`, `preview`, `label` |

Ungespeicherte Änderungen schützt eine Rückfrage beim Wechsel der Vorlage, beim Schliessen der Seite
und bei einem Turbo-Besuch. Den Zurück-Knopf des Browsers kann Turbo nicht aufhalten. Andere Router
fragen vorher `dirty` ab.

Hat jemand anders die Vorlage inzwischen geändert, fragt das Element, bevor es sie ersetzt. Eine neue
Vorlage überschreibt nie eine bestehende.

Bilder zeigt der Browser nur, wenn die Content-Security-Policy ihre Adressen erlaubt (`img-src`).
Aus der Zwischenablage eingefügte Inline-Stile verwirft der Browser unter einer strengen Policy.

## `<wf-editor>`

```html
<script type="module" src="/vendor/wrkflw/wf-editor.js" nonce="{{ $nonce }}"></script>
<wf-editor api-base="/api/wrkflw" definition-id="antrag" overview-url="/workflows"></wf-editor>
```

Bearbeitet einen Workflow: Ablauf-Vorschau, Schritte aller Arten samt Freigaben, Felder, Übergänge
und die JSON-Ansicht. Ohne `definition-id` beginnt ein neuer; nach dem ersten Speichern führt das
Element sie nach. `version` zeigt eine ältere Fassung, schreibgeschützt.

|           |                                                                                                                                                                                                                                                                                                                                                                                                                                                                  |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `definition-id`, `version`, `overview-url`, `hide-delete`                                                                                                                                                                                                                                                                                                                                                                                            |
| Property  | `dirty` (nur lesen): Es gibt ungespeicherte Änderungen                                                                                                                                                                                                                                                                                                                                                                                                           |
| Methoden  | `save()`; `refresh()` holt die Auswahllisten neu, z. B. nach einer neuen Vorlage                                                                                                                                                                                                                                                                                                                                                                                 |
| Ereignis  | `wf-definition-saved`; `detail`: `{definitionId, version, status, created}`; bei `created` passt der Host die Adresse der Seite an. `wf-definition-discarded` nach «Entwurf verwerfen»; `detail`: `{definitionId, version, status}` der Version darunter. `wf-definition-deleted` nach «Workflow löschen»; `detail`: `{definitionId}`; das Element zeigt danach nur noch den Weg zur Übersicht                                                                   |
| `::part`  | `actions`, `banner`, `button`, `button-danger`, `button-delete`, `button-primary`, `button-remove`, `button-order`, `button-step`, `card`, `checkbox`, `detail`, `dialog`, `dialog-title`, `error`, `field`, `field-label`, `flow`, `flow-frame`, `group`, `head`, `hint`, `input`, `issues`, `item`, `layout`, `link`, `list`, `notice`, `pill`, `source`, `subtitle`, `text`, `tile`, `title`, `variables`; vom HTML-Editor dieselben wie bei `<wf-templates>` |

`wf-templates.js` liegt in derselben Version daneben. Das Element lädt es erst, wenn eine Aktion ein
HTML-Feld hat; fehlt die Datei, lässt sich dort der Quelltext bearbeiten.

Angaben, die der Editor nicht kennt, bleiben beim Speichern erhalten. Ungespeicherte Änderungen
schützt er wie `<wf-templates>`. Hat jemand anders den Workflow inzwischen geändert, fragt er, bevor
er ihn ersetzt. «Entwurf verwerfen» erscheint, wenn die Engine es anbietet (seit 4.1); wer die API selbst
anbindet, ergänzt dafür `discardDraft()`.

## `<wf-instances>`

```html
<script type="module" src="/vendor/wrkflw/wf-admin.js" nonce="{{ $nonce }}"></script>
<wf-instances
  api-base="/api/wrkflw"
  status="failed"
  instance-url="/durchlaeufe/{id}"
></wf-instances>
```

Alle Durchläufe mit Filter nach Status, Verlauf und Abbrechen. `status` nennt den Filter, leer heisst
alle; das Element führt ihn nach. `instance-url` ist die Seite des Hosts zu einem wartenden Durchlauf,
etwa mit `<wf-runner>`; ohne sie fehlt «Bearbeiten».

**Nur für die Verwaltung.** `GET /instances`, `GET /instances/{id}/history` und `POST /instances/{id}/cancel`
verlangen ohne Guard das Admin-Recht. Ein eigener Guard lässt sie ebenfalls nur für die Verwaltung zu: Sie zeigen
alle Durchläufe, auch fremde, und brechen sie ab.

|           |                                                                                                                                                                                                                                                                                 |
| --------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `status` (`running`, `waiting_event`, `waiting_timer`, `completed`, `failed`, `cancelled`, `rejected`), `instance-url`                                                                                                                                              |
| Methode   | `refresh()`; ein offener Verlauf bleibt offen                                                                                                                                                                                                                                   |
| Ereignis  | `wf-instances-change`; `detail`: `{status}`, `null` für alle                                                                                                                                                                                                                    |
| `::part`  | `card`, `title`, `bar`, `filters`, `button`, `button-filter`, `button-more`, `button-history`, `button-danger`, `table`, `row`, `name`, `pill`, `link`, `history`, `subtitle`, `list`, `item`, `text`, `hint`, `error`, `notice`, `actions`, `dialog`, `dialog-title`, `banner` |

Die Farbe je Schritt-Art kommt aus `GET /workflows`; fehlt das Recht dazu, fehlt nur die Farbe.

## `<wf-publication-manager>`

```html
<script type="module" src="/vendor/wrkflw/wf-admin.js" nonce="{{ $nonce }}"></script>
<wf-publication-manager api-base="/api/wrkflw" publication="anmeldung"></wf-publication-manager>
```

Workflows unter einer öffentlichen Adresse: anlegen, Startangaben fest vorgeben oder aus der Adresse
erlauben, Adresse kopieren, abschalten, löschen. `publication` ist der Name der offenen Veröffentlichung;
das Element führt ihn nach. Ein Hinweis nennt die Schritte, die Daten schreiben, denn über die Adresse
lösen sie auch Unbekannte aus.

`/publications` verlangt das Admin-Recht der Engine-API; ohne es steht statt der Seite eine Meldung mit
«Erneut versuchen». Hat der Host keine öffentlichen Adressen eingerichtet (`publications` in `ApiServices`),
erklärt das Element, was fehlt; es fragt dafür `GET /capabilities`. Workflows und Startangaben liest es über
`GET /workflows` und `GET /workflows/{def}/versions/{version}`.

|           |                                                                                                                                                                                                                                                                                                    |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `publication` (Name, leer = nur die Liste)                                                                                                                                                                                                                                             |
| Property  | `dirty`: Es gibt ungespeicherte Änderungen                                                                                                                                                                                                                                                         |
| Methoden  | `save(): Promise<boolean>`; `refresh()`, offene Eingaben bleiben                                                                                                                                                                                                                                   |
| Ereignis  | `wf-publication-change`; `detail`: `{publication}`, `null` ohne Auswahl und beim Anlegen                                                                                                                                                                                                           |
| `::part`  | `card`, `title`, `layout`, `list`, `item`, `link`, `pill`, `hint`, `button`, `button-new`, `button-primary`, `button-danger`, `form`, `subtitle`, `field`, `field-label`, `input`, `checkbox`, `error`, `inputs`, `group`, `note`, `text`, `notice`, `actions`, `dialog`, `dialog-title`, `banner` |

Ungespeicherte Änderungen schützt es wie `<wf-templates>`.

## `<wf-source-manager>`

```html
<script type="module" src="/vendor/wrkflw/wf-admin.js" nonce="{{ $nonce }}"></script>
<wf-source-manager
  api-base="/api/wrkflw"
  area="connections"
  source-id="kurs-api"
></wf-source-manager>
```

Datenquellen: Verbindungen zu fremden Diensten samt Test, Datenmodelle darüber, Endpunkte für den Schritt
«API-Aufruf» und Trigger, die Abläufe starten; dazu Verwendung und Protokoll je Eintrag. Solange etwas einen
Eintrag verwendet, ist Löschen gesperrt, ebenso das Entfernen eines verwendeten Feldes.

«Beispiel abrufen» lädt einen Datensatz mit der noch ungespeicherten Beschreibung. Die Daten stehen nur als Text
im Element und sind beim Wechsel des Eintrags weg. «Jetzt prüfen» zählt Treffer und startet nichts.

**Zugangsdaten** zeigt das Element nie. Die API nennt nur, ob welche hinterlegt sind (`secretStored`).
Eingegebene gehen einmal an die API, beim Anlegen oder über «Ersetzen». Danach sind sie auch aus dem Feld
verschwunden, ebenso beim Abbrechen, beim Wechsel des Eintrags oder der Anmeldung und wenn das Element die
Seite verlässt. In Attributen, Ereignissen und Meldungen stehen sie nie. Ein eigener `config.api` oder
Protokolle im Host sehen den Körper dieser beiden Anfragen; dort nichts mitschreiben.

`/data-sources` verlangt das Admin-Recht der Engine-API; ohne es steht statt der Seite eine Meldung mit
«Erneut versuchen». Hat der Host keine Datenquellen eingerichtet (`dataSources` in `ApiServices`), erklärt
das Element, was fehlt; es fragt dafür `GET /capabilities`.

|           |                                                                                                                                                                                                                                                                                                                                              |
| --------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute | `api-base`, `area` (`connections`, `models`, `endpoints`, `triggers`; leer = `connections`), `source-id` (ID oder Name, leer = nur die Liste); das Element führt beide nach                                                                                                                                                                  |
| Property  | `dirty`: Es gibt ungespeicherte Änderungen                                                                                                                                                                                                                                                                                                   |
| Methoden  | `save(): Promise<boolean>`; `refresh()`, offene Eingaben bleiben                                                                                                                                                                                                                                                                             |
| Ereignis  | `wf-source-change`; `detail`: `{area, sourceId}`, `sourceId` ist `null` ohne Auswahl und beim Anlegen                                                                                                                                                                                                                                        |
| `::part`  | `card`, `title`, `areas`, `button-area`, `layout`, `list`, `item`, `link`, `pill`, `hint`, `button`, `button-new`, `button-primary`, `button-danger`, `button-remove`, `form`, `subtitle`, `field`, `field-label`, `input`, `error`, `group`, `row`, `text`, `notice`, `actions`, `audit`, `audit-title`, `dialog`, `dialog-title`, `banner` |

Ungespeicherte Änderungen schützt es wie `<wf-templates>`.

Unter «Verwendet von» führt ein Klick in einen anderen Bereich. Damit «Zurück» wieder zum vorigen führt, legt der
Host dafür einen eigenen Eintrag im Verlauf an (`history.pushState`) und setzt bei `popstate` `area` und `sourceId`
aus der Adresse. So macht es [`backend/demo/host/app.js`](../../../backend/demo/host/app.js).

## `<wf-admin-nav>`

```html
<script type="module" src="/vendor/wrkflw/wf-admin.js" nonce="{{ $nonce }}"></script>
<wf-admin-nav
  api-base="/api/wrkflw"
  current="instances"
  overview-url="/workflows"
  instances-url="/durchlaeufe"
  templates-url="/vorlagen"
  publications-url="/oeffentlich"
  data-sources-url="/datenquellen"
></wf-admin-nav>
```

Die Bereiche der Verwaltung als gewöhnliche Links, für Hosts ohne Angular. Die Seiten dahinter gehören dem Host;
je Seite steht darunter ein Element. `current` setzt der Server.

«Veröffentlichungen» und «Datenquellen» erscheinen nur, wenn der Host sie eingerichtet hat
(`GET /capabilities`). Scheitert die Abfrage, fehlen beide ohne Meldung. Das ist keine Rechteprüfung: Jede Seite
schützt der Host selbst.

|            |                                                                                                                                                                                                           |
| ---------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Attribute  | `api-base`; `current` (`overview`, `instances`, `templates`, `publications`, `data-sources`); `overview-url`, `instances-url`, `templates-url`, `publications-url`, `data-sources-url` (leer = kein Link) |
| Methode    | `refresh()`: fragt neu, was eingerichtet ist                                                                                                                                                              |
| Ereignisse | keine                                                                                                                                                                                                     |
| `::part`   | `nav`, `list`, `item`, `link`, `link-current`                                                                                                                                                             |

Wie die Seiten zusammenspielen, zeigt [`backend/demo/host`](../../../docs/demo.md#ohne-framework).

## Gestalten

Schrift und Textfarbe erbt das Element; ohne Tokens gelten die Systemfarben des Browsers.

```css
wf-runner {
  --wfb-primary: #0a5a3c;
  --wfb-on-primary: white;
  --wfb-radius: 0;
}
wf-runner::part(title) {
  font-size: 1.5rem;
}
```

Weitere Tokens: `--wfb-bg`, `--wfb-text`, `--wfb-text-muted`, `--wfb-primary-fg`, `--wfb-border`,
`--wfb-border-strong`, `--wfb-radius-sm`, `--wfb-err-fg`, `--wfb-err-bg`, `--wfb-err-bd`,
`--wfb-space-1` bis `--wfb-space-4`; in der Übersicht `--wfb-radius-full`, `--wfb-ok-*` und die Farben
der Schritt-Arten (`--wfb-auto-fg`, `--wfb-int-fg`, …), im HTML-Editor `--wfb-primary-soft`, im
Editor `--wfb-space-6` und `--wfb-font-mono` (für Namen und Ausdrücke).

## Wechsel der API

Zeigen `api-base`, `apiBase` oder `api` auf eine andere API, beginnt das Element leer, auch wenn dort dieselbe ID
existiert. Offene Eingaben und eingegebene Zugangsdaten gehen nie an die neue API: Das Element verwirft sie, und
`<wf-templates>`, `<wf-editor>`, `<wf-publication-manager>` und `<wf-source-manager>` sagen es. Wer sie behalten
will, fragt vorher `dirty` ab und ruft `save()` auf. Einen eigenen Zugang (`api`) deshalb einmal erstellen und nicht
bei jedem Setzen von `config` neu.

## Abgelaufene Sitzung

Antwortet der Host mit 419 (Laravel, CSRF-Token abgelaufen), bitten die Elemente, die Seite neu zu
laden. Eingaben im Element gehen dabei verloren.

## Turbo

Beim Entfernen enden Abfragen und Timer, beim Einhängen lädt der Stand neu. Eine schon gesendete
Eingabe wird nicht abgebrochen. Ohne JavaScript:
[`docs/formulare-ohne-javascript.md`](../../../docs/formulare-ohne-javascript.md).

## Entwickeln

`npm run build:elements` und `npm run test:elements` in `frontend/`; im Browser prüft
`e2e/elements*.spec.ts` die fertigen Bundles.
