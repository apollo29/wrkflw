import type {
  ActionInfo,
  ApiEndpointInfo,
  ApiErrorBody,
  AuditEntry,
  Capabilities,
  Connection,
  ConnectionInput,
  ConnectionTest,
  CurrentStep,
  DefinitionSummary,
  DefinitionVersion,
  HistoryEntry,
  InstanceBrief,
  InstanceList,
  InstanceStatus,
  JsonObject,
  ModelInfo,
  ModelUsage,
  Publication,
  PublicationInput,
  RestEndpoint,
  RestModel,
  SampleResult,
  SavedDefinition,
  SaveDefinitionRequest,
  Template,
  TemplateInput,
  TemplateSummary,
  TemplateType,
  Trigger,
  RoleInfo,
  UploadHandler,
  Usage,
  ValidationError,
  ValidationResult,
  VersionSummary,
} from '../../workflow-client/src/lib/api/models';
import type { Approval, ApprovalList, Decision } from './approvals/model';
import type { WfElementsConfig } from './config';

/** Was der Runner von der Engine-API braucht. Fehler kommen als {@link WfApiError}. */
export interface WfRunnerApi {
  currentStep(instanceId: string, signal: AbortSignal): Promise<CurrentStep>;
  sendEvent(
    instanceId: string,
    event: string,
    payload: JsonObject,
    idempotencyKey: string,
  ): Promise<unknown>;
  /** Die Antwort nennt den Durchlauf, der weitergeht; das kann der Eltern-Ablauf sein. */
  back(instanceId: string, idempotencyKey: string): Promise<{ readonly id: string }>;
  template(id: string, signal: AbortSignal): Promise<{ readonly body: string }>;
}

/** Was die Freigaben brauchen (`docs/schritt-ui.md`). */
export interface WfApprovalApi {
  approvals(limit: number, offset: number, signal: AbortSignal): Promise<ApprovalList>;
  approval(id: string, signal: AbortSignal): Promise<Approval>;
  /** Antwortet mit dem Stand des Durchlaufs nach dem Entscheid. */
  decide(
    id: string,
    decision: Decision,
    comment: string | null,
  ): Promise<{ readonly status: InstanceStatus }>;
}

/** Workflow mit allen Versionen löschen, in Übersicht und Editor. */
export interface WfDeleteApi {
  /**
   * Freiwillig (seit 4.1): Fehlt es, bieten Übersicht und Editor «Workflow löschen» nicht an. Abgelehnt als
   * {@link WfApiError} `not_deletable` mit den Gründen in `details`.
   */
  deleteDefinition?(id: string, revision: string): Promise<unknown>;
}

/** Was `<wf-overview>` braucht; Antworten wie in `docs/openapi.yaml`. */
export interface WfOverviewApi extends WfDeleteApi {
  /** Freiwillig (seit 4.1): für «Workflow löschen», mit `revision` der neuesten Version. */
  definition?(id: string, signal: AbortSignal): Promise<DefinitionVersion>;
  definitions(signal: AbortSignal): Promise<{ readonly definitions: readonly DefinitionSummary[] }>;
  versions(
    definitionId: string,
    signal: AbortSignal,
  ): Promise<{ readonly versions: readonly VersionSummary[] }>;
  deleteVersion(definitionId: string, version: number): Promise<unknown>;
}

/** Was die Vorlagen brauchen; Antworten wie in `docs/openapi.yaml`. */
export interface WfTemplatesApi extends Pick<WfOverviewApi, 'definitions'> {
  templates(
    type: TemplateType,
    signal: AbortSignal,
  ): Promise<{ readonly templates: readonly TemplateSummary[] }>;
  /** Die ganze Vorlage; der Runner begnügt sich mit {@link WfRunnerApi.template}. */
  loadTemplate(id: string, signal: AbortSignal): Promise<Template>;
  /** 409 `exists` bzw. `stale` mit `create` bzw. `revision`, wie in `docs/openapi.yaml`. */
  saveTemplate(id: string, template: TemplateInput): Promise<Template>;
  deleteTemplate(id: string): Promise<unknown>;
  templateUsage(id: string, signal: AbortSignal): Promise<{ readonly usage: readonly Usage[] }>;
  definitionVersion(
    definitionId: string,
    version: number,
    signal: AbortSignal,
  ): Promise<DefinitionVersion>;
}

/** Was der Editor braucht; Antworten wie in `docs/openapi.yaml`. */
export interface WfEditorApi
  extends Pick<WfTemplatesApi, 'definitions' | 'definitionVersion' | 'templates'>, WfDeleteApi {
  definition(id: string, signal: AbortSignal): Promise<DefinitionVersion>;
  /** Abgelehnt als {@link WfApiError} mit `errors`, wenn eine aktive Fassung Fehler hat. */
  saveDefinition(id: string, request: SaveDefinitionRequest): Promise<SavedDefinition>;
  /** Freiwillig (seit 4.1): Fehlt es, bietet der Editor «Entwurf verwerfen» nicht an. */
  discardDraft?(id: string, revision: string): Promise<DefinitionVersion>;
  /** Prüft nur. */
  validateDefinition(definition: JsonObject): Promise<ValidationResult>;
  actions(signal: AbortSignal): Promise<{ readonly actions: readonly ActionInfo[] }>;
  dataModels(
    writable: boolean,
    signal: AbortSignal,
  ): Promise<{ readonly models: readonly ModelInfo[] }>;
  uploadHandlers(signal: AbortSignal): Promise<{ readonly handlers: readonly UploadHandler[] }>;
  apiEndpoints(signal: AbortSignal): Promise<{ readonly endpoints: readonly ApiEndpointInfo[] }>;
  /** Freiwillig (seit 4.1), ebenso {@link roles}: Fehlen sie, ist die Rolle ein Textfeld. */
  capabilities?(signal: AbortSignal): Promise<Capabilities>;
  roles?(signal: AbortSignal): Promise<{ readonly roles: readonly RoleInfo[] }>;
}

/** Was die Liste der Durchläufe braucht; Antworten wie in `docs/openapi.yaml`. */
export interface WfInstancesApi extends Pick<WfOverviewApi, 'definitions'> {
  /** `status` `null`: alle. */
  instances(
    status: InstanceStatus | null,
    limit: number,
    offset: number,
    signal: AbortSignal,
  ): Promise<InstanceList>;
  instanceHistory(
    id: string,
    signal: AbortSignal,
  ): Promise<{ readonly history: readonly HistoryEntry[] }>;
  cancelInstance(id: string): Promise<unknown>;
  /** Fehlt sie (eigene Umsetzung von vor 4.1), zeigt das Element «Fortsetzen» nicht. */
  resumeInstance?(id: string): Promise<InstanceBrief>;
}

/** Was die Veröffentlichungen brauchen; Antworten wie in `docs/openapi.yaml`. */
export interface WfPublicationsApi extends Pick<
  WfTemplatesApi,
  'definitions' | 'definitionVersion'
> {
  /** Welche Teile die Host-App eingeschaltet hat. */
  capabilities(signal: AbortSignal): Promise<Capabilities>;
  publications(signal: AbortSignal): Promise<{ readonly publications: readonly Publication[] }>;
  publication(name: string, signal: AbortSignal): Promise<Publication>;
  /** 409 `exists`, wenn es den Namen schon gibt. */
  createPublication(publication: PublicationInput): Promise<Publication>;
  /** Der Name bleibt fest. */
  updatePublication(name: string, publication: PublicationInput): Promise<Publication>;
  deletePublication(name: string): Promise<unknown>;
}

/** Was die Datenquellen brauchen; Antworten wie in `docs/openapi.yaml`. Alles verlangt das Admin-Recht. */
export interface WfDataSourcesApi
  extends
    Pick<WfPublicationsApi, 'capabilities' | 'definitions' | 'definitionVersion'>,
    Pick<WfEditorApi, 'dataModels'> {
  connections(signal: AbortSignal): Promise<{ readonly connections: readonly Connection[] }>;
  /** Zugangsdaten stehen nie in einer Antwort, nur `secretStored`. */
  connection(id: string, signal: AbortSignal): Promise<Connection>;
  /** 409, wenn es die ID schon gibt. */
  createConnection(connection: ConnectionInput & { readonly id: string }): Promise<Connection>;
  /** Ohne Zugangsdaten; die ersetzt nur {@link replaceSecret}. */
  updateConnection(id: string, connection: ConnectionInput): Promise<Connection>;
  replaceSecret(id: string, secret: string): Promise<Connection>;
  /** 422, solange etwas die Verbindung verwendet. */
  deleteConnection(id: string): Promise<unknown>;
  testConnection(id: string): Promise<ConnectionTest>;
  connectionUsage(id: string, signal: AbortSignal): Promise<ConnectionUsage>;
  endpoints(signal: AbortSignal): Promise<{ readonly endpoints: readonly RestEndpoint[] }>;
  endpoint(name: string, signal: AbortSignal): Promise<RestEndpoint>;
  createEndpoint(endpoint: RestEndpoint): Promise<RestEndpoint>;
  updateEndpoint(name: string, endpoint: RestEndpoint): Promise<RestEndpoint>;
  deleteEndpoint(name: string): Promise<unknown>;
  /** Die hier beschriebenen Datenmodelle; {@link WfEditorApi.dataModels} kennt auch die der Host-App. */
  restModels(signal: AbortSignal): Promise<{ readonly models: readonly RestModel[] }>;
  restModel(name: string, signal: AbortSignal): Promise<RestModel>;
  createModel(model: RestModel): Promise<RestModel>;
  updateModel(name: string, model: RestModel): Promise<RestModel>;
  /** 422, solange ein Ablauf oder Trigger das Modell verwendet. */
  deleteModel(name: string): Promise<unknown>;
  modelUsage(name: string, signal: AbortSignal): Promise<ModelUsage>;
  /** Lädt einen Datensatz mit der noch ungespeicherten Beschreibung. */
  sampleModel(model: RestModel, id: string, signal: AbortSignal): Promise<SampleResult>;
  triggers(signal: AbortSignal): Promise<{ readonly triggers: readonly Trigger[] }>;
  trigger(id: string, signal: AbortSignal): Promise<Trigger>;
  createTrigger(trigger: Trigger): Promise<Trigger>;
  updateTrigger(id: string, trigger: Omit<Trigger, 'id'>): Promise<Trigger>;
  deleteTrigger(id: string): Promise<unknown>;
  /** Zählt nur, startet nichts. */
  checkTrigger(id: string): Promise<{ readonly matches: number }>;
  /** Die neusten Einträge des Protokolls zu einem Objekt. */
  sourceAudit(
    type: string,
    id: string,
    limit: number,
    signal: AbortSignal,
  ): Promise<{ readonly entries: readonly AuditEntry[] }>;
}

export interface ConnectionUsage {
  readonly models: readonly string[];
  readonly endpoints?: readonly string[];
}

/** Zugang zur API für alle Elemente. */
export interface WfElementsApi
  extends
    WfRunnerApi,
    WfApprovalApi,
    WfOverviewApi,
    WfTemplatesApi,
    WfEditorApi,
    WfInstancesApi,
    WfPublicationsApi,
    WfDataSourcesApi {
  capabilities(signal: AbortSignal): Promise<Capabilities>;
  definition: WfEditorApi['definition'];
}

/**
 * Ein Fehler der Engine-API (ADR 11). `code` ist `network`, wenn der Server nicht
 * antwortet, sonst der Code aus `{error: {code}}`.
 */
export class WfApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message = '',
    readonly fields: Readonly<Record<string, readonly string[]>> = {},
    /** Prüfbericht einer abgelehnten Definition. */
    readonly errors: readonly ValidationError[] = [],
    /** Weitere Angaben der Engine, z. B. warum sich ein Workflow nicht löschen lässt. */
    readonly details: JsonObject = {},
  ) {
    super(message);
    this.name = 'WfApiError';
  }

  /** Auch für einen eigenen {@link WfRunnerApi}, der Fehler mit denselben Angaben wirft. */
  static from(error: unknown): WfApiError {
    if (error instanceof WfApiError) {
      return error;
    }
    const e = (error ?? {}) as Partial<WfApiError>;
    return new WfApiError(
      typeof e.status === 'number' ? e.status : 0,
      typeof e.code === 'string' ? e.code : 'unknown',
      typeof e.message === 'string' ? e.message : '',
      e.fields ?? {},
      e.errors ?? [],
      e.details ?? {},
    );
  }
}

/** Pfad aus Teilen; jeder Teil wird kodiert. */
function path(...parts: readonly string[]): string {
  return parts.map((p) => '/' + encodeURIComponent(p)).join('');
}

/** Antworten ohne Fehlerformat der Engine; 419 meldet Laravel bei abgelaufenem CSRF-Token. */
function codeOf(status: number): string {
  return status >= 500 ? 'internal_error' : status === 419 ? 'session_expired' : 'unknown';
}

async function errorOf(response: Response): Promise<WfApiError> {
  let body: Partial<ApiErrorBody> | null = null;
  try {
    body = (await response.json()) as Partial<ApiErrorBody> | null;
  } catch {
    // Kein JSON, z. B. eine Fehlerseite des Webservers.
  }
  const error = body?.error;
  return typeof error?.code === 'string'
    ? new WfApiError(
        response.status,
        error.code,
        error.message,
        error.details?.fields ?? {},
        error.details?.errors ?? [],
        error.details,
      )
    : new WfApiError(response.status, codeOf(response.status));
}

/** Zugang über `fetch`. */
export function fetchApi(
  apiBase: string,
  config: Pick<WfElementsConfig, 'headers' | 'credentials'>,
): WfElementsApi {
  const base = apiBase.trim().replace(/\/+$/, '');

  async function send<T>(
    method: 'GET' | 'POST' | 'PUT' | 'DELETE',
    url: string,
    init: { body?: JsonObject; headers?: Record<string, string>; signal?: AbortSignal } = {},
  ): Promise<T> {
    const hasBody = method === 'POST' || method === 'PUT';
    const own = (await config.headers?.()) ?? {};
    let response: Response;
    try {
      response = await fetch(base + url, {
        method,
        headers: {
          Accept: 'application/json',
          ...(hasBody ? { 'Content-Type': 'application/json' } : {}),
          ...own,
          ...init.headers,
        },
        credentials: config.credentials ?? 'same-origin',
        // Eine Umleitung trüge die Header des Hosts sonst an eine andere Adresse.
        redirect: 'manual',
        ...(hasBody ? { body: JSON.stringify(init.body ?? {}) } : {}),
        ...(init.signal ? { signal: init.signal } : {}),
      });
    } catch (error) {
      throw new WfApiError(0, 'network', error instanceof Error ? error.message : '');
    }
    if (!response.ok) {
      throw await errorOf(response);
    }
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  return {
    currentStep: (id, signal) => send('GET', path('instances', id, 'current-step'), { signal }),
    sendEvent: (id, event, payload, key) =>
      send('POST', path('instances', id, 'events'), {
        body: { event, payload },
        headers: { 'Idempotency-Key': key },
      }),
    back: (id, key) =>
      send('POST', path('instances', id, 'back'), { headers: { 'Idempotency-Key': key } }),
    template: (id, signal) => send('GET', path('templates', id), { signal }),
    approvals: (limit, offset, signal) =>
      send('GET', `/approvals?limit=${limit}&offset=${offset}`, { signal }),
    approval: (id, signal) => send('GET', path('approvals', id), { signal }),
    decide: (id, decision, comment) =>
      send('POST', path('approvals', id, decision), { body: { comment } }),
    definitions: (signal) => send('GET', '/workflows', { signal }),
    versions: (id, signal) => send('GET', path('workflows', id, 'versions'), { signal }),
    definitionVersion: (id, version, signal) =>
      send('GET', path('workflows', id, 'versions', String(version)), { signal }),
    deleteVersion: (id, version) =>
      send('DELETE', path('workflows', id, 'versions', String(version))),
    definition: (id, signal) => send('GET', path('workflows', id), { signal }),
    saveDefinition: (id, request) => send('POST', path('workflows', id), { body: { ...request } }),
    deleteDefinition: (id, revision) =>
      send('DELETE', `${path('workflows', id)}?revision=${encodeURIComponent(revision)}`),
    discardDraft: (id, revision) =>
      send('POST', path('workflows', id, 'discard-draft'), { body: { revision } }),
    validateDefinition: (definition) =>
      send('POST', '/workflows/validate', { body: { definition } }),
    actions: (signal) => send('GET', '/actions', { signal }),
    dataModels: (writable, signal) =>
      send('GET', `/data-models${writable ? '?writable=1' : ''}`, { signal }),
    uploadHandlers: (signal) => send('GET', '/upload-handlers', { signal }),
    apiEndpoints: (signal) => send('GET', '/api-endpoints', { signal }),
    templates: (type, signal) => send('GET', `/templates?type=${type}`, { signal }),
    loadTemplate: (id, signal) => send('GET', path('templates', id), { signal }),
    saveTemplate: (id, template) => send('POST', path('templates', id), { body: { ...template } }),
    deleteTemplate: (id) => send('DELETE', path('templates', id)),
    templateUsage: (id, signal) => send('GET', path('templates', id, 'usage'), { signal }),
    instances: (status, limit, offset, signal) =>
      send(
        'GET',
        `/instances?${status === null ? '' : `status=${status}&`}limit=${limit}&offset=${offset}`,
        { signal },
      ),
    instanceHistory: (id, signal) => send('GET', path('instances', id, 'history'), { signal }),
    cancelInstance: (id) => send('POST', path('instances', id, 'cancel')),
    resumeInstance: (id) => send('POST', path('instances', id, 'resume')),
    roles: (signal) => send('GET', '/roles', { signal }),
    capabilities: (signal) => send('GET', '/capabilities', { signal }),
    publications: (signal) => send('GET', '/publications', { signal }),
    publication: (name, signal) => send('GET', path('publications', name), { signal }),
    createPublication: (body) => send('POST', '/publications', { body: { ...body } }),
    updatePublication: (name, body) =>
      send('PUT', path('publications', name), { body: { ...body } }),
    deletePublication: (name) => send('DELETE', path('publications', name)),
    connections: (signal) => send('GET', '/data-sources/connections', { signal }),
    connection: (id, signal) => send('GET', path('data-sources', 'connections', id), { signal }),
    createConnection: (body) => send('POST', '/data-sources/connections', { body: { ...body } }),
    updateConnection: (id, body) =>
      send('PUT', path('data-sources', 'connections', id), { body: { ...body } }),
    replaceSecret: (id, secret) =>
      send('PUT', path('data-sources', 'connections', id, 'secret'), { body: { secret } }),
    deleteConnection: (id) => send('DELETE', path('data-sources', 'connections', id)),
    testConnection: (id) => send('POST', path('data-sources', 'connections', id, 'test')),
    connectionUsage: (id, signal) =>
      send('GET', path('data-sources', 'connections', id, 'usage'), { signal }),
    endpoints: (signal) => send('GET', '/data-sources/endpoints', { signal }),
    endpoint: (name, signal) => send('GET', path('data-sources', 'endpoints', name), { signal }),
    createEndpoint: (body) => send('POST', '/data-sources/endpoints', { body: { ...body } }),
    updateEndpoint: (name, body) =>
      send('PUT', path('data-sources', 'endpoints', name), { body: { ...body } }),
    deleteEndpoint: (name) => send('DELETE', path('data-sources', 'endpoints', name)),
    restModels: (signal) => send('GET', '/data-sources/models', { signal }),
    restModel: (name, signal) => send('GET', path('data-sources', 'models', name), { signal }),
    createModel: (body) => send('POST', '/data-sources/models', { body: { ...body } }),
    updateModel: (name, body) =>
      send('PUT', path('data-sources', 'models', name), { body: { ...body } }),
    deleteModel: (name) => send('DELETE', path('data-sources', 'models', name)),
    modelUsage: (name, signal) =>
      send('GET', path('data-sources', 'models', name, 'usage'), { signal }),
    sampleModel: (model, id, signal) =>
      send('POST', '/data-sources/models/sample', { body: { model, id }, signal }),
    triggers: (signal) => send('GET', '/data-sources/triggers', { signal }),
    trigger: (id, signal) => send('GET', path('data-sources', 'triggers', id), { signal }),
    createTrigger: (body) => send('POST', '/data-sources/triggers', { body: { ...body } }),
    updateTrigger: (id, body) =>
      send('PUT', path('data-sources', 'triggers', id), { body: { ...body } }),
    deleteTrigger: (id) => send('DELETE', path('data-sources', 'triggers', id)),
    checkTrigger: (id) => send('POST', path('data-sources', 'triggers', id, 'check-now')),
    sourceAudit: (type, id, limit, signal) =>
      send(
        'GET',
        `/data-sources/audit?type=${encodeURIComponent(type)}&id=${encodeURIComponent(id)}&limit=${limit}`,
        { signal },
      ),
  };
}
