import { EnvironmentProviders, InjectionToken, makeEnvironmentProviders } from '@angular/core';
import { WF_MESSAGES } from '../i18n/i18n';
import { MESSAGES_DE, WfMessages } from '../i18n/messages.de';

export type WfTheme = 'hell' | 'dunkel' | 'system';

/** Ergebnis eines Uploads: gespeicherter Wert (z. B. Datei-ID) oder Ablehnung mit Grund (F-54). */
export type WfUploadResult = { readonly value: string } | { readonly rejected: string };

export interface WfUploadContext {
  /** Datei-Prüfung des Feldes, wie im Editor gewählt. */
  readonly handler: string | null;
  readonly instanceId: string;
  readonly step: string;
  readonly field: string;
}

/** Lädt ein Bild für den HTML-Editor hoch und gibt seine öffentliche `https:`-Adresse zurück. */
export type WfUploadImage = (file: File) => Promise<string>;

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

/**
 * Adresse einer eingereichten Datei. Wer sie öffnen darf, prüft die Host-App dahinter. Den Wert nie
 * selbst als Adresse nehmen, sondern in eine feste einsetzen:
 *
 * ```ts
 * fileUrl: ({ value }) => `/dateien/${encodeURIComponent(value)}`
 * ```
 */
export type WfFileUrl = (file: WfSubmittedFile) => string | null;

/** Einstellungen der Host-App für die Admin-Oberfläche. */
export interface WorkflowAdminConfig {
  /** Basis-URL der Engine-API, z. B. `/api` oder `https://host/wrkflw`. */
  readonly apiBaseUrl: string;
  /** Fester Schlüssel für `Authorization: Bearer …` (ApiKeyAccessResolver). */
  readonly apiKey?: string;
  /** Alternativ: Token je Anfrage, z. B. aus der Sitzung der Host-App. */
  readonly authToken?: () => string | null;
  /** Ersetzt einzelne Texte des deutschen Katalogs oder alle. */
  readonly messages?: Partial<WfMessages>;
  /** Standard: `system` (folgt `prefers-color-scheme`). */
  readonly theme?: WfTheme;
  /** Upload für Datei-Felder im Runner; ohne sie zeigt der Runner nur einen Hinweis. */
  readonly uploadFile?: WfUploadFile;
  /** Bild-Upload im HTML-Editor; ohne ihn gibt es nur «Bild-URL». */
  readonly uploadImage?: WfUploadImage;
  /** Links auf eingereichte Dateien in Freigaben; ohne sie steht dort nur «Datei vorhanden». */
  readonly fileUrl?: WfFileUrl;
  /**
   * Weitere Herkunft, auf die `fileUrl` zeigen darf, z. B. `https://dateien.example.org`. Sonst wird
   * nur die Herkunft der Seite verlinkt.
   */
  readonly fileOrigins?: readonly string[];
  /**
   * Blendet «Workflow löschen» in Übersicht und Editor aus. Ein Schutz ist das nicht: Was erlaubt ist,
   * entscheidet der Server.
   */
  readonly hideDelete?: boolean;
  /**
   * Der Editor speichert nur Entwürfe und zeigt keinen Status; das Veröffentlichen übernimmt die
   * Host-App. Durchsetzen muss es der Server (`draftsOnly` bzw. `editor.drafts_only`); ist er so
   * eingestellt, richtet sich der Editor auch ohne diese Angabe danach.
   */
  readonly draftsOnly?: boolean;
  /** Der Editor zeigt jeden Workflow schreibgeschützt. Ein Schutz ist das nicht, siehe `hideDelete`. */
  readonly editorReadOnly?: boolean;
}

export interface ResolvedWorkflowAdminConfig {
  readonly apiBaseUrl: string;
  readonly authToken: () => string | null;
  readonly theme: WfTheme;
  readonly uploadFile: WfUploadFile | null;
  readonly uploadImage: WfUploadImage | null;
  readonly fileUrl?: WfFileUrl | null;
  readonly fileOrigins?: readonly string[];
  readonly hideDelete?: boolean;
  readonly draftsOnly?: boolean;
  readonly editorReadOnly?: boolean;
}

export const WF_CONFIG = new InjectionToken<ResolvedWorkflowAdminConfig>('WF_CONFIG');

export function resolveConfig(config: WorkflowAdminConfig): ResolvedWorkflowAdminConfig {
  const base = config.apiBaseUrl.trim().replace(/\/+$/, '');
  const key = config.apiKey;
  return {
    apiBaseUrl: base,
    authToken: config.authToken ?? (() => (key !== undefined && key !== '' ? key : null)),
    theme: config.theme ?? 'system',
    uploadFile: config.uploadFile ?? null,
    uploadImage: config.uploadImage ?? null,
    fileUrl: config.fileUrl ?? null,
    fileOrigins: config.fileOrigins ?? [],
    hideDelete: config.hideDelete ?? false,
    draftsOnly: config.draftsOnly ?? false,
    editorReadOnly: config.editorReadOnly ?? false,
  };
}

/**
 * Bindet die Admin-Oberfläche ein. `provideHttpClient()` gibt die Host-App selbst an.
 *
 * ```ts
 * providers: [provideHttpClient(withFetch()), provideWorkflowAdmin({ apiBaseUrl: '/api' })]
 * ```
 */
export function provideWorkflowAdmin(config: WorkflowAdminConfig): EnvironmentProviders {
  return makeEnvironmentProviders([
    { provide: WF_CONFIG, useValue: resolveConfig(config) },
    { provide: WF_MESSAGES, useValue: { ...MESSAGES_DE, ...config.messages } },
  ]);
}
