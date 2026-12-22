# @apollo29/workflow-elements

Web Components der Workflow-Engine für Hosts mit und ohne Framework (Blade, Hotwire, Lit,
Angular). Ein ESM-Bundle, Lit und DOMPurify inbegriffen; der Host baut nichts. Bisher enthalten:
`<wf-runner>`, `<wf-approvals>` und `<wf-approval>`. Hintergrund: `docs/adr/0019-client-architektur-v4.md`.

## Einbinden

Das Bundle `wf-elements.js` hängt mit Prüfsumme an jedem GitHub-Release `client-vX.Y.Z` und steckt im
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
braucht dafür keine Ausnahme.

## Einstellungen

`configureWorkflowElements()` gilt für die ganze Seite, die Property `config` für ein Element (sie
geht vor). Beides darf nach dem Einhängen kommen.

| Einstellung | Bedeutung |
| --- | --- |
| `apiBase` | Basis-URL der API, falls das Attribut `api-base` fehlt |
| `headers` | `() => ({…})`, auch asynchron |
| `credentials` | Cookies, Standard `same-origin` |
| `uploadFile` | `(file, {handler, instanceId, step, field}) => Promise<{value} \| {rejected}>`; ohne sie zeigt ein Datei-Feld nur einen Hinweis |
| `messages` | ersetzt einzelne Texte; Schlüssel in `MESSAGES_ELEMENTS_DE` |
| `fileUrl` | `({approvalId, instanceId, step, field, value}) => string \| null`: Adresse einer eingereichten Datei für `<wf-approval>`; ohne sie steht nur «Datei vorhanden» |
| `api` | eigener Zugang zur API statt `fetch`; es genügt, was die Elemente der Seite brauchen (`WfRunnerApi`, `WfApprovalApi`) |

## `<wf-runner>`

| | |
| --- | --- |
| Attribute | `api-base`, `instance-id` |
| Properties | `config`, `currentStep` (nur lesen) |
| Methode | `refresh()` |
| Ereignisse | `wf-step-change`, `wf-finished`; `detail`: `{instanceId, step, status, finished}`, ohne Eingaben |
| `::part` | `card`, `head`, `label`, `title`, `description`, `page`, `field`, `field-label`, `input`, `checkbox`, `value`, `hint`, `error`, `actions`, `button`, `button-primary`, `button-back`, `status`, `text`, `banner` |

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

| | |
| --- | --- |
| Attribute | `api-base`; `detail-url` (`<wf-approvals>`); `approval-id` (`<wf-approval>`) |
| Methode | `refresh()` |
| Ereignis | `wf-approval-decided`; `detail`: `{approvalId, instanceId, decision, status}`, ohne Kommentar |
| `::part`, beide | `card`, `title`, `item`, `link`, `hint`, `text`, `overdue`, `actions`, `button`, `banner` |
| `::part`, `<wf-approvals>` | `list`, `button-back`; dazu alle Teile von `<wf-approval>` |
| `::part`, `<wf-approval>` | `head`, `label`, `facts`, `fields`, `field`, `field-label`, `subtitle`, `value`, `previous`, `comment`, `status`, `button-primary`, `button-reject`, `dialog`, `dialog-title`, `input`, `error` |

Rolle, Vier-Augen-Prinzip und verborgene Felder prüft der Server; das Element zeigt nur, was er
liefert. Auch den Zugriff auf eine Datei hinter `fileUrl` muss der Host prüfen.

## Gestalten

Schrift und Textfarbe erbt das Element; ohne Tokens gelten die Systemfarben des Browsers.

```css
wf-runner {
  --wfb-primary: #0a5a3c;
  --wfb-on-primary: white;
  --wfb-radius: 0;
}
wf-runner::part(title) { font-size: 1.5rem; }
```

Weitere Tokens: `--wfb-bg`, `--wfb-text`, `--wfb-text-muted`, `--wfb-primary-fg`, `--wfb-border`,
`--wfb-border-strong`, `--wfb-radius-sm`, `--wfb-err-fg`, `--wfb-err-bg`, `--wfb-err-bd`,
`--wfb-space-1` bis `--wfb-space-4`.

## Abgelaufene Sitzung

Antwortet der Host mit 419 (Laravel, CSRF-Token abgelaufen), bitten die Elemente, die Seite neu zu
laden. Eingaben im Element gehen dabei verloren.

## Turbo

Beim Entfernen enden Abfragen und Timer, beim Einhängen lädt der Stand neu. Eine schon gesendete
Eingabe wird nicht abgebrochen. Ohne JavaScript:
[`docs/formulare-ohne-javascript.md`](../../../docs/formulare-ohne-javascript.md).

## Entwickeln

`npm run build:elements` und `npm run test:elements` in `frontend/`; im Browser prüft
`e2e/elements.spec.ts` das fertige Bundle.
