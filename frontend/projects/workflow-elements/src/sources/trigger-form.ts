import { html, nothing, type TemplateResult } from 'lit';
import { activeVersionOf } from '../../../workflow-client/src/lib/api/active-version';
import type {
  ModelInfo,
  Trigger,
  TriggerCondition,
} from '../../../workflow-client/src/lib/api/models';
import {
  type ConditionDraft,
  type FormErrors,
  needsValue,
  OPERATOR_KEYS,
  OPERATORS,
  toTrigger,
  type TriggerDraft,
  triggerDraft,
  validateTrigger,
} from '../../../workflow-client/src/lib/data-sources/data-source-forms';
import {
  publicationFacts,
  type StartInput,
} from '../../../workflow-client/src/lib/publications/publication-forms';
import { WfApiError, type WfDataSourcesApi } from '../api';
import type { Html } from '../form/fields';
import { SourceForm, type SourceHost } from './source-form';

/**
 * Ein Trigger prüft ein Datenmodell regelmässig und startet je Treffer einen Durchlauf. Bedingungen und
 * Startkontext gehören zum gewählten Modell und Ablauf.
 */
export class TriggerForm extends SourceForm<TriggerDraft, Trigger> {
  readonly area = 'triggers';
  protected readonly auditType = 'trigger';
  protected readonly idField = 'id';

  /** Startangaben der neusten Fassung des Ablaufs; `null`, solange sie fehlen. */
  #inputs: readonly StartInput[] | null = null;
  #inputsFor: string | null = null;
  #inputsLoad: AbortController | null = null;
  #inputsError: string | null = null;
  #checking = false;
  #savedConditions: Trigger['conditions'];
  #matches: number | null = null;

  constructor(host: SourceHost, trigger: Trigger | null) {
    super(host, triggerDraft(trigger), trigger?.id ?? null);
    this.#savedConditions = trigger?.conditions ?? [];
  }

  title(): string {
    const { t } = this.host;
    return this.id === null
      ? t('sources.trigger.newTitle')
      : t('sources.trigger.label', { id: this.id });
  }

  protected draftOf(saved: Trigger): TriggerDraft {
    this.#savedConditions = saved.conditions;
    return triggerDraft(saved);
  }

  protected validate(d: TriggerDraft): FormErrors {
    return validateTrigger(d, this.#inputs ?? []);
  }

  protected send(api: WfDataSourcesApi, d: TriggerDraft): Promise<Trigger> {
    const fields = this.#model?.fields;
    const { conditions, ...draft } = toTrigger(d, fields ?? []);
    const body = {
      ...draft,
      // Ohne das Modell ist der Typ unbekannt; dann gilt der des gespeicherten Werts (Zahl statt Text).
      conditions: fields
        ? conditions
        : conditions.map((c) => {
            const saved = this.#savedConditions.filter((s) => s.field === c.field);
            return (
              saved.find(
                (s) => s.operator === c.operator && String(s.value) === String(c.value),
              ) ?? { ...c, value: typedLike(saved[0]?.value, c.value) }
            );
          }),
    };
    if (this.id === null) {
      return api.createTrigger(body);
    }
    const { id: _, ...rest } = body;
    return api.updateTrigger(this.id, rest);
  }

  remove(api: WfDataSourcesApi, id: string): Promise<unknown> {
    return api.deleteTrigger(id);
  }

  override close(): void {
    super.close();
    this.#inputsLoad?.abort();
    if (this.#inputs === null) {
      this.#inputsFor = null; // Nach einem Umhängen von vorn.
    }
  }

  override patch(change: Partial<TriggerDraft>): void {
    this.#matches = null; // Das Ergebnis galt für den gespeicherten Stand.
    super.patch(change);
  }

  protected shows(field: string): boolean {
    return (
      ['id', 'model', 'definitionId', 'conditions', 'intervalMinutes', 'lockDays'].includes(
        field,
      ) || (this.#inputs ?? []).some((i) => field === `inputs.${i.name}`)
    );
  }

  get #model(): ModelInfo | null {
    return this.host.lists.models?.find((m) => m.name === this.draft.model) ?? null;
  }

  // ------------------------------------------------------------ Startkontext

  /** Holt die Startangaben, sobald Ablauf und Liste da sind, und neu nach einer neuen Fassung. */
  override follow(): void {
    const { api, lists } = this.host;
    const workflow = lists.workflows?.find((w) => w.id === this.draft.definitionId);
    // Der Trigger startet die aktive Version, nicht einen neueren Entwurf.
    const version = workflow && (activeVersionOf(workflow) ?? workflow.version);
    const key = workflow === undefined ? null : `${workflow.id}|${version}`;
    if (key === this.#inputsFor) {
      return;
    }
    this.#inputsLoad?.abort();
    this.#inputsFor = key;
    this.#inputs = null;
    this.#inputsError = null;
    this.host.update();
    if (api === null || workflow === undefined || version === undefined) {
      return;
    }
    const { signal } = (this.#inputsLoad = new AbortController());
    void (async () => api.definitionVersion(workflow.id, version, signal))()
      .then(
        (loaded) => () => (this.#inputs = publicationFacts(loaded).inputs),
        (error: unknown) => () => (this.#inputsError = this.host.errorText(WfApiError.from(error))),
      )
      .then((apply) => {
        if (!signal.aborted) {
          apply();
          this.host.update();
        }
      });
  }

  async #check(): Promise<void> {
    const { api } = this.host;
    if (api === null || this.id === null || this.#checking) {
      return;
    }
    this.#checking = true;
    this.#matches = null;
    this.host.notify(this, null);
    try {
      this.#matches = (await api.checkTrigger(this.id)).matches;
    } catch (error) {
      this.fail(error);
    } finally {
      this.#checking = false;
      this.host.update();
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected renderFields(): TemplateResult {
    const { t, fields: f, lists } = this.host;
    const { draft, errors } = this;
    const none = t('sources.trigger.choose');
    return html`<div class="columns">
        ${f.text({
          id: 'trigger-id',
          label: t('sources.id'),
          hint: t('sources.id.fixed'),
          error: errors['id'],
          value: draft.id,
          mono: true,
          readOnly: this.id !== null || this.saving,
          set: (id) => this.patch({ id }),
        })}
        ${f.text({
          id: 'trigger-name',
          label: t('sources.name'),
          value: draft.name,
          set: (name) => this.patch({ name }),
        })}
        ${f.select({
          id: 'trigger-model',
          label: t('sources.trigger.modelLabel'),
          hint: t('sources.trigger.model.hint'),
          error: errors['model'],
          value: draft.model,
          none,
          options: (lists.models ?? [])
            .filter((m) => m.operations.find)
            .map((m) => ({ value: m.name, label: `${m.label} (${m.name})` })),
          // Bedingungen und Zuordnung gehören zum Modell.
          set: (model) => this.patch({ model, conditions: [], inputs: {} }),
        })}
        ${f.select({
          id: 'trigger-workflow',
          label: t('sources.trigger.workflowLabel'),
          hint: t('sources.trigger.workflow.hint'),
          error: errors['definitionId'],
          value: draft.definitionId,
          none,
          options: (lists.workflows ?? [])
            .filter((w) => activeVersionOf(w) !== null || w.id === draft.definitionId)
            .map((w) => ({ value: w.id, label: `${w.name} (${w.id})` })),
          set: (definitionId) => this.patch({ definitionId }),
        })}
      </div>
      ${this.#renderConditions()}
      <fieldset part="group" data-inputs>
        <legend part="field-label" class="field-label">${t('sources.trigger.inputs')}</legend>
        ${this.#renderInputs()}
      </fieldset>
      <div class="columns">
        ${f.text({
          id: 'trigger-every',
          label: t('sources.trigger.every'),
          hint: t('sources.trigger.interval'),
          error: errors['intervalMinutes'],
          type: 'number',
          min: 1,
          value: shown(draft.every),
          set: (value) => this.patch({ every: entered(value) }),
        })}
        ${f.select({
          id: 'trigger-unit',
          label: t('sources.trigger.unit'),
          value: draft.unit,
          options: (['min', 'h'] as const).map((unit) => ({
            value: unit,
            label: t(`sources.trigger.unit.${unit}`),
          })),
          set: (unit) => this.patch({ unit: unit as TriggerDraft['unit'] }),
        })}
        ${f.text({
          id: 'trigger-lock',
          label: t('sources.trigger.lockDays'),
          hint: t('sources.trigger.lockDays.hint'),
          error: errors['lockDays'],
          type: 'number',
          min: 1,
          value: shown(draft.lockDays),
          set: (value) => this.patch({ lockDays: entered(value) }),
        })}
        ${f.check({
          id: 'trigger-active',
          label: t('sources.trigger.active'),
          hint: t('sources.trigger.active.hint'),
          role: 'switch',
          checked: draft.active,
          set: (active) => this.patch({ active }),
        })}
      </div>
      ${this.id === null ? nothing : this.#renderCheck()}`;
  }

  #renderConditions(): TemplateResult {
    const { t, fields: f } = this.host;
    const rows = this.draft.conditions;
    const fields = this.#model?.fields ?? [];
    const error = this.errors['conditions'];
    const set = (i: number, change: Partial<ConditionDraft>): void =>
      this.patch({ conditions: rows.map((c, n) => (n === i ? { ...c, ...change } : c)) });
    const value = (c: ConditionDraft, i: number): Html => {
      const type = fields.find((x) => x.name === c.field)?.type;
      const common = {
        id: `condition-${i}-value`,
        label: t('sources.trigger.conditionValue'),
        set: (v: string) => set(i, { value: v }),
      };
      return !needsValue(c.operator)
        ? html`<span></span>`
        : type === 'bool'
          ? f.select({
              ...common,
              value: String(c.value === 'true'),
              options: [
                { value: 'true', label: t('sources.trigger.yes') },
                { value: 'false', label: t('sources.trigger.no') },
              ],
            })
          : f.text({
              ...common,
              value: c.value,
              ...(type === 'number' || type === 'date' ? { type } : {}),
            });
    };
    return html`<fieldset part="group" data-conditions>
      <legend part="field-label" class="field-label">${t('sources.trigger.conditions')}</legend>
      ${
        rows.length === 0
          ? html`<p class="hint" part="hint">${t('sources.trigger.conditions.none')}</p>`
          : rows.map(
              (c, i) =>
                html`<div
                  class="row condition"
                  part="row"
                  role="group"
                  aria-label=${c.field || String(i + 1)}
                  data-condition=${i}
                >
                  ${f.select({
                    id: `condition-${i}-field`,
                    label: t('sources.trigger.conditionField'),
                    value: c.field,
                    options: fields.map((x) => ({ value: x.name, label: x.label || x.name })),
                    set: (field) => set(i, { field }),
                  })}
                  ${f.select({
                    id: `condition-${i}-operator`,
                    label: t('sources.trigger.conditionOperator'),
                    value: c.operator,
                    options: OPERATORS.map((op) => ({ value: op, label: t(OPERATOR_KEYS[op]) })),
                    set: (operator) => set(i, { operator }),
                  })}
                  ${value(c, i)}
                  ${f.remove(
                    t('sources.trigger.conditionRemove'),
                    () => this.patch({ conditions: rows.filter((_, n) => n !== i) }),
                    'condition-add',
                  )}
                </div>`,
            )
      }
      ${error ? html`<p class="error" part="error">${error}</p>` : nothing}
      ${
        fields.length === 0
          ? nothing
          : f.add(
              'condition-add',
              t('sources.trigger.conditionAdd'),
              () =>
                this.patch({
                  conditions: [...rows, { field: fields[0]!.name, operator: '=', value: '' }],
                }),
              `condition-${rows.length}-field`,
            )
      }
      <p class="hint" part="hint">${t('sources.trigger.conditions.hint')}</p>
    </fieldset>`;
  }

  #renderInputs(): Html {
    const { t, fields: f, lists, listsFailed } = this.host;
    if (this.draft.definitionId === '') {
      return html`<p class="hint" part="hint">${t('sources.trigger.inputs.choose')}</p>`;
    }
    if (this.#inputsError !== null) {
      return html`<p part="text">${t('sources.trigger.inputs.failed')}</p>
        ${this.host.banner(this.#inputsError, () => {
          this.#inputsFor = null;
          this.follow();
        })}`;
    }
    if (this.#inputs === null) {
      // Ein gelöschter Ablauf steht nicht mehr in der Liste; dazu gibt es keine Angaben.
      const gone = lists.workflows !== undefined && this.#inputsFor === null;
      return gone || (lists.workflows === undefined && listsFailed)
        ? html`<p part="text">${t('sources.trigger.inputs.failed')}</p>`
        : html`<p class="hint" part="hint">${t('runner.loading')}</p>`;
    }
    if (this.#inputs.length === 0) {
      return html`<p class="hint" part="hint">${t('sources.trigger.inputs.none')}</p>`;
    }
    const options = (this.#model?.fields ?? []).map((x) => ({
      value: x.name,
      label: `${x.label || x.name} (${x.name})`,
    }));
    return html`${this.#inputs.map(
      (input, i) =>
        html`<div data-input=${input.name}>
          ${f.select({
            id: `input-${i}`,
            label: t('sources.trigger.inputField', { name: input.name }),
            hint: [input.label, input.required ? t('sources.trigger.required') : '']
              .filter((x) => x)
              .join(' '),
            error: this.errors[`inputs.${input.name}`],
            value: this.draft.inputs[input.name] ?? '',
            none: t('sources.trigger.inputNone'),
            options,
            set: (field) => this.patch({ inputs: { ...this.draft.inputs, [input.name]: field } }),
          })}
        </div>`,
    )}`;
  }

  #renderCheck(): TemplateResult {
    const { t } = this.host;
    return html`<div class="inline">
      <button
        type="button"
        part="button"
        data-check
        aria-disabled=${this.#checking ? 'true' : nothing}
        @click=${() => void this.#check()}
      >
        ${t('sources.trigger.check')}
      </button>
      <span role="status" part="text" data-check-result
        >${this.#matches === null ? nothing : t('sources.trigger.checkResult', { n: this.#matches })}</span
      >
    </div>`;
  }
}

/** `value` mit dem Typ von `saved`, soweit es sich so lesen lässt. */
function typedLike(
  saved: TriggerCondition['value'] | undefined,
  value: TriggerCondition['value'],
): TriggerCondition['value'] {
  if (typeof value !== 'string') {
    return value;
  }
  if (typeof saved === 'number' && value.trim() !== '' && Number.isFinite(Number(value))) {
    return Number(value);
  }
  return typeof saved === 'boolean' && ['true', 'false'].includes(value) ? value === 'true' : value;
}

/** Ein leeres Feld bleibt leer und wird nicht zu 0. */
const entered = (value: string): number => (value === '' ? Number.NaN : Number(value));
const shown = (value: number): string => (Number.isNaN(value) ? '' : String(value));
