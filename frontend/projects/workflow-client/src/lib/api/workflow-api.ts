import { HttpClient, HttpHeaders, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { catchError, Observable, throwError } from 'rxjs';
import { WF_CONFIG } from '../config/config';
import { WfApiError } from './api-error';
import type {
  ActionInfo,
  ApiEndpointInfo,
  Approval,
  ApprovalList,
  AuditEntry,
  Capabilities,
  RoleInfo,
  Connection,
  ConnectionInput,
  ConnectionTest,
  CurrentStep,
  DefinitionSummary,
  DefinitionVersion,
  HistoryEntry,
  Instance,
  InstanceBrief,
  InstanceFilter,
  InstanceList,
  InstanceTasks,
  JsonObject,
  ModelInfo,
  ModelUsage,
  Publication,
  PublicationInput,
  RestEndpoint,
  RestModel,
  SampleResult,
  SaveDefinitionRequest,
  SavedDefinition,
  StartRequest,
  TaskList,
  Template,
  TemplateInput,
  TemplateSummary,
  TemplateType,
  Trigger,
  UploadHandler,
  Usage,
  ValidationResult,
  VersionSummary,
} from './models';

type Method = 'GET' | 'POST' | 'PUT' | 'DELETE';
type Query = Readonly<Record<string, string | number | boolean | undefined>>;

/** Pfad aus Teilen; jeder Teil wird kodiert (IDs dürfen `/` oder Leerzeichen enthalten). */
export function apiPath(...parts: readonly (string | number)[]): string {
  return '/' + parts.map((p) => encodeURIComponent(String(p))).join('/');
}

/**
 * Typisierter Zugang zur Engine-API v3 (docs/openapi.yaml). Fehler kommen als
 * {@link WfApiError}. Der Anmelde-Header geht nur an `apiBaseUrl`.
 */
@Injectable({ providedIn: 'root' })
export class WorkflowApi {
  private readonly http = inject(HttpClient, { optional: true });
  private readonly config = inject(WF_CONFIG, { optional: true });

  /** Vollständige URL zu einem API-Pfad, z. B. für `httpResource`. */
  url(path: string): string {
    return this.requireConfig().apiBaseUrl + path;
  }

  /** Header für Anfragen an die API (Anmeldung). */
  headers(extra: Readonly<Record<string, string>> = {}): HttpHeaders {
    let headers = new HttpHeaders(extra as Record<string, string>);
    const token = this.requireConfig().authToken();
    if (token !== null && token !== '') {
      headers = headers.set('Authorization', `Bearer ${token}`);
    }
    return headers;
  }

  readonly instances = {
    start: (definitionId: string, body: StartRequest = {}): Observable<InstanceBrief> =>
      this.send('POST', apiPath('workflows', definitionId, 'instances'), body),
    list: (filter: InstanceFilter = {}): Observable<InstanceList> =>
      this.send('GET', '/instances', undefined, { ...filter }),
    get: (id: string): Observable<Instance> => this.send('GET', apiPath('instances', id)),
    currentStep: (id: string): Observable<CurrentStep> =>
      this.send('GET', apiPath('instances', id, 'current-step')),
    sendEvent: (
      id: string,
      event: string,
      payload: JsonObject = {},
      idempotencyKey?: string,
    ): Observable<InstanceBrief> =>
      this.send(
        'POST',
        apiPath('instances', id, 'events'),
        { event, payload },
        undefined,
        idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      ),
    /** Die Antwort kann den Eltern-Ablauf nennen: Dort geht es dann weiter. */
    back: (id: string, idempotencyKey?: string): Observable<InstanceBrief> =>
      this.send(
        'POST',
        apiPath('instances', id, 'back'),
        undefined,
        undefined,
        idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {},
      ),
    cancel: (id: string): Observable<InstanceBrief> =>
      this.send('POST', apiPath('instances', id, 'cancel')),
    /** Setzt einen fehlgeschlagenen Durchlauf fort; die gescheiterte Aktion läuft nochmals (Engine ab 4.1). */
    resume: (id: string): Observable<InstanceBrief> =>
      this.send('POST', apiPath('instances', id, 'resume')),
    history: (id: string): Observable<{ instanceId: string; history: HistoryEntry[] }> =>
      this.send('GET', apiPath('instances', id, 'history')),
  };

  /** Freigaben der angemeldeten Person (ADR 18); Rolle und Vier-Augen-Prinzip prüft der Server. */
  readonly approvals = {
    list: (query: { limit?: number; offset?: number } = {}): Observable<ApprovalList> =>
      this.send('GET', '/approvals', undefined, query),
    get: (id: number | string): Observable<Approval> => this.send('GET', apiPath('approvals', id)),
    approve: (id: number | string, comment: string | null = null): Observable<InstanceBrief> =>
      this.send('POST', apiPath('approvals', id, 'approve'), { comment }),
    /** Der Durchlauf endet mit dem Status `rejected`. */
    reject: (id: number | string, comment: string | null = null): Observable<InstanceBrief> =>
      this.send('POST', apiPath('approvals', id, 'reject'), { comment }),
  };

  /** Aufgaben der angemeldeten Person (Engine ab 4.1, ADR 26); die Rolle prüft der Server. */
  readonly tasks = {
    list: (query: { limit?: number; offset?: number } = {}): Observable<TaskList> =>
      this.send('GET', '/tasks', undefined, query),
    ofInstance: (instanceId: string): Observable<InstanceTasks> =>
      this.send('GET', apiPath('instances', instanceId, 'tasks')),
    /** Nach der letzten Aufgabe geht der Durchlauf weiter. */
    complete: (id: number | string, comment: string | null = null): Observable<InstanceBrief> =>
      this.send('POST', apiPath('tasks', id, 'complete'), { comment }),
  };

  readonly definitions = {
    list: (): Observable<{ definitions: DefinitionSummary[] }> => this.send('GET', '/workflows'),
    get: (id: string): Observable<DefinitionVersion> => this.send('GET', apiPath('workflows', id)),
    versions: (id: string): Observable<{ id: string; versions: VersionSummary[] }> =>
      this.send('GET', apiPath('workflows', id, 'versions')),
    version: (id: string, version: number): Observable<DefinitionVersion> =>
      this.send('GET', apiPath('workflows', id, 'versions', version)),
    save: (id: string, body: SaveDefinitionRequest): Observable<SavedDefinition> =>
      this.send('POST', apiPath('workflows', id), body),
    validate: (definition: JsonObject): Observable<ValidationResult> =>
      this.send('POST', '/workflows/validate', { definition }),
    /** Antwortet mit der Version darunter; 409 `stale`, wenn jemand den Stand inzwischen geändert hat. */
    discardDraft: (id: string, revision: string): Observable<DefinitionVersion> =>
      this.send('POST', apiPath('workflows', id, 'discard-draft'), { revision }),
    /**
     * Löscht den Workflow mit allen Versionen; beendete Durchläufe bleiben lesbar. 409 `stale` oder
     * `not_deletable` mit den Gründen in `details`.
     */
    delete: (id: string, revision: string): Observable<void> =>
      this.send('DELETE', apiPath('workflows', id), undefined, { revision }),
    deleteVersion: (id: string, version: number): Observable<void> =>
      this.send('DELETE', apiPath('workflows', id, 'versions', version)),
  };

  readonly catalogs = {
    actions: (): Observable<{ actions: ActionInfo[] }> => this.send('GET', '/actions'),
    dataModels: (writable = false): Observable<{ models: ModelInfo[] }> =>
      this.send('GET', '/data-models', undefined, writable ? { writable: 1 } : {}),
    uploadHandlers: (): Observable<{ handlers: UploadHandler[] }> =>
      this.send('GET', '/upload-handlers'),
    roles: (): Observable<{ roles: RoleInfo[] }> => this.send('GET', '/roles'),
    capabilities: (): Observable<Capabilities> => this.send('GET', '/capabilities'),
    apiEndpoints: (): Observable<{ endpoints: ApiEndpointInfo[] }> =>
      this.send('GET', '/api-endpoints'),
  };

  readonly templates = {
    list: (type?: TemplateType): Observable<{ templates: TemplateSummary[] }> =>
      this.send('GET', '/templates', undefined, { type }),
    get: (id: string): Observable<Template> => this.send('GET', apiPath('templates', id)),
    save: (id: string, body: TemplateInput): Observable<Template> =>
      this.send('POST', apiPath('templates', id), body),
    delete: (id: string): Observable<void> => this.send('DELETE', apiPath('templates', id)),
    usage: (id: string): Observable<{ templateId: string; usage: Usage[] }> =>
      this.send('GET', apiPath('templates', id, 'usage')),
  };

  readonly publications = {
    list: (): Observable<{ publications: Publication[] }> => this.send('GET', '/publications'),
    get: (name: string): Observable<Publication> => this.send('GET', apiPath('publications', name)),
    create: (body: PublicationInput): Observable<Publication> =>
      this.send('POST', '/publications', body),
    update: (name: string, body: PublicationInput): Observable<Publication> =>
      this.send('PUT', apiPath('publications', name), body),
    delete: (name: string): Observable<void> => this.send('DELETE', apiPath('publications', name)),
  };

  readonly dataSources = {
    connections: (): Observable<{ connections: Connection[] }> =>
      this.send('GET', '/data-sources/connections'),
    connection: (id: string): Observable<Connection> =>
      this.send('GET', apiPath('data-sources', 'connections', id)),
    createConnection: (body: ConnectionInput & { id: string }): Observable<Connection> =>
      this.send('POST', '/data-sources/connections', body),
    updateConnection: (id: string, body: ConnectionInput): Observable<Connection> =>
      this.send('PUT', apiPath('data-sources', 'connections', id), body),
    replaceSecret: (id: string, secret: string): Observable<Connection> =>
      this.send('PUT', apiPath('data-sources', 'connections', id, 'secret'), { secret }),
    deleteConnection: (id: string): Observable<void> =>
      this.send('DELETE', apiPath('data-sources', 'connections', id)),
    testConnection: (id: string): Observable<ConnectionTest> =>
      this.send('POST', apiPath('data-sources', 'connections', id, 'test')),
    connectionUsage: (
      id: string,
    ): Observable<{ id: string; models: string[]; endpoints?: string[] }> =>
      this.send('GET', apiPath('data-sources', 'connections', id, 'usage')),
    endpoints: (): Observable<{ endpoints: RestEndpoint[] }> =>
      this.send('GET', '/data-sources/endpoints'),
    endpoint: (name: string): Observable<RestEndpoint> =>
      this.send('GET', apiPath('data-sources', 'endpoints', name)),
    createEndpoint: (body: RestEndpoint): Observable<RestEndpoint> =>
      this.send('POST', '/data-sources/endpoints', body),
    updateEndpoint: (name: string, body: RestEndpoint): Observable<RestEndpoint> =>
      this.send('PUT', apiPath('data-sources', 'endpoints', name), body),
    deleteEndpoint: (name: string): Observable<void> =>
      this.send('DELETE', apiPath('data-sources', 'endpoints', name)),
    models: (): Observable<{ models: RestModel[] }> => this.send('GET', '/data-sources/models'),
    model: (name: string): Observable<RestModel> =>
      this.send('GET', apiPath('data-sources', 'models', name)),
    createModel: (body: RestModel): Observable<RestModel> =>
      this.send('POST', '/data-sources/models', body),
    updateModel: (name: string, body: RestModel): Observable<RestModel> =>
      this.send('PUT', apiPath('data-sources', 'models', name), body),
    deleteModel: (name: string): Observable<void> =>
      this.send('DELETE', apiPath('data-sources', 'models', name)),
    modelUsage: (name: string): Observable<ModelUsage> =>
      this.send('GET', apiPath('data-sources', 'models', name, 'usage')),
    sample: (model: RestModel, id: string): Observable<SampleResult> =>
      this.send('POST', '/data-sources/models/sample', { model, id }),
    triggers: (): Observable<{ triggers: Trigger[] }> => this.send('GET', '/data-sources/triggers'),
    trigger: (id: string): Observable<Trigger> =>
      this.send('GET', apiPath('data-sources', 'triggers', id)),
    createTrigger: (body: Trigger): Observable<Trigger> =>
      this.send('POST', '/data-sources/triggers', body),
    updateTrigger: (id: string, body: Omit<Trigger, 'id'>): Observable<Trigger> =>
      this.send('PUT', apiPath('data-sources', 'triggers', id), body),
    deleteTrigger: (id: string): Observable<void> =>
      this.send('DELETE', apiPath('data-sources', 'triggers', id)),
    checkTrigger: (id: string): Observable<{ id: string; matches: number }> =>
      this.send('POST', apiPath('data-sources', 'triggers', id, 'check-now')),
    audit: (
      query: { type?: string; id?: string; limit?: number } = {},
    ): Observable<{ entries: AuditEntry[] }> =>
      this.send('GET', '/data-sources/audit', undefined, query),
  };

  private send<T>(
    method: Method,
    path: string,
    body?: unknown,
    query: Query = {},
    headers: Readonly<Record<string, string>> = {},
  ): Observable<T> {
    const http = this.http;
    if (http === null) {
      throw new Error(
        'wrkflw: HttpClient fehlt. Bitte provideHttpClient() in der Host-App angeben.',
      );
    }
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') {
        params = params.set(key, String(value));
      }
    }
    return http
      .request<T>(method, this.url(path), {
        body: method === 'GET' || method === 'DELETE' ? undefined : (body ?? {}),
        headers: this.headers(headers),
        params,
      })
      .pipe(catchError((error: unknown) => throwError(() => WfApiError.from(error))));
  }

  private requireConfig(): NonNullable<typeof this.config> {
    if (this.config === null) {
      throw new Error(
        'wrkflw: Konfiguration fehlt. Bitte provideWorkflowAdmin({ apiBaseUrl }) angeben.',
      );
    }
    return this.config;
  }
}
