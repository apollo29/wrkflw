# @apollo29/workflow-client

Angular-Client der Workflow-Engine 4.x: Übersicht, Editor, Instanzen, Vorlagen und
Datenquellen. Veröffentlicht in GitHub Packages (Tag `client-vX.Y.Z`). Standalone,
zoneless, Signals; Angular ≥ 22.2.

## Installieren

`.npmrc` im Projekt (Token mit `read:packages`):

```
@apollo29:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

```bash
npm install @apollo29/workflow-client@^4.0.0
```

Client und Engine gehören zur selben Hauptversion; beide zusammen aktualisieren. Umstieg von 3.x:
`docs/migration-v4.md` im Repository, Kapitel 7; von 1.x zuerst `docs/migration-v3.md`, Kapitel 6.

## Einbinden

```ts
// app.config.ts
import { provideHttpClient, withFetch } from '@angular/common/http';
import { provideRouter, withComponentInputBinding } from '@angular/router';
import { provideWorkflowAdmin, workflowAdminRoutes } from '@apollo29/workflow-client';

export const appConfig: ApplicationConfig = {
  providers: [
    provideHttpClient(withFetch()),
    provideRouter(
      [{ path: 'workflows-admin', children: workflowAdminRoutes }],
      withComponentInputBinding(),
    ),
    provideWorkflowAdmin({
      apiBaseUrl: '/api/wrkflw',
      authToken: () => session.token(), // oder apiKey: '…'
      theme: 'system', // 'hell' | 'dunkel' | 'system'
    }),
  ],
};
```

Gestaltung in `angular.json` einbinden; Schriften (IBM Plex Sans/Mono) lädt die Host-App:

```json
"styles": ["node_modules/@apollo29/workflow-client/styles/wf.css", "src/styles.css"]
```

Der Anmelde-Header geht nur an `apiBaseUrl`, nie an andere Adressen.

## Gestaltung anpassen

Alles liegt unter `.wf` und richtet sich nach Tokens (`styles/tokens.css`). Überschreiben:

```css
.wf {
  --wfb-primary: #0f766e;
  --wfb-font-sans: 'Inter', system-ui, sans-serif;
}
```

Dunkel: `data-theme="dunkel"` am Element mit `.wf` (setzt die Shell selbst). Spalten
richten sich nach dem verfügbaren Platz (Container Queries): breit ≥ 1200 px, mittel,
schmal < 768 px mit 44-px-Touch-Zielen.

## Texte ersetzen

Jeder Text kommt aus dem Katalog `MESSAGES_DE`. Einzelne Texte oder eine ganze Sprache:

```ts
provideWorkflowAdmin({ apiBaseUrl: '/api', messages: { 'nav.instances': 'Läufe' } });
```

In eigenen Templates: `{{ 'nav.workflows' | wfT }}`, im Code `inject(WfI18n).t(…)`.

## Bausteine

`wf-icon`, `button[wfButton]`, `wf-segment`, `wf-pill`, `wf-field`, `wf-banner`,
`WfDialogService.confirm()`, `WfToastService` (mit «Rückgängig»), `WorkflowApi`
(alle Routen der API, Fehler als `WfApiError`), `WorkflowResources` (Listen als
`httpResource`). Seiten mit Eingaben schützen sich mit `wfUnsavedChangesGuard` und
`wfBeforeUnload()` vor Verlust (E-08). Die Demo zeigt alle Bausteine unter `/bausteine`.

## Editor

`workflowAdminRoutes` enthält den Editor unter `workflows/neu`, `workflows/:id` und
`workflows/:id/v/:version` (ältere Versionen schreibgeschützt). Er braucht von der API
`/workflows`, `/workflows/validate`, `/actions`, `/data-models`, `/upload-handlers`, `/templates` und
`/api-endpoints`, dazu `/capabilities` und je nach Host-App `/roles`. Fehlt eine Liste, meldet er es und behält gespeicherte Angaben.

Die Anzeige ist `<wf-editor>` aus `@apollo29/workflow-elements`, gestaltbar wie der Runner (`--wfb-*`,
`wf-editor::part(…)`). Der HTML-Editor für E-Mail-Inhalte (TipTap 3) wird erst geladen, wenn
ein solches Feld erscheint. Die Modell-Funktionen (`fromDefinition`, `toDefinition`,
`renameStep`, `flowSections` …) sind exportiert und ohne Angular nutzbar.

## Runner

`<wf-workflow-runner [instanceId]="id" (finished)="…" (stepChange)="…" (instanceChange)="…" />` zeigt einen
Durchlauf für Endnutzer an, etwa auf der öffentlichen Seite der Host-App. Ereignisse tragen
einen `Idempotency-Key`; ein Doppelklick wirkt einmal. Die Anzeige ist `<wf-runner>` aus
`@apollo29/workflow-elements` (kommt mit); ihr Inhalt steht im Shadow DOM. Gestalten lässt sie sich
über Tokens `--wfb-*` und `wf-runner::part(…)`. Anfragen gehen weiter über den `HttpClient` der
Host-App. `instanceChange` nennt den Eltern-Ablauf, wenn
«Zurück» aus einem Unter-Ablauf dorthin führt; der Runner zeigt ihn dann schon.

Datei-Felder lädt die Host-App hoch:

```ts
provideWorkflowAdmin({
  apiBaseUrl: '/api',
  uploadFile: async (file, { handler, instanceId, field }) => {
    const res = await myUpload(file, handler);
    return res.ok ? { value: res.fileId } : { rejected: res.reason };
  },
});
```

Ohne `uploadFile` zeigt der Runner bei Datei-Feldern nur einen Hinweis.

## Freigaben

`workflowApprovalRoutes` enthält «Meine Freigaben» und unter `:id` die einzelne Freigabe. Wer freigibt, hat
meist keinen Zugang zur Admin-Oberfläche, darum sind es eigene Routen:

```ts
provideRouter([{ path: 'freigaben', children: workflowApprovalRoutes }], withComponentInputBinding());
```

Den Rahmen stellt die Host-App; er braucht die Klasse `wf`. Einzeln verwendbar:

- `<wf-my-approvals [detailUrl]="…" />`: Adresse mit `{id}`; ohne Angabe die Unterseite der eigenen Route, mit
  `null` öffnet sich die Freigabe an Ort und Stelle.
- `<wf-approval-detail [approvalId]="id" (decided)="…" />`: `decided` nennt Entscheid und Stand, ohne Kommentar.

Eingereichte Dateien verlinkt `fileUrl`; den Zugriff darauf prüft die Host-App:

```ts
provideWorkflowAdmin({
  apiBaseUrl: '/api',
  fileUrl: ({ value }) => `/dateien/${encodeURIComponent(value)}`,
});
```

`value` ist eine ungeprüfte Eingabe: Über die API lässt sich jeder Text einreichen. Die Host-App prüft beim
Absenden, dass die Datei von ihr stammt, und gibt nie `value` selbst als Adresse zurück. Eine Adresse auf
anderer Herkunft wird nur verlinkt, wenn `fileOrigins` sie nennt, z. B.
`fileOrigins: ['https://dateien.example.org']`.

Rolle, Vier-Augen-Prinzip und verborgene Felder prüft der Server.

## Workflow löschen

Übersicht und Editor bieten es bei ausgeschalteten Workflows an (seit 4.1). `provideWorkflowAdmin({ …, hideDelete: true })`
blendet den Knopf aus. Ein Schutz ist das nicht: Was erlaubt ist, entscheidet der Server.

## Nur Entwürfe, nur ansehen

`provideWorkflowAdmin({ …, draftsOnly: true })` nimmt das Feld «Status» weg und speichert nur Entwürfe, `editorReadOnly: true`
zeigt Workflows nur zum Lesen (beides seit 4.1). Durchsetzen muss es der Server:
[Vorgaben für den Editor](../../../docs/editor-vorgaben.md).

## Vorlagen

Der Reiter `vorlagen` verwaltet E-Mail- und Seitenvorlagen (`?type=email|page&id=…`):
Betreff (nur E-Mail), Inhalt im HTML-Editor, Vorschau mit Beispielwerten, Verwendung je
Ablauf und Schritt. Eine verwendete Vorlage lässt sich nicht löschen; die Seite zeigt den
Grund der Engine. Platzhalter-Vorschläge kommen aus den Abläufen, die die Vorlage verwenden.

Der HTML-Editor schreibt Tabellen e-mail-tauglich: Rahmen und Abstände als Inline-Stile,
Spaltenbreiten in Prozent. Die Vorschau läuft in einem `iframe` mit `sandbox` ohne Skripte.

Bilder lädt die Host-App hoch und gibt eine Adresse zurück (`https:` oder relativ):

```ts
provideWorkflowAdmin({
  apiBaseUrl: '/api',
  uploadImage: async (file) => (await myImageUpload(file)).url,
});
```

Ohne `uploadImage` gibt es nur «Bild-URL». Daten-URLs (Base64) nimmt der Editor nicht an.

## Datenquellen

Der Reiter `datenquellen` pflegt REST-Verbindungen, REST-Datenmodelle, Endpunkte und Trigger
(`?bereich=verbindungen|modelle|endpunkte|trigger&id=…`). Die Engine erlaubt `/data-sources/*` nur
Administratoren. Ohne dieses Recht zeigt die Seite die Meldung «Dafür fehlt das Recht.».

- Zugangsdaten gehen nur hin: beim Anlegen im Formular, danach über «Ersetzen». Angezeigt
  werden sie nie.
- «Beispiel abrufen» schickt die ungespeicherte Beschreibung; nichts wird gespeichert.
- Datenmodelle der Host-App erscheinen im Editor, lassen sich hier aber nicht ändern.
- Unter jedem Eintrag steht das Protokoll mit den letzten 5 Änderungen.
