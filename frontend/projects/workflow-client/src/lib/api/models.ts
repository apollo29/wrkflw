/*
 * Typen der HTTP-API v3 (docs/openapi.yaml). Von Hand gepflegt; ein Test im Backend
 * stellt sicher, dass die Routen mit der Dokumentation übereinstimmen.
 */

export type InstanceStatus =
  'running' | 'waiting_event' | 'waiting_timer' | 'completed' | 'failed' | 'cancelled' | 'rejected';
export type DefinitionStatus = 'active' | 'inactive' | 'draft';
export type TemplateType = 'email' | 'page';
export type StepType = 'automatic' | 'interactive' | 'timer' | 'approval' | 'tasks';
export type AuthType = 'none' | 'bearer' | 'api_key' | 'basic';
export type FieldType = 'text' | 'number' | 'bool' | 'date' | 'datetime';
export type JsonObject = Record<string, unknown>;

// ------------------------------------------------------------------ Instanzen

export interface InstanceBrief {
  readonly id: string;
  readonly status: InstanceStatus;
  readonly currentStep: string;
}

export interface Instance extends InstanceBrief {
  readonly definitionId: string;
  readonly definitionVersion: number;
  readonly subjectType: string | null;
  readonly subjectId: string | null;
  readonly wakeAt: string | null;
  readonly context: JsonObject;
  readonly lastError: string | null;
}

export interface InstanceSummary {
  readonly id: string;
  readonly definitionId: string;
  readonly definitionVersion: number;
  readonly definitionName: string;
  readonly currentStep: string;
  readonly status: InstanceStatus;
  readonly subjectType: string | null;
  readonly subjectId: string | null;
  readonly wakeAt: string | null;
  readonly lastError: string | null;
  readonly createdAt: string;
  readonly updatedAt: string;
  /** Fehlgeschlagen und nicht gelöscht: lässt sich fortsetzen (Engine ab 4.1). */
  readonly resumable?: boolean;
  /** Seit wann der Hintergrundlauf nicht weiterkommt, weil sich der Inhalt nicht lesen lässt (Engine ab 4.1). */
  readonly blockedSince?: string | null;
  /** Stand der Aufgaben, solange der Durchlauf auf welche wartet (Engine ab 4.1, ADR 26). */
  readonly tasks?: TaskProgress;
}

export interface InstanceFilter {
  readonly status?: InstanceStatus;
  readonly definition?: string;
  readonly subjectType?: string;
  readonly subjectId?: string;
  readonly limit?: number;
  readonly offset?: number;
}

export interface InstanceList {
  readonly instances: readonly InstanceSummary[];
  readonly counts: Readonly<Record<InstanceStatus, number>>;
}

export interface StepEvent {
  readonly event: string;
  readonly label: string;
}

export interface CurrentStep {
  readonly instanceId: string;
  readonly status: InstanceStatus;
  readonly step: string;
  readonly type: StepType;
  readonly interactive: boolean;
  readonly finished: boolean;
  readonly ui: JsonObject;
  readonly events: readonly StepEvent[];
  readonly canGoBack: boolean;
  readonly context: JsonObject;
  /** Stand der Aufgaben, solange der Durchlauf an einem Schritt der Art `tasks` wartet. */
  readonly tasks?: TaskProgress;
}

export interface HistoryEntry {
  readonly kind: string;
  readonly step: string | null;
  readonly detail: JsonObject;
  readonly at: string;
}

export interface StartRequest {
  readonly context?: JsonObject;
  readonly subjectType?: string;
  readonly subjectId?: string;
}

// ------------------------------------------------------------------ Definitionen

export interface StructureTransition {
  readonly to: string;
  readonly conditional: boolean;
  readonly event: string | null;
}

/** Ein Feld des Startkontexts (`inputs` der Definition, F-39). */
export interface StructureInput {
  readonly name: string;
  readonly label: string;
  readonly required: boolean;
}

export interface DefinitionStructure {
  readonly startStep: string;
  readonly steps: readonly {
    readonly name: string;
    readonly kind: string;
    readonly transitions: readonly StructureTransition[];
  }[];
  /** Startkontext; fehlt bei Engines vor 3.3. */
  readonly inputs?: readonly StructureInput[];
}

export interface DefinitionSummary {
  readonly id: string;
  readonly name: string;
  readonly version: number;
  readonly status: DefinitionStatus;
  readonly updatedAt: string;
  readonly runningInstances: number;
  readonly totalInstances: number;
  readonly olderVersions: number;
  readonly structure: DefinitionStructure | null;
  /** Laufende Durchläufe auf älteren Versionen (E-66); fehlt bei älteren Engines. */
  readonly olderRunning?: readonly { readonly version: number; readonly running: number }[];
  /** Womit neue Durchläufe starten, auch neben einem neueren Entwurf; `null`: ausgeschaltet (seit 4.1). */
  readonly activeVersion?: number | null;
  /** Startkontext der aktiven Version (seit 4.1). */
  readonly activeInputs?: readonly StructureInput[] | null;
  /** Ausgeschaltet und ohne laufende Durchläufe: Löschen lässt sich anbieten (seit 4.1). */
  readonly deletable?: boolean;
}

export interface DefinitionVersion {
  readonly id: string;
  readonly version: number;
  readonly status: DefinitionStatus;
  readonly readOnly: boolean;
  readonly updatedAt: string;
  /** Kennzeichen des Stands, nur zum Zurückschicken (seit 4.0). */
  readonly revision?: string;
  /** Womit neue Durchläufe starten; `null`: ausgeschaltet (seit 4.1). */
  readonly activeVersion?: number | null;
  /** Ein Entwurf, der sich verwerfen lässt (seit 4.1). */
  readonly discardable?: boolean;
  /** Ausgeschaltet und ohne laufende Durchläufe: Löschen lässt sich anbieten (seit 4.1). */
  readonly deletable?: boolean;
  /** Alle Durchläufe des Workflows, auch beendete (seit 4.1). */
  readonly totalInstances?: number;
  readonly definition: JsonObject;
}

export interface VersionSummary {
  readonly version: number;
  readonly name: string;
  readonly status: DefinitionStatus;
  readonly createdAt: string;
  readonly updatedAt: string;
  readonly runningInstances: number;
  readonly totalInstances: number;
  readonly deletable: boolean;
  /** `current` (seit 4.1): Die Version bestimmt, ob neue Durchläufe starten. */
  readonly deleteBlockedBy: 'latest' | 'current' | 'referenced' | null;
}

export interface ValidationError {
  readonly code: string;
  readonly message: string;
  readonly step: string | null;
  readonly transition: number | null;
}

export interface SaveDefinitionRequest {
  readonly definition: JsonObject;
  readonly name?: string;
  readonly status?: DefinitionStatus;
  /** Nur neu anlegen; gibt es die ID schon, antwortet die API mit 409 `exists`. */
  readonly create?: boolean;
  /** Nur diesen Stand ersetzen, sonst 409 `stale`. */
  readonly revision?: string;
}

export interface SavedDefinition {
  readonly id: string;
  readonly version: number;
  readonly status: DefinitionStatus;
  readonly newVersion: boolean;
  readonly revision?: string;
  /** Womit neue Durchläufe starten; `null`: ausgeschaltet (seit 4.1). */
  readonly activeVersion?: number | null;
  /** Ein Entwurf, der sich verwerfen lässt (seit 4.1). */
  readonly discardable?: boolean;
  /** Ausgeschaltet und ohne laufende Durchläufe: Löschen lässt sich anbieten (seit 4.1). */
  readonly deletable?: boolean;
  /** Alle Durchläufe des Workflows, auch beendete (seit 4.1). */
  readonly totalInstances?: number;
  readonly validation: readonly ValidationError[];
}

export interface ValidationResult {
  readonly valid: boolean;
  readonly errors: readonly ValidationError[];
}

// ------------------------------------------------------------------ Kataloge

export interface ActionInfo {
  readonly key: string;
  readonly label: string;
  readonly fields: readonly {
    readonly name: string;
    readonly label: string;
    readonly type: string;
    /** Auswahl bei `type` `select` (seit 4.1). */
    readonly options?: readonly { readonly value: string; readonly label: string }[];
  }[];
}

export interface ModelInfo {
  readonly name: string;
  readonly label: string;
  readonly idField: string;
  readonly fields: readonly {
    readonly name: string;
    readonly label: string;
    readonly type: FieldType;
    readonly writable: boolean;
  }[];
  readonly operations: {
    readonly load: boolean;
    readonly find: boolean;
    readonly update: boolean;
    readonly create: boolean;
  };
}

export interface UploadHandler {
  readonly key: string;
  readonly label: string;
  readonly description: string;
}

/** Eine Rolle der Host-App (`GET /roles`). */
export interface RoleInfo {
  readonly key: string;
  readonly label: string;
}

/** Welche optionalen Teile die Host-App eingeschaltet hat (`GET /capabilities`). */
export interface Capabilities {
  /** REST-Verbindungen, REST-Datenmodelle und Trigger ohne Code (9.16). */
  readonly dataSources: boolean;
  /** Endpunkte für den Schritt «API-Aufruf» (ADR 14); fehlt bei Engines vor 3.4. */
  readonly apiEndpoints?: boolean;
  /** Öffentliche Adressen für den Start von Workflows; fehlt bei älteren Engines. */
  readonly publications?: boolean;
  /** Aufgaben (ADR 26); fehlt bei Engines vor 4.1. */
  readonly tasks?: boolean;
  /** Die Host-App liefert die Rollen für Freigaben; fehlt bei Engines vor 4.1. */
  readonly roles?: boolean;
  /** Der Server nimmt nur Entwürfe an, veröffentlicht wird in der Host-App; fehlt vor 4.1. */
  readonly draftsOnly?: boolean;
}

// ------------------------------------------------------------------ Endpunkte (ADR 14)

export interface ResponseFieldSpec {
  readonly name: string;
  /** Punkt-Pfad in der Antwort, Ziffern für Listen: `data.items.0.id`. */
  readonly path: string;
}

/** Endpunkt einer Verbindung für den Schritt «API-Aufruf». */
export interface RestEndpoint {
  readonly name: string;
  readonly label: string;
  readonly connection: string;
  readonly method: string;
  /** Relativ zur Basis-Adresse, Parameter in geschweiften Klammern: `/kunden/{kundeId}`. */
  readonly path: string;
  readonly pathParams?: readonly string[];
  /** JSON Schema des Payloads als Text; nur bei POST, PUT, PATCH. */
  readonly requestSchema: string | null;
  readonly responseFields: readonly ResponseFieldSpec[];
}

/** Katalog des Editors: Endpunkt mit dem Namen seiner Verbindung, ohne Adresse. */
export interface ApiEndpointInfo extends RestEndpoint {
  readonly connectionName: string;
}

// ------------------------------------------------------------------ Veröffentlichungen

/** Eine öffentliche Adresse, über die Unbekannte einen Workflow starten. */
export interface Publication {
  /** Teil der Adresse nach dem Präfix der Host-App; nach dem Speichern fest. */
  readonly name: string;
  readonly definitionId: string;
  readonly title: string;
  readonly description: string;
  readonly active: boolean;
  /** Letzter gültiger Tag als `YYYY-MM-DD`, null = unbefristet. */
  readonly validUntil: string | null;
  readonly fixedInputs: Readonly<Record<string, string>>;
  readonly urlInputs: readonly string[];
  readonly starts: number;
  readonly updatedAt: string | null;
  /** Fertige öffentliche Adresse. */
  readonly url: string;
}

export type PublicationInput = Omit<Publication, 'starts' | 'updatedAt' | 'url'>;

// ------------------------------------------------------------------ Vorlagen

export interface TemplateSummary {
  readonly id: string;
  readonly name: string;
  readonly type: TemplateType;
}

export interface Template extends TemplateSummary {
  readonly subject: string;
  readonly body: string;
  /** Kennzeichen des Stands (ab Engine 4.0), nur zum Zurückschicken. */
  readonly revision?: string;
}

/** Zum Speichern. Ohne `create` und `revision` ersetzt es eine bestehende Vorlage ohne Rückfrage. */
export interface TemplateInput extends Omit<Template, 'id'> {
  /** Nur neu anlegen; gibt es die ID schon, antwortet die API mit 409 `exists`. */
  readonly create?: boolean;
}

export interface Usage {
  readonly definitionId: string;
  readonly version: number;
  readonly step: string;
}

// ------------------------------------------------------------------ Datenquellen

export interface Connection {
  readonly id: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly authType: AuthType;
  readonly authHeader: string | null;
  readonly secretStored: boolean;
}

export interface ConnectionInput {
  readonly id?: string;
  readonly name: string;
  readonly baseUrl: string;
  readonly authType: AuthType;
  readonly authHeader?: string;
  /** Nur senden, nie anzeigen (F-135). */
  readonly secret?: string;
}

export interface ConnectionTest {
  readonly ok: boolean;
  readonly status: number | null;
  readonly durationMs: number;
  readonly message: string | null;
}

export interface RestOperation {
  readonly method?: string;
  readonly path: string;
}

export interface RestModel {
  readonly name: string;
  readonly label: string;
  readonly connection: string;
  readonly idField?: string;
  readonly listPath?: string;
  readonly subset?: Readonly<Record<string, string>>;
  readonly operations: Partial<Record<'load' | 'find' | 'update' | 'create', RestOperation>>;
  readonly fields: readonly {
    readonly name: string;
    readonly label?: string;
    readonly type?: FieldType;
    readonly path?: string;
    readonly writable?: boolean;
  }[];
}

export interface SampleResult {
  readonly status: number;
  readonly tree: unknown;
  readonly paths: readonly {
    readonly path: string;
    readonly type: string;
    readonly sample: string | number | boolean | null;
  }[];
}

export interface ModelUsage {
  readonly name: string;
  readonly definitions: readonly (Usage & { readonly fields: readonly string[] })[];
  readonly triggers: readonly string[];
}

export interface TriggerCondition {
  readonly field: string;
  readonly operator: string;
  readonly value: string | number | boolean | null;
}

export interface Trigger {
  readonly id: string;
  readonly name: string;
  readonly model: string;
  readonly conditions: readonly TriggerCondition[];
  readonly definitionId: string;
  readonly inputs: Readonly<Record<string, string>>;
  readonly intervalMinutes: number;
  readonly lockDays: number;
  readonly active: boolean;
  readonly lastPolledAt?: string | null;
}

export interface AuditEntry {
  readonly at: string;
  readonly actor: { readonly id: string; readonly name: string };
  readonly action: string;
  readonly objectType: string;
  readonly objectId: string;
  readonly detail: JsonObject;
}

// ------------------------------------------------------------------ Fehler

export interface ApiErrorBody {
  readonly error: {
    readonly code: string;
    readonly message: string;
    readonly details?: {
      readonly fields?: Readonly<Record<string, readonly string[]>>;
      readonly missing?: readonly string[];
      readonly errors?: readonly ValidationError[];
    } & JsonObject;
  };
}

// Aufgaben (ADR 26)

/** Etwa «1 von 3»; gezählt wird nur die neueste Runde. */
export interface TaskProgress {
  readonly done: number;
  readonly total: number;
}

interface TaskBase {
  readonly id: number;
  readonly instanceId: string;
  readonly step: string;
  readonly key: string;
  readonly title: string;
  readonly role: string;
  readonly openedAt: string;
  readonly dueAt: string | null;
  readonly overdue: boolean;
}

/** Eine Zeile in «Meine Aufgaben», mit dem Stand ihres Durchlaufs (`docs/schema/step-ui.v1.json`, `taskList`). */
export interface TaskItem extends TaskBase, TaskProgress {
  readonly definitionId: string;
  readonly definitionName: string;
  readonly subjectType: string | null;
  readonly subjectId: string | null;
}

export interface TaskList {
  readonly tasks: readonly TaskItem[];
  readonly total: number;
}

export interface InstanceTask extends TaskBase {
  readonly round: number;
  readonly state: 'open' | 'done' | 'skipped';
  readonly canComplete: boolean;
  readonly doneAt: string | null;
  /** Nur für Admins. */
  readonly doneBy?: { readonly id: string; readonly name: string } | null;
  /** Nur für Admins. */
  readonly comment?: string | null;
}

/** Alle Aufgaben eines Durchlaufs, auch aus früheren Runden. */
export interface InstanceTasks extends TaskProgress {
  readonly instanceId: string;
  readonly tasks: readonly InstanceTask[];
}

// Freigaben (ADR 18)

/** Eine Zeile in «Meine Freigaben» (`docs/schema/step-ui.v1.json`, `approvalItem`). */
export interface ApprovalItem {
  readonly id: number;
  readonly instanceId: string;
  readonly definitionId: string;
  readonly definitionName: string;
  readonly step: string;
  readonly title: string;
  readonly role: string;
  readonly level: number;
  readonly subjectType: string | null;
  readonly subjectId: string | null;
  readonly requestedAt: string;
  readonly dueAt: string | null;
  readonly overdue: boolean;
}

export interface ApprovalList {
  readonly approvals: readonly ApprovalItem[];
  readonly total: number;
}

export interface ApprovalDecision {
  readonly state: 'open' | 'approved' | 'rejected' | 'skipped';
  readonly decidedAt: string | null;
  readonly decidedBy: { readonly id: string; readonly name: string } | null;
  readonly comment: string | null;
}

/** Eine eingereichte Angabe; bei `hidden` gibt der Server den Wert nicht aus. */
export interface SubmittedField {
  readonly name: string;
  readonly step: string;
  readonly label: string;
  readonly type: string;
  readonly options?: unknown;
  readonly value?: unknown;
  readonly hidden?: true;
}

export interface PreviousApproval extends ApprovalDecision {
  readonly id: number;
  readonly step: string;
  readonly title: string;
  readonly role: string;
  readonly level: number;
}

/** Freigabe mit allem, was es zum Entscheiden braucht. */
export interface Approval extends ApprovalItem, ApprovalDecision {
  readonly instanceStatus: InstanceStatus;
  readonly canDecide: boolean;
  readonly blockedReason: 'role' | 'submitter' | 'other_level' | 'not_open' | null;
  /** Für eine Ablehnung gibt es einen eigenen Weg (ADR 29); fehlt bei Engines vor 4.1. */
  readonly rejectContinues?: boolean;
  readonly fields: readonly SubmittedField[];
  readonly previous: readonly PreviousApproval[];
}
