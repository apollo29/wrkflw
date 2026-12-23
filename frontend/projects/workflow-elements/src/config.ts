import type { WfElementsApi } from './api';
import type { WfElementMessages } from './messages.de';

/** Ergebnis eines Uploads: gespeicherter Wert (z. B. Datei-ID) oder Ablehnung mit Grund (F-54). */
export type WfUploadResult = { readonly value: string } | { readonly rejected: string };

export interface WfUploadContext {
  /** Datei-Prüfung des Feldes, wie im Editor gewählt. */
  readonly handler: string | null;
  readonly instanceId: string;
  readonly step: string;
  readonly field: string;
}

/** Nimmt eine Datei für ein Datei-Feld an. Die Engine selbst nimmt keine Dateien an. */
export type WfUploadFile = (file: File, context: WfUploadContext) => Promise<WfUploadResult>;

/**
 * Eine eingereichte Datei in einer Freigabe. `value` ist eine ungeprüfte Eingabe: Üblich ist, was
 * `uploadFile` geliefert hat, über die API lässt sich aber jeder Text einreichen.
 */
export interface WfSubmittedFile {
  readonly approvalId: number;
  readonly instanceId: string;
  readonly step: string;
  readonly field: string;
  readonly value: string;
}

type HeaderMap = Readonly<Record<string, string>>;

/** Was nur der Host weiss. Alles ist freiwillig; Attribute am Element gehen vor. */
export interface WfElementsConfig {
  /** Basis-URL der Engine-API, z. B. `/api/wrkflw`; das Attribut `api-base` geht vor. */
  readonly apiBase?: string;
  /**
   * Header je Anfrage: CSRF-Token, Anmeldung. Eine Funktion, damit sie nach einer
   * Turbo-Navigation nicht veralten. Sie gehen nur an `apiBase`.
   */
  readonly headers?: () => HeaderMap | Promise<HeaderMap>;
  /** Cookies: Standard `same-origin`. */
  readonly credentials?: RequestCredentials;
  /** Upload für Datei-Felder; ohne ihn zeigt der Runner nur einen Hinweis. */
  readonly uploadFile?: WfUploadFile;
  /**
   * Adresse, unter der eine freigebende Person eine eingereichte Datei öffnet; `null`, wenn es
   * keine gibt. Den Zugriff darauf prüft der Host. Ohne diese Angabe steht nur, dass eine Datei
   * vorhanden ist. Den Wert nie selbst als Adresse nehmen, sondern in eine feste einsetzen:
   *
   * ```ts
   * fileUrl: ({ value }) => `/dateien/${encodeURIComponent(value)}`
   * ```
   */
  readonly fileUrl?: (file: WfSubmittedFile) => string | null;
  /**
   * Weitere Herkunft, auf die `fileUrl` zeigen darf, z. B. `https://dateien.example.org`. Sonst wird
   * nur die Herkunft der Seite verlinkt.
   */
  readonly fileOrigins?: readonly string[];
  /** Nimmt ein Bild für eine Vorlage an und liefert seine Adresse; ohne ihn gibt es nur «Bild-URL». */
  readonly uploadImage?: (file: File) => Promise<string>;
  /**
   * Blendet «Workflow löschen» in Übersicht und Editor aus, wie das Attribut `hide-delete`. Ein Schutz ist
   * das nicht: Was erlaubt ist, entscheidet der Server.
   */
  readonly hideDelete?: boolean;
  /**
   * Der Editor speichert nur Entwürfe und zeigt keinen Status, wie das Attribut `drafts-only`; das Veröffentlichen übernimmt die
   * Host-App. Durchsetzen muss es der Server (`draftsOnly` bzw. `editor.drafts_only`); ist er so
   * eingestellt, richtet sich der Editor auch ohne diese Angabe danach.
   */
  readonly draftsOnly?: boolean;
  /** Der Editor zeigt jeden Workflow schreibgeschützt, wie das Attribut `readonly`. Ein Schutz ist das nicht, siehe `hideDelete`. */
  readonly editorReadOnly?: boolean;
  /** Ersetzt einzelne Texte des deutschen Katalogs oder alle. */
  readonly messages?: Partial<WfElementMessages>;
  /**
   * Sprache für Datum und Zeit, z. B. `fr-CH`; Standard `de-CH` wie die Texte. Wer `messages`
   * übersetzt, setzt sie dazu. Das `lang` der Seite zählt nicht: Es sagt nichts über die Texte.
   */
  readonly locale?: string;
  /**
   * Eigener Zugang zur API statt `fetch`; `apiBase`, `headers` und `credentials` gelten dann
   * nicht. Es genügt, was die Elemente der Seite brauchen.
   */
  readonly api?: Partial<WfElementsApi>;
}

interface Shared {
  config: WfElementsConfig;
  readonly listeners: Set<() => void>;
}

/** Auf der Seite statt im Modul: `wf-elements.js` und `wf-templates.js` teilen die Einstellungen. */
const KEY = Symbol.for('@apollo29/workflow-elements');
const page = globalThis as unknown as Record<symbol, Shared | undefined>;
const shared = (page[KEY] ??= { config: {}, listeners: new Set() });

/**
 * Einstellungen für alle Elemente der Seite. Mehrere Aufrufe ergänzen sich; Elemente, die
 * schon dastehen, übernehmen sie.
 */
export function configureWorkflowElements(config: WfElementsConfig): void {
  shared.config = { ...shared.config, ...config };
  for (const listener of [...shared.listeners]) {
    listener();
  }
}

export function sharedConfig(): WfElementsConfig {
  return shared.config;
}

/** @returns meldet den Empfänger wieder ab */
export function onConfigChange(listener: () => void): () => void {
  shared.listeners.add(listener);
  return () => shared.listeners.delete(listener);
}
