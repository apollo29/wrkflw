import type { WfRunnerMessages } from '../../workflow-client/src/lib/i18n/messages.runner.de';
import type { WfRunnerApi } from './api';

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
  /** Ersetzt einzelne Texte des deutschen Katalogs oder alle. */
  readonly messages?: Partial<WfRunnerMessages>;
  /** Eigener Zugang zur API statt `fetch`; `apiBase`, `headers` und `credentials` gelten dann nicht. */
  readonly api?: WfRunnerApi;
}

let shared: WfElementsConfig = {};
const listeners = new Set<() => void>();

/**
 * Einstellungen für alle Elemente der Seite. Mehrere Aufrufe ergänzen sich; Elemente, die
 * schon dastehen, übernehmen sie.
 */
export function configureWorkflowElements(config: WfElementsConfig): void {
  shared = { ...shared, ...config };
  for (const listener of [...listeners]) {
    listener();
  }
}

export function sharedConfig(): WfElementsConfig {
  return shared;
}

/** @returns meldet den Empfänger wieder ab */
export function onConfigChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
