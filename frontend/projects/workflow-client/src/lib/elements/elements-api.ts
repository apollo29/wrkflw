import { inject } from '@angular/core';
import type {
  WfDataSourcesApi,
  WfInstancesApi,
  WfPublicationsApi,
} from '@apollo29/workflow-elements/admin';
import type { WfEditorApi } from '@apollo29/workflow-elements/editor';
import type {
  WfApprovalApi,
  WfElementsConfig,
  WfOverviewApi,
  WfRunnerApi,
  WfTemplatesApi,
} from '@apollo29/workflow-elements';
import type { Observable } from 'rxjs';
import { WfApiError } from '../api/api-error';
import { WorkflowApi } from '../api/workflow-api';
import { WF_CONFIG } from '../config/config';
import { WF_MESSAGES } from '../i18n/i18n';

/** Fehler, wie ihn die Elemente lesen: `code`, `fields` und `errors` liegen direkt daran. */
function elementError(error: unknown): Error {
  const e = WfApiError.from(error);
  return Object.assign(new Error(e.message), {
    status: e.status,
    code: e.code,
    fields: e.fieldErrors(),
    errors: e.validationErrors(),
    details: e.details,
  });
}

/** Als Promise; ein Abbruch durch das Element beendet auch die Anfrage. */
function request<T>(run: () => Observable<T>, signal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const fail = (error: unknown): void => reject(elementError(error));
    if (signal?.aborted) {
      fail(signal.reason);
      return;
    }
    try {
      const subscription = run().subscribe({
        next: resolve,
        error: fail,
        // Ein Interceptor darf eine Anfrage ohne Antwort beenden (`EMPTY`); nach `next` wirkungslos.
        complete: () => fail(new Error('Keine Antwort')),
      });
      signal?.addEventListener(
        'abort',
        () => {
          subscription.unsubscribe();
          fail(signal.reason);
        },
        { once: true },
      );
    } catch (error) {
      fail(error); // Einrichtung unvollständig (HttpClient, provideWorkflowAdmin).
    }
  });
}

/**
 * Einstellungen der Web Components aus denen von `provideWorkflowAdmin()` (ADR 19). Anfragen
 * gehen über {@link WorkflowApi}, damit Anmeldung und Interceptors der Host-App gelten. Aufruf in
 * einem Feld der Komponente: So gelten auch Provider einer Route oder Komponente.
 */
export function elementsConfig(): WfElementsConfig {
  const api = inject(WorkflowApi);
  const { uploadFile, uploadImage, fileUrl, fileOrigins, hideDelete, draftsOnly, editorReadOnly } =
    inject(WF_CONFIG, { optional: true }) ?? {};
  const access: WfRunnerApi &
    WfApprovalApi &
    WfOverviewApi &
    WfTemplatesApi &
    WfEditorApi &
    WfInstancesApi &
    WfPublicationsApi &
    WfDataSourcesApi = {
    currentStep: (id, signal) => request(() => api.instances.currentStep(id), signal),
    sendEvent: (id, event, payload, key) =>
      request(() => api.instances.sendEvent(id, event, payload, key)),
    back: (id, key) => request(() => api.instances.back(id, key)),
    template: (id, signal) => request(() => api.templates.get(id), signal),
    approvals: (limit, offset, signal) =>
      request(() => api.approvals.list({ limit, offset }), signal),
    approval: (id, signal) => request(() => api.approvals.get(id), signal),
    decide: (id, decision, comment) => request(() => api.approvals[decision](id, comment)),
    definitions: (signal) => request(() => api.definitions.list(), signal),
    versions: (id, signal) => request(() => api.definitions.versions(id), signal),
    definitionVersion: (id, version, signal) =>
      request(() => api.definitions.version(id, version), signal),
    deleteVersion: (id, version) => request(() => api.definitions.deleteVersion(id, version)),
    templates: (type, signal) => request(() => api.templates.list(type), signal),
    loadTemplate: (id, signal) => request(() => api.templates.get(id), signal),
    saveTemplate: (id, template) => request(() => api.templates.save(id, template)),
    deleteTemplate: (id) => request(() => api.templates.delete(id)),
    templateUsage: (id, signal) => request(() => api.templates.usage(id), signal),
    definition: (id, signal) => request(() => api.definitions.get(id), signal),
    saveDefinition: (id, body) => request(() => api.definitions.save(id, body)),
    deleteDefinition: (id, revision) => request(() => api.definitions.delete(id, revision)),
    discardDraft: (id, revision) => request(() => api.definitions.discardDraft(id, revision)),
    validateDefinition: (definition) => request(() => api.definitions.validate(definition)),
    actions: (signal) => request(() => api.catalogs.actions(), signal),
    dataModels: (writable, signal) => request(() => api.catalogs.dataModels(writable), signal),
    uploadHandlers: (signal) => request(() => api.catalogs.uploadHandlers(), signal),
    apiEndpoints: (signal) => request(() => api.catalogs.apiEndpoints(), signal),
    instances: (status, limit, offset, signal) =>
      request(
        () => api.instances.list({ ...(status === null ? {} : { status }), limit, offset }),
        signal,
      ),
    instanceHistory: (id, signal) => request(() => api.instances.history(id), signal),
    cancelInstance: (id) => request(() => api.instances.cancel(id)),
    resumeInstance: (id) => request(() => api.instances.resume(id)),
    roles: (signal) => request(() => api.catalogs.roles(), signal),
    capabilities: (signal) => request(() => api.catalogs.capabilities(), signal),
    publications: (signal) => request(() => api.publications.list(), signal),
    publication: (name, signal) => request(() => api.publications.get(name), signal),
    createPublication: (body) => request(() => api.publications.create(body)),
    updatePublication: (name, body) => request(() => api.publications.update(name, body)),
    deletePublication: (name) => request(() => api.publications.delete(name)),
    connections: (signal) => request(() => api.dataSources.connections(), signal),
    connection: (id, signal) => request(() => api.dataSources.connection(id), signal),
    createConnection: (body) => request(() => api.dataSources.createConnection(body)),
    updateConnection: (id, body) => request(() => api.dataSources.updateConnection(id, body)),
    replaceSecret: (id, secret) => request(() => api.dataSources.replaceSecret(id, secret)),
    deleteConnection: (id) => request(() => api.dataSources.deleteConnection(id)),
    testConnection: (id) => request(() => api.dataSources.testConnection(id)),
    connectionUsage: (id, signal) => request(() => api.dataSources.connectionUsage(id), signal),
    endpoints: (signal) => request(() => api.dataSources.endpoints(), signal),
    endpoint: (name, signal) => request(() => api.dataSources.endpoint(name), signal),
    createEndpoint: (body) => request(() => api.dataSources.createEndpoint(body)),
    updateEndpoint: (name, body) => request(() => api.dataSources.updateEndpoint(name, body)),
    deleteEndpoint: (name) => request(() => api.dataSources.deleteEndpoint(name)),
    restModels: (signal) => request(() => api.dataSources.models(), signal),
    restModel: (name, signal) => request(() => api.dataSources.model(name), signal),
    createModel: (body) => request(() => api.dataSources.createModel(body)),
    updateModel: (name, body) => request(() => api.dataSources.updateModel(name, body)),
    deleteModel: (name) => request(() => api.dataSources.deleteModel(name)),
    modelUsage: (name, signal) => request(() => api.dataSources.modelUsage(name), signal),
    sampleModel: (model, id, signal) => request(() => api.dataSources.sample(model, id), signal),
    triggers: (signal) => request(() => api.dataSources.triggers(), signal),
    trigger: (id, signal) => request(() => api.dataSources.trigger(id), signal),
    createTrigger: (body) => request(() => api.dataSources.createTrigger(body)),
    updateTrigger: (id, body) => request(() => api.dataSources.updateTrigger(id, body)),
    deleteTrigger: (id) => request(() => api.dataSources.deleteTrigger(id)),
    checkTrigger: (id) => request(() => api.dataSources.checkTrigger(id)),
    sourceAudit: (type, id, limit, signal) =>
      request(() => api.dataSources.audit({ type, id, limit }), signal),
  };
  return {
    api: access,
    messages: inject(WF_MESSAGES),
    locale: 'de-CH', // Wie `format.ts` auf den übrigen Seiten.
    ...(uploadFile ? { uploadFile } : {}),
    ...(uploadImage ? { uploadImage } : {}),
    ...(fileUrl ? { fileUrl } : {}),
    ...(fileOrigins ? { fileOrigins } : {}),
    ...(hideDelete ? { hideDelete } : {}),
    ...(draftsOnly ? { draftsOnly } : {}),
    ...(editorReadOnly ? { editorReadOnly } : {}),
  };
}
