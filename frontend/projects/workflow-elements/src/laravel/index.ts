/**
 * Skript für Blade-Seiten (ADR 20), ein einziges je Seite: lädt nur die Bundles, deren Elemente
 * dastehen, auch nach Turbo oder Livewire, und liest die Einstellungen aus
 * `<meta name="wrkflw-config">`. Ausgeliefert wird es mit dem Composer-Paket (`laravel.mjs`).
 */
import {
  configureWorkflowElements,
  type WfElementsConfig,
  type WfSubmittedFile,
  type WfUploadContext,
  type WfUploadResult,
} from '../config';

/** Inhalt des Meta-Elements; schreibt die Blade-Komponente `<x-wrkflw::scripts>`. */
interface PageConfig {
  readonly csrf?: string;
  /** Adresse mit `{id}`; ohne sie zeigt ein Datei-Feld nur einen Hinweis. */
  readonly uploadUrl?: string;
  /** Adresse mit `{value}`, dazu `{approvalId}`, `{instanceId}`, `{step}`, `{field}`. */
  readonly fileUrl?: string;
  readonly fileOrigins?: readonly string[];
  readonly messages?: WfElementsConfig['messages'];
  readonly locale?: string;
}

const BUNDLES: readonly (readonly [tags: string, load: () => Promise<unknown>])[] = [
  ['wf-runner wf-approvals wf-approval wf-overview', () => import('../index')],
  ['wf-templates', () => import('../templates')],
  ['wf-editor', () => import('../editor')],
  ['wf-admin-nav wf-instances wf-publication-manager wf-source-manager', () => import('../admin')],
];

/** Immer neu gelesen: Turbo tauscht das Element bei jeder Navigation aus. */
function page(): PageConfig {
  const content = document.querySelector<HTMLMetaElement>('meta[name="wrkflw-config"]')?.content;
  return content ? (JSON.parse(content) as PageConfig) : {};
}

/**
 * Setzt Werte kodiert ein; so bleibt jeder ein einzelner Teil der Adresse. Ausnahme sind `.` und `..`,
 * die ein Browser auch kodiert als Ordner liest: Die Adresse wird kürzer, die Herkunft bleibt.
 */
function fill(url: string, values: Readonly<Record<string, unknown>>): string {
  return url.replace(/\{(\w+)\}/g, (all, name: string) =>
    name in values ? encodeURIComponent(String(values[name] ?? '')) : all,
  );
}

function csrf(): Record<string, string> {
  const token = page().csrf;
  return token ? { 'X-CSRF-TOKEN': token } : {};
}

async function uploadFile(file: File, context: WfUploadContext): Promise<WfUploadResult> {
  const body = new FormData();
  body.set('file', file);
  body.set('step', context.step);
  body.set('field', context.field);
  const response = await fetch(fill(page().uploadUrl ?? '', { id: context.instanceId }), {
    method: 'POST',
    credentials: 'same-origin',
    headers: { ...csrf(), Accept: 'application/json' },
    body,
  });
  const result = (await response.json()) as Partial<{
    value: string;
    rejected: string;
    error: { message: string };
  }>;
  if (response.ok && typeof result.value === 'string') {
    return { value: result.value };
  }
  const reason = response.ok ? result.rejected : result.error?.message;
  if (typeof reason !== 'string') {
    throw new Error(`Upload: ${response.status}`);
  }
  return { rejected: reason };
}

function settings(): WfElementsConfig {
  const { uploadUrl, fileUrl, fileOrigins, messages, locale } = page();
  return {
    headers: csrf,
    uploadFile: uploadUrl ? uploadFile : undefined,
    fileUrl: fileUrl
      ? (file: WfSubmittedFile) => fill(page().fileUrl ?? '', { ...file })
      : undefined,
    fileOrigins,
    messages,
    locale,
  };
}

const loaded = new Set<string>();

/** Lädt, was neu dasteht. */
function scan(): void {
  for (const [tags, load] of BUNDLES) {
    if (!loaded.has(tags) && document.querySelector(tags.replaceAll(' ', ','))) {
      loaded.add(tags);
      load().catch((error: unknown) => {
        loaded.delete(tags); // Beim nächsten Element nochmals versuchen.
        console.error(error);
      });
    }
  }
}

/** `data-url` am Element: Die Adresse der Seite folgt dem, was offen ist. */
const EVENTS: Readonly<Record<string, (detail: Record<string, unknown>) => object | null>> = {
  'wf-step-change': (d) => ({ id: d['instanceId'] }),
  'wf-definition-saved': (d) => (d['created'] ? { id: d['definitionId'] } : null),
  'wf-template-change': (d) => ({ id: d['templateId'], type: d['type'] }),
  'wf-instances-change': (d) => ({ status: d['status'] }),
  'wf-publication-change': (d) => ({ id: d['publication'] }),
  'wf-source-change': (d) => ({ id: d['sourceId'], area: d['area'] }),
};
for (const [name, values] of Object.entries(EVENTS)) {
  document.addEventListener(name, (event) => {
    const url = event.target instanceof HTMLElement ? event.target.dataset['url'] : undefined;
    const detail = url && values((event as CustomEvent<Record<string, unknown>>).detail);
    if (!url || !detail) {
      return;
    }
    const next = new URL(fill(url, { ...detail }), location.href);
    if (next.origin === location.origin && next.href !== location.href) {
      if (name === 'wf-source-change') {
        followSource(event.target as HTMLElement, detail as SourceEntry, next);
      } else {
        history.replaceState(history.state, '', next);
      }
    }
  });
}

/** Was bei den Datenquellen offen ist, steht im Verlauf; aus der Adresse liesse es sich nicht lesen. */
interface SourceEntry {
  readonly area: string;
  readonly id: string | null;
}
const entry = (source: SourceEntry) => ({ ...(history.state as object | null), wrkflw: source });

/** Ein anderer Bereich ist ein eigener Eintrag im Verlauf: «Zurück» führt vom Modell zur Verbindung. */
function followSource(el: HTMLElement, source: SourceEntry, url: URL): void {
  // Das Element führt seine Attribute erst nach dem Ereignis nach; noch steht da, was vorher offen war.
  const area = el.getAttribute('area') || 'connections';
  if (area === source.area) {
    history.replaceState(entry(source), '', url);
  } else {
    history.replaceState(entry({ area, id: el.getAttribute('source-id') }), '');
    history.pushState(entry(source), '', url);
  }
}
window.addEventListener('popstate', ({ state }: PopStateEvent) => {
  const { wrkflw, turbo } = (state ?? {}) as { wrkflw?: SourceEntry; turbo?: unknown };
  const el = document.querySelector('wf-source-manager[data-url]');
  // Mit Turbo kommt die Seite zu dieser Adresse vom Server.
  if (el && wrkflw && !turbo) {
    el.setAttribute('area', wrkflw.area);
    el.setAttribute('source-id', wrkflw.id ?? '');
  }
});

new MutationObserver(scan).observe(document.documentElement, { childList: true, subtree: true });
// Andere Seite, andere Einstellungen.
document.addEventListener('turbo:load', () => configureWorkflowElements(settings()));
configureWorkflowElements(settings());
scan();
