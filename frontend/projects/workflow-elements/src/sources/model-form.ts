import { html, nothing, type TemplateResult } from 'lit';
import type { ModelUsage, RestModel } from '../../../workflow-client/src/lib/api/models';
import {
  canWrite,
  FIELD_TYPES,
  type FieldDraft,
  fieldFromSample,
  type FormErrors,
  type ModelDraft,
  modelDraft,
  OPERATION_KINDS,
  OPERATION_METHODS,
  type OperationKind,
  type SampleNode,
  sampleNodes,
  toRestModel,
  validateModel,
} from '../../../workflow-client/src/lib/data-sources/data-source-forms';
import type { WfDataSourcesApi } from '../api';
import type { Html } from '../form/fields';
import { SourceForm, type SourceHost, type UsageGroup } from './source-form';

interface Sample {
  readonly status: number;
  readonly ms: number;
  readonly nodes: readonly SampleNode[];
  readonly paths: readonly { readonly path: string; readonly type: string }[];
}

/** Meldungen zu einem Feld: `fields.2.path`. */
const ROW = /^fields\.(\d+)\.(name|path)$/;

/** Ein neues Modell beginnt mit dem ID-Feld. */
function newModel(): ModelDraft {
  const draft = modelDraft(null);
  draft.fields.push({ name: 'id', label: 'ID', type: 'text', path: 'id', writable: false });
  return draft;
}

/**
 * Ein Datenmodell über eine Verbindung: Vorgänge, Teilmenge und Felder. «Beispiel abrufen» zeigt fremde
 * Daten als Text; gemerkt werden sie nur hier, bis ein anderer Eintrag aufgeht oder das Element die
 * Seite verlässt.
 */
export class ModelForm extends SourceForm<ModelDraft, RestModel> {
  readonly area = 'models';
  protected readonly auditType = 'model';
  protected readonly idField = 'name';

  /** Verwendete Felder mit Ort: «antrag-pruefung v3 · daten_laden». */
  #used: ReadonlyMap<string, string> = new Map();
  #idIndex = -1;
  #sampleId = '';
  #sample: Sample | null = null;
  #sampling: AbortController | null = null;

  constructor(host: SourceHost, model: RestModel | null) {
    super(host, model === null ? newModel() : modelDraft(model), model?.name ?? null);
    this.#idIndex = this.draft.fields.findIndex((f) => f.name === this.draft.idField);
  }

  title(): string {
    const { t } = this.host;
    return this.id === null
      ? t('sources.model.newTitle')
      : t('sources.model.label', { id: this.id });
  }

  protected draftOf(saved: RestModel): ModelDraft {
    return modelDraft(saved);
  }

  protected validate(d: ModelDraft): FormErrors {
    return Object.fromEntries(
      Object.entries(validateModel(d)).map(([field, key]) => [
        /^fields\.\d+$/.test(field)
          ? `${field}.${key === 'sources.model.path' ? 'path' : 'name'}`
          : field,
        key,
      ]),
    );
  }

  protected send(api: WfDataSourcesApi, d: ModelDraft): Promise<RestModel> {
    const body = toRestModel(d);
    return this.id === null ? api.createModel(body) : api.updateModel(this.id, body);
  }

  remove(api: WfDataSourcesApi, id: string): Promise<unknown> {
    return api.deleteModel(id);
  }

  override close(): void {
    super.close();
    this.#sampling?.abort();
    this.#sampling = null;
    this.#sample = null;
    this.#sampleId = '';
  }

  /** Die Engine nennt das Feld beim Namen: `fields.status`. */
  protected override fieldOf(field: string): string {
    const name = /^fields\.(.+)$/.exec(field)?.[1];
    if (name === undefined) {
      return field;
    }
    const row = this.draft.fields.findIndex((f) => f.name.trim() === name);
    return row >= 0 ? `fields.${row}.name` : 'fields';
  }

  protected shows(field: string): boolean {
    return (
      ['name', 'label', 'connection', 'listPath', 'fields', 'idField'].includes(field) ||
      OPERATION_KINDS.some((kind) => field === `operations.${kind}`) ||
      Number(ROW.exec(field)?.[1]) < this.draft.fields.length
    );
  }

  // ------------------------------------------------------------ Verwendung

  protected override async loadUsage(
    api: WfDataSourcesApi,
    id: string,
    signal: AbortSignal,
  ): Promise<readonly UsageGroup[]> {
    const usage = await api.modelUsage(id, signal);
    const { t } = this.host;
    if (!signal.aborted) {
      this.#used = usedFields(usage);
    }
    const places = usage.definitions.map((u) => ({
      ...u,
      place: `${u.definitionId} v${u.version}`,
    }));
    return [
      {
        label: t('sources.model.usage', {
          n: new Set(places.map((u) => `${u.place}|${u.step}`)).size,
        }),
        area: 'workflows',
        ids: listed(places.map((u) => [u.place, u.step])),
      },
      { label: t('sources.model.usageTriggers'), area: 'triggers', ids: usage.triggers },
    ];
  }

  protected override get unused(): string {
    return this.host.t('sources.model.usage.none');
  }

  /**
   * Zeile des ID-Felds. Der Name allein genügt nicht: Wer in ein anderes Feld «id2» tippt, schreibt
   * zwischendurch «id».
   */
  get #idRow(): number {
    const { fields, idField } = this.draft;
    if (fields[this.#idIndex]?.name !== idField) {
      this.#idIndex = fields.findIndex((f) => f.name === idField);
    }
    return this.#idIndex;
  }

  #lockReason(f: FieldDraft, i: number): string | null {
    const { t } = this.host;
    if (this.id !== null && i === this.#idRow) {
      return t('sources.model.idFieldLocked');
    }
    const where = this.#used.get(f.name);
    return where === undefined ? null : t('sources.model.fieldUsed', { where });
  }

  // ------------------------------------------------------------ Felder

  #setRows(fields: FieldDraft[], change: Partial<ModelDraft> = {}): void {
    if (fields.length !== this.draft.fields.length) {
      // Die Meldungen stünden sonst bei der falschen Zeile.
      this.errors = Object.fromEntries(Object.entries(this.errors).filter(([f]) => !ROW.test(f)));
    }
    this.patch({ ...change, fields });
  }

  #setField(i: number, change: Partial<FieldDraft>): void {
    const before = this.draft.fields[i]!;
    const { name } = change;
    // Der Pfad folgt dem Namen, solange er nicht eigens gesetzt ist.
    const follows = name !== undefined && (before.path === '' || before.path === before.name);
    const field = { ...before, ...change, ...(follows ? { path: name } : {}) };
    this.#setRows(
      this.draft.fields.map((f, n) => (n === i ? field : f)),
      name !== undefined && i === this.#idRow ? { idField: name } : {},
    );
  }

  // ------------------------------------------------------------ Beispiel

  /** «Beispiel abrufen» mit der noch ungespeicherten Beschreibung (F-139). */
  async #fetchSample(): Promise<void> {
    const { api } = this.host;
    const id = this.#sampleId.trim();
    if (api === null || id === '' || this.draft.connection === '' || this.#sampling !== null) {
      return;
    }
    const run = (this.#sampling = new AbortController());
    this.host.notify(this, null);
    const start = performance.now();
    try {
      const { status, tree, paths } = await api.sampleModel(
        toRestModel(this.draft),
        id,
        run.signal,
      );
      if (!run.signal.aborted) {
        const ms = Math.round(performance.now() - start);
        this.#sample = { status, ms, nodes: sampleNodes(tree), paths };
      }
    } catch (error) {
      if (!run.signal.aborted) {
        this.#sample = null;
        this.fail(error);
      }
    } finally {
      if (this.#sampling === run) {
        this.#sampling = null;
      }
      this.host.update();
    }
  }

  #taken(path: string): boolean {
    return this.draft.fields.some((f) => (f.path || f.name) === path);
  }

  #take({ path }: SampleNode): void {
    const info = this.#sample?.paths.find((p) => p.path === path) ?? { path, type: 'text' };
    const { fields } = this.draft;
    this.#setRows([
      ...fields,
      fieldFromSample(
        info,
        fields.map((f) => f.name),
      ),
    ]);
  }

  // ------------------------------------------------------------ Anzeige

  protected renderFields(): TemplateResult {
    const { t, fields: f, lists } = this.host;
    const { draft, errors } = this;
    return html`<div class="columns">
        ${f.text({
          id: 'model-name',
          label: t('sources.name'),
          hint: t('sources.id.fixed'),
          error: errors['name'],
          value: draft.name,
          mono: true,
          readOnly: this.id !== null || this.saving,
          set: (name) => this.patch({ name }),
        })}
        ${f.text({
          id: 'model-label',
          label: t('sources.model.title'),
          error: errors['label'],
          value: draft.label,
          set: (label) => this.patch({ label }),
        })}
        ${f.select({
          id: 'model-connection',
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
      </div>
      ${this.#renderOperations()}
      ${f.text({
        id: 'model-list',
        label: t('sources.model.listPath'),
        hint: t('sources.model.listPath.hint'),
        error: errors['listPath'],
        value: draft.listPath,
        mono: true,
        set: (listPath) => this.patch({ listPath }),
      })}
      ${this.#renderSubset()} ${this.#renderSample()} ${this.#renderRows()}`;
  }

  #renderOperations(): TemplateResult {
    const { t, fields: f } = this.host;
    const set = (kind: OperationKind, change: Partial<{ method: string; path: string }>): void => {
      const { operations } = this.draft;
      this.patch({ operations: { ...operations, [kind]: { ...operations[kind], ...change } } });
    };
    return html`<fieldset part="group">
      <legend part="field-label" class="field-label">${t('sources.model.operations')}</legend>
      ${OPERATION_KINDS.map((kind) => {
        const op = t(`sources.model.op.${kind}`);
        const { method, path } = this.draft.operations[kind];
        return html`<div class="columns" part="row" data-op=${kind}>
          ${f.select({
            id: `op-${kind}-method`,
            label: t('sources.model.opMethod', { op }),
            value: method,
            options: OPERATION_METHODS[kind].map((m) => ({ value: m, label: m })),
            set: (value) => set(kind, { method: value }),
          })}
          ${f.text({
            id: `op-${kind}-path`,
            label: t('sources.model.opPath', { op }),
            error: this.errors[`operations.${kind}`],
            value: path,
            mono: true,
            placeholder: t('sources.model.opEmpty'),
            set: (value) => set(kind, { path: value }),
          })}
        </div>`;
      })}
      <p class="hint" part="hint">${t('sources.model.opHint')}</p>
    </fieldset>`;
  }

  #renderSubset(): TemplateResult {
    const { t, fields: f } = this.host;
    const rows = this.draft.subset;
    const set = (i: number, change: Partial<(typeof rows)[number]>): void =>
      this.patch({ subset: rows.map((r, n) => (n === i ? { ...r, ...change } : r)) });
    return html`<fieldset part="group" data-subset>
      <legend part="field-label" class="field-label">${t('sources.model.subset')}</legend>
      ${rows.map(
        (row, i) =>
          html`<div class="row" part="row">
            ${f.text({
              id: `subset-${i}-key`,
              label: t('sources.model.subsetKey'),
              value: row.key,
              mono: true,
              set: (key) => set(i, { key }),
            })}
            ${f.text({
              id: `subset-${i}-value`,
              label: t('sources.model.subsetValue'),
              value: row.value,
              mono: true,
              set: (value) => set(i, { value }),
            })}
            ${f.remove(
              t('sources.model.subsetRemove', { name: row.key || String(i + 1) }),
              () => this.patch({ subset: rows.filter((_, n) => n !== i) }),
              'subset-add',
            )}
          </div>`,
      )}
      ${f.add(
        'subset-add',
        t('sources.model.subsetAdd'),
        () => this.patch({ subset: [...rows, { key: '', value: '' }] }),
        `subset-${rows.length}-key`,
      )}
      <p class="hint" part="hint">${t('sources.model.subset.hint')}</p>
    </fieldset>`;
  }

  #renderSample(): TemplateResult {
    const { t, fields: f } = this.host;
    const sample = this.#sample;
    const ready = this.#sampleId.trim() !== '' && this.draft.connection !== '';
    return html`<fieldset part="group" data-sample>
      <legend part="field-label" class="field-label">${t('sources.model.sample')}</legend>
      <div
        @keydown=${(e: KeyboardEvent) => {
          // Die Eingabetaste gälte sonst dem ganzen Formular.
          if (e.key === 'Enter' && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            void this.#fetchSample();
          }
        }}
      >
        ${f.text({
          id: 'sample-id',
          label: t('sources.model.sampleId'),
          hint: t('sources.model.sample.hint'),
          value: this.#sampleId,
          mono: true,
          set: (id) => {
            this.#sampleId = id;
            this.host.update();
          },
        })}
      </div>
      <div class="inline">
        <button
          type="button"
          part="button"
          data-sample-fetch
          ?disabled=${!ready}
          aria-disabled=${this.#sampling === null ? nothing : 'true'}
          @click=${() => void this.#fetchSample()}
        >
          ${t('sources.model.sample')}
        </button>
        <span role="status"
          >${
            sample === null
              ? nothing
              : html`<span
                  class="pill"
                  part="pill"
                  data-sample-result
                  data-state=${sample.status < 400 ? 'ok' : 'error'}
                  >${t('sources.model.sampleResult', { status: sample.status, ms: sample.ms })}</span
                >`
          }</span
        >
      </div>
      ${
        sample === null || sample.nodes.length === 0
          ? nothing
          : html`<ul class="tree" part="list" data-tree>
              ${sample.nodes.map(
                (node) =>
                  html`<li part="item" data-depth=${node.depth}>${this.#renderNode(node)}</li>`,
              )}
            </ul>`
      }
    </fieldset>`;
  }

  #renderNode(node: SampleNode): Html {
    const { t } = this.host;
    if (node.kind !== 'leaf') {
      return html`<span class="mono" part="text">${node.key}</span> ${
          node.kind === 'list'
            ? html`<span class="hint" part="hint"
                >${t('sources.model.sampleList', { n: node.value ?? 0 })}</span
              >`
            : nothing
        }`;
    }
    const taken = this.#taken(node.path);
    return html`<button
        type="button"
        class="mono"
        part="button"
        data-path=${node.path}
        ?data-locked=${taken}
        aria-disabled=${taken ? 'true' : nothing}
        @click=${() => {
          if (!taken) {
            this.#take(node);
          }
        }}
      >
        ${node.key}: ${node.value}
      </button>
      <span class="hint" part="hint"
        >${t(taken ? 'sources.model.sampleTaken' : 'sources.model.sampleTake')}</span
      >`;
  }

  #renderRows(): TemplateResult {
    const { t, fields: f } = this.host;
    const rows = this.draft.fields;
    const writable = canWrite(this.draft);
    const error = this.errors['fields'] ?? this.errors['idField'];
    return html`<fieldset part="group" data-fields>
      <legend part="field-label" class="field-label">${t('sources.model.fields')}</legend>
      ${rows.map((row, i) => {
        const locked = this.#lockReason(row, i);
        const name = row.name || String(i + 1);
        return html`<div
          class="row fields"
          part="row"
          role="group"
          aria-label=${name}
          data-field=${row.name}
        >
          ${f.text({
            id: `field-${i}-name`,
            label: t('sources.name'),
            error: this.errors[`fields.${i}.name`],
            value: row.name,
            mono: true,
            set: (value) => this.#setField(i, { name: value }),
          })}
          ${f.text({
            id: `field-${i}-label`,
            label: t('sources.model.fieldLabel'),
            value: row.label,
            set: (label) => this.#setField(i, { label }),
          })}
          ${f.select({
            id: `field-${i}-type`,
            label: t('sources.model.fieldType'),
            value: row.type,
            options: FIELD_TYPES.map((type) => ({ value: type, label: t(`sources.type.${type}`) })),
            set: (type) => this.#setField(i, { type: type as FieldDraft['type'] }),
          })}
          ${f.text({
            id: `field-${i}-path`,
            label: t('sources.model.fieldPath'),
            error: this.errors[`fields.${i}.path`],
            value: row.path,
            mono: true,
            set: (path) => this.#setField(i, { path }),
          })}
          ${f.remove(
            t(locked === null ? 'sources.removeItem' : 'sources.removeLocked', { name }),
            () => this.#setRows(rows.filter((_, n) => n !== i)),
            'field-add',
            locked,
          )}
          <div class="full inline">
            ${f.check({
              id: `field-${i}-writable`,
              label: t('sources.model.fieldWritable'),
              checked: writable && row.writable,
              disabled: !writable,
              set: (on) => this.#setField(i, { writable: on }),
            })}
            ${locked === null ? nothing : html`<span class="hint" part="hint">${locked}</span>`}
          </div>
        </div>`;
      })}
      ${error ? html`<p class="error" part="error">${error}</p>` : nothing}
      ${f.add(
        'field-add',
        t('sources.model.fieldAdd'),
        () =>
          this.#setRows([
            ...rows,
            { name: '', label: '', type: 'text', path: '', writable: false },
          ]),
        `field-${rows.length}-name`,
      )}
      <p class="hint" part="hint">${t('sources.model.fields.hint')}</p>
    </fieldset>`;
  }
}

/** «ort · a, b» je Ort, jeder Eintrag einmal. */
function listed(pairs: readonly (readonly [place: string, step: string])[]): string[] {
  const steps = new Map<string, Set<string>>();
  for (const [place, step] of pairs) {
    steps.set(place, (steps.get(place) ?? new Set()).add(step));
  }
  return [...steps].map(([place, names]) => `${place} · ${[...names].join(', ')}`);
}

function usedFields(usage: ModelUsage): Map<string, string> {
  const where = new Map<string, [string, string][]>();
  for (const { definitionId, version, step, fields } of usage.definitions) {
    for (const field of fields) {
      where.set(field, [...(where.get(field) ?? []), [`${definitionId} v${version}`, step]]);
    }
  }
  return new Map([...where].map(([field, pairs]) => [field, listed(pairs).join('; ')]));
}
