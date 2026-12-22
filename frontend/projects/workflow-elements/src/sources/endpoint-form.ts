import { html, nothing, type TemplateResult } from 'lit';
import type { RestEndpoint } from '../../../workflow-client/src/lib/api/models';
import {
  BODY_METHODS,
  ENDPOINT_METHODS,
  type EndpointDraft,
  endpointDraft,
  type FormErrors,
  toRestEndpoint,
  validateEndpoint,
} from '../../../workflow-client/src/lib/data-sources/data-source-forms';
import type { WfDataSourcesApi } from '../api';
import { SourceForm, type SourceHost } from './source-form';

/** Meldungen zu einer Zeile der Antwortfelder: `responseFields.2.path`. */
const ROW = /^responseFields\.(\d+)\.(name|path)$/;

/**
 * Ein Endpunkt (ADR 14): ein Aufruf einer Verbindung mit Methode, Pfad, JSON Schema des Payloads und den
 * Feldern der Antwort, die der Schritt «API-Aufruf» übernimmt.
 */
export class EndpointForm extends SourceForm<EndpointDraft, RestEndpoint> {
  readonly area = 'endpoints';
  protected readonly auditType = 'endpoint';
  protected readonly idField = 'name';

  constructor(host: SourceHost, endpoint: RestEndpoint | null) {
    super(host, endpointDraft(endpoint), endpoint?.name ?? null);
  }

  title(): string {
    const { t } = this.host;
    return this.id === null
      ? t('sources.endpoint.newTitle')
      : t('sources.endpoint.label', { id: this.id });
  }

  protected draftOf(saved: RestEndpoint): EndpointDraft {
    return endpointDraft(saved);
  }

  protected validate(d: EndpointDraft): FormErrors {
    return Object.fromEntries(
      Object.entries(validateEndpoint(d)).map(([field, key]) => [
        /^responseFields\.\d+$/.test(field)
          ? `${field}.${key === 'sources.model.path' ? 'path' : 'name'}`
          : field,
        key,
      ]),
    );
  }

  protected send(api: WfDataSourcesApi, d: EndpointDraft): Promise<RestEndpoint> {
    const body = toRestEndpoint(d);
    return this.id === null ? api.createEndpoint(body) : api.updateEndpoint(this.id, body);
  }

  remove(api: WfDataSourcesApi, id: string): Promise<unknown> {
    return api.deleteEndpoint(id);
  }

  /** Die Engine nennt das Feld beim Namen: `responseFields.kundeId`. */
  protected override fieldOf(field: string): string {
    const name = /^responseFields\.(.+)$/.exec(field)?.[1];
    const row = this.draft.responseFields.findIndex((f) => f.name.trim() === name);
    return name !== undefined && row >= 0 ? `responseFields.${row}.name` : field;
  }

  protected shows(field: string): boolean {
    return (
      ['name', 'label', 'connection', 'method', 'path', 'responseFields'].includes(field) ||
      (field === 'requestSchema' && BODY_METHODS.includes(this.draft.method)) ||
      Number(ROW.exec(field)?.[1]) < this.draft.responseFields.length
    );
  }

  #setRows(responseFields: EndpointDraft['responseFields']): void {
    if (responseFields.length !== this.draft.responseFields.length) {
      // Die Meldungen stünden sonst bei der falschen Zeile.
      this.errors = Object.fromEntries(Object.entries(this.errors).filter(([f]) => !ROW.test(f)));
    }
    this.patch({ responseFields });
  }

  protected renderFields(): TemplateResult {
    const { t, fields: f, lists } = this.host;
    const { draft, errors } = this;
    const params = [...draft.path.matchAll(/\{([A-Za-z_]\w*)\}/g)].map((m) => m[1]);
    return html`<div class="columns">
        ${f.text({
          id: 'endpoint-name',
          label: t('sources.name'),
          hint: t('sources.id.fixed'),
          error: errors['name'],
          value: draft.name,
          mono: true,
          readOnly: this.id !== null || this.saving,
          set: (name) => this.patch({ name }),
        })}
        ${f.text({
          id: 'endpoint-label',
          label: t('sources.endpoint.title'),
          error: errors['label'],
          value: draft.label,
          set: (label) => this.patch({ label }),
        })}
        ${f.select({
          id: 'endpoint-connection',
          label: t('sources.model.connectionLabel'),
          error: errors['connection'],
          value: draft.connection,
          none: t('sources.model.connectionChoose'),
          options: (lists.connections ?? []).map((c) => ({
            value: c.id,
            label: `${c.name} (${c.id})`,
          })),
          set: (connection) => this.patch({ connection }),
        })}
        ${f.select({
          id: 'endpoint-method',
          label: t('sources.endpoint.method'),
          error: errors['method'],
          value: draft.method,
          options: ENDPOINT_METHODS.map((m) => ({ value: m, label: m })),
          set: (method) => this.patch({ method }),
        })}
        ${f.text({
          id: 'endpoint-path',
          label: t('sources.endpoint.path'),
          hint:
            params.length > 0
              ? t('sources.endpoint.pathParams', { params: params.join(', ') })
              : t('sources.endpoint.path.hint'),
          error: errors['path'],
          value: draft.path,
          mono: true,
          wide: true,
          placeholder: '/kunden/{kundeId}/kontakte',
          set: (path) => this.patch({ path }),
        })}
        ${
          BODY_METHODS.includes(draft.method)
            ? f.area({
                id: 'endpoint-schema',
                label: t('sources.endpoint.schema'),
                hint: t('sources.endpoint.schema.hint'),
                error: errors['requestSchema'],
                value: draft.schema,
                mono: true,
                rows: 14,
                wide: true,
                set: (schema) => this.patch({ schema }),
              })
            : f.hint(t('sources.endpoint.noBody'))
        }
      </div>
      ${this.#renderResponse()}`;
  }

  #renderResponse(): TemplateResult {
    const { t, fields: f } = this.host;
    const rows = this.draft.responseFields;
    const error = this.errors['responseFields'];
    const set = (i: number, change: Partial<(typeof rows)[number]>): void =>
      this.#setRows(rows.map((r, n) => (n === i ? { ...r, ...change } : r)));
    return html`<fieldset part="group" data-response>
      <legend part="field-label" class="field-label">${t('sources.endpoint.response')}</legend>
      ${rows.map(
        (row, i) =>
          html`<div class="row" part="row" data-row=${i}>
            ${f.text({
              id: `response-${i}-name`,
              label: t('sources.name'),
              error: this.errors[`responseFields.${i}.name`],
              value: row.name,
              mono: true,
              set: (name) => set(i, { name }),
            })}
            ${f.text({
              id: `response-${i}-path`,
              label: t('sources.model.fieldPath'),
              error: this.errors[`responseFields.${i}.path`],
              value: row.path,
              mono: true,
              placeholder: 'data.id',
              set: (path) => set(i, { path }),
            })}
            ${f.remove(
              t('sources.endpoint.responseRemove', { name: row.name || String(i + 1) }),
              () => this.#setRows(rows.filter((_, n) => n !== i)),
              'response-add',
            )}
          </div>`,
      )}
      ${error ? html`<p class="error" part="error">${error}</p>` : nothing}
      ${f.add(
        'response-add',
        t('sources.endpoint.responseAdd'),
        () => this.#setRows([...rows, { name: '', path: '' }]),
        `response-${rows.length}-name`,
      )}
      <p class="hint" part="hint">${t('sources.endpoint.response.hint')}</p>
    </fieldset>`;
  }
}
