import { html, nothing, type TemplateResult } from 'lit';
import type {
  EditorField,
  EditorStep,
} from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import {
  optionProblem,
  type OptionRow,
  optionRows,
  optionText,
} from '../../../workflow-client/src/lib/editor/model/field-options';
import { choiceUnknown } from '../../../workflow-client/src/lib/editor/model/local-checks';
import { KIND_ACTIONS, setDelay } from '../../../workflow-client/src/lib/editor/model/operations';
import { parseOptions } from '../../../workflow-client/src/lib/runner/runner-model';
import {
  PAIRED_KINDS,
  type StepKind,
  SWITCHABLE_KINDS,
} from '../../../workflow-client/src/lib/ui/step-kinds';
import { dataCheck, dataWrite, otpRequest, otpVerify } from './data-forms';
import { asText, byId, type Form, type Html, moved, named } from './form';
import { kindIcon } from './icons';
import { apiCall, startWorkflow } from './mapping';
import { roleField } from './role';
import { type EditorKind, kindOf } from './store';
import { renderTransitions } from './transitions';

const FIELD_TYPES = ['text', 'number', 'date', 'select', 'boolean', 'file', 'display'];
const UNITS = { 60: 'minutes', 3600: 'hours', 86400: 'days' } as const;

/** Was die Anzeige sich merkt, während jemand tippt. */
export interface StepDraft {
  /** Der Schritt, zu dem die übrigen Angaben gehören. */
  readonly step: string;
  readonly name?: string;
  readonly nameError?: string | null;
  readonly sensitive?: string;
}

export interface StepView {
  readonly draft: StepDraft;
  readonly setDraft: (change: Omit<StepDraft, 'step'>) => void;
  readonly htmlField: (key: string, label: string, value: string, set: (v: string) => void) => Html;
}

/** Detail des gewählten Schritts (9.7). */
export function renderStep(f: Form, step: EditorStep, view: StepView): TemplateResult {
  const { store, t } = f;
  const kind = kindOf(step);
  const patch = (change: Partial<EditorStep>): void =>
    store.updateStep(step.name, (s) => ({ ...s, ...change }));
  const issues = store.issues.filter((i) => i.step === step.name);
  const fixed = kind === 'approval' || (PAIRED_KINDS as readonly EditorKind[]).includes(kind);
  const kinds: readonly EditorKind[] = fixed
    ? [kind]
    : SWITCHABLE_KINDS.filter((k) => k === kind || store.offers(k));

  const commitName = (): void => {
    const name = view.draft.name ?? step.name;
    if (name !== step.name) {
      const nameError = store.rename(step.name, name);
      view.setDraft(nameError === null ? {} : { name, nameError });
    }
  };

  return html`<h3 id="step-title" part="subtitle" class="kind" data-kind=${kind}>
      ${kindIcon(kind)} ${step.name}
      <span class="pill" part="pill">${t(`step.kind.${kind}`)}</span>
    </h3>
    ${
      issues.length === 0
        ? nothing
        : html`<ul class="issues" part="issues" aria-label=${t('editor.step.issues')}>
            ${issues.map(
              (i) => html`<li class=${i.severity === 'error' ? 'error' : 'hint'}>${i.message}</li>`,
            )}
          </ul>`
    }
    <div
      class="columns"
      @focusout=${(e: FocusEvent) => (isName(e) ? commitName() : undefined)}
      @keydown=${(e: KeyboardEvent) => (isName(e) && e.key === 'Enter' ? commitName() : undefined)}
    >
      ${f.text({
        id: 'step-name',
        label: t('editor.step.name'),
        hint: t(
          step.name === store.model.startStep
            ? 'editor.step.nameHintStart'
            : 'editor.step.nameHint',
          { name: step.name },
        ),
        error: view.draft.nameError ?? null,
        mono: true,
        value: view.draft.name ?? step.name,
        set: (name) => view.setDraft({ name }),
      })}
      ${f.select({
        id: 'step-kind',
        label: t('editor.step.kind'),
        value: kind,
        disabled: fixed,
        options: kinds.map((k) => ({ value: k, label: t(`step.kind.${k}`) })),
        set: (k) => store.setKind(step.name, k as StepKind),
      })}
      ${kind === 'approval' ? approval(f, step, patch) : nothing} ${ui(f, step, patch, view)}
      ${details(f, step, kind, patch, view)}
    </div>
    ${step.type === 'interactive' && kind === 'interactive' ? fields(f, step, patch) : nothing}
    ${renderTransitions(f, step)}`;
}

const isName = (e: Event): boolean => (e.target as HTMLElement).id === 'step-name';

/** Freigabe (ADR 18): Rolle und Frist. */
function approval(
  f: Form,
  step: EditorStep,
  patch: (change: Partial<EditorStep>) => void,
): TemplateResult {
  const { t } = f;
  return html`${roleField(f, {
    id: 'role',
    hint: t('editor.approval.role.hint'),
    value: step.role ?? '',
    set: (role) => patch({ role }),
  })}
  ${f.text({
    id: 'due-days',
    label: t('editor.approval.dueDays'),
    hint: t('editor.approval.dueDays.hint'),
    type: 'number',
    min: 0,
    max: 365,
    value: asText(step.dueDays),
    set: (raw) => {
      const days = Math.round(Number(raw));
      f.store.updateStep(step.name, ({ dueDays: _, ...s }) =>
        raw.trim() === '' || !Number.isFinite(days) ? s : { ...s, dueDays: days },
      );
    },
  })}`;
}

/** Was die Person sieht: Sichtbarkeit, Vorlage, Überschrift, Beschreibung. */
function ui(
  f: Form,
  step: EditorStep,
  patch: (change: Partial<EditorStep>) => void,
  view: StepView,
): TemplateResult {
  const { store, t } = f;
  const shown = step.type === 'interactive' || step.type === 'approval';
  const visibility = step.publicVisible === null ? 'default' : step.publicVisible ? 'show' : 'hide';
  return html`${f.select({
    id: 'step-public',
    label: t('editor.step.public'),
    value: visibility,
    options: (['default', 'show', 'hide'] as const).map((v) => ({
      value: v,
      label: t(`editor.step.public.${v}`),
    })),
    set: (v) => patch({ publicVisible: v === 'default' ? null : v === 'show' }),
  })}
  ${
    !shown && visibility !== 'show'
      ? nothing
      : html`${f.select({
          id: 'step-template',
          label: t('editor.step.template'),
          hint: t('editor.step.template.hint'),
          value: step.pageTemplateId,
          none: t('editor.step.template.none'),
          options: byId(store.catalogs.templates.filter((x) => x.type === 'page')),
          set: (pageTemplateId) => patch({ pageTemplateId }),
        })}
        ${f.text({
          id: 'step-heading',
          label: t(shown ? 'editor.step.title' : 'editor.step.titlePublic'),
          value: step.title,
          set: (title) => patch({ title }),
        })}
        ${f.text({
          id: 'step-sensitive',
          label: t('editor.step.sensitive'),
          hint: t('editor.step.sensitive.hint'),
          mono: true,
          // Beim Tippen bleiben Komma und Leerzeichen stehen, bis der nächste Schlüssel dasteht.
          value: view.draft.sensitive ?? step.sensitiveKeys.join(', '),
          set: (sensitive) => {
            view.setDraft({ sensitive });
            patch({
              sensitiveKeys: sensitive
                .split(',')
                .map((k) => k.trim())
                .filter((k) => k !== ''),
            });
          },
        })}
        ${f.area({
          id: 'step-description',
          label: t('editor.step.description'),
          wide: true,
          value: step.description,
          set: (description) => patch({ description }),
        })}`
  }
  ${
    step.type === 'interactive'
      ? f.check({
          id: 'step-back',
          label: t('editor.step.back'),
          hint: t('editor.step.back.hint'),
          wide: true,
          checked: step.backAllowed,
          set: (backAllowed) => patch({ backAllowed }),
        })
      : nothing
  }`;
}

function details(
  f: Form,
  step: EditorStep,
  kind: EditorKind,
  patch: (change: Partial<EditorStep>) => void,
  view: StepView,
): Html {
  switch (kind) {
    case 'timer':
      return timer(f, step);
    case 'workflow':
      return startWorkflow(f, step);
    case 'data-check':
      return dataCheck(f, step);
    case 'data-write':
      return dataWrite(f, step);
    case 'api-call':
      return apiCall(f, step);
    case 'otp-request':
      return otpRequest(f, step);
    case 'otp-verify':
      return otpVerify(f, step);
    case 'automatic':
      return action(f, step, patch, view);
    default:
      return nothing;
  }
}

function timer(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const seconds = step.delaySeconds;
  const chosen = Number(store.choice(`${step.name}|unit`));
  const fits = (unit: number): boolean => seconds !== null && seconds > 0 && seconds % unit === 0;
  const unit =
    chosen && (seconds ?? 0) % chosen === 0
      ? chosen
      : fits(86400)
        ? 86400
        : fits(3600) || !seconds
          ? 3600
          : 60;
  const set = (amount: number, u: number): void => {
    store.setChoice(`${step.name}|unit`, String(u));
    store.updateStep(step.name, (s) =>
      setDelay(s, Math.max(0, Math.round(Number.isFinite(amount) ? amount : 0)) * u),
    );
  };
  const amount = seconds === null ? '' : String(Math.round(seconds / unit));
  return html`${
    step.until !== undefined && seconds === null
      ? f.hint(t('editor.timer.until', { until: step.until }))
      : nothing
  }
  ${f.text({
    id: 'timer-amount',
    label: t('editor.timer.wait'),
    type: 'number',
    min: 0,
    value: amount,
    set: (value) => set(Number(value), unit),
  })}
  ${f.select({
    id: 'timer-unit',
    label: t('editor.timer.unit'),
    value: String(unit),
    options: Object.entries(UNITS).map(([value, name]) => ({
      value,
      label: t(`editor.timer.${name}`),
    })),
    disabled: seconds === null,
    set: (value) => set(Number(amount), Number(value)),
  })}`;
}

/** Aktion wählen und ihre Felder nach dem Typ aus `/actions` (9.7). */
function action(
  f: Form,
  step: EditorStep,
  patch: (change: Partial<EditorStep>) => void,
  view: StepView,
): TemplateResult {
  const { store, t } = f;
  const { templates, definitions, actions: all, complete } = store.catalogs;
  // Ohne Aktionen, die eine eigene Karte haben (9.14).
  const actions = all.filter((a) => !KIND_ACTIONS.includes(a.key));
  const info = actions.find((a) => a.key === step.action);
  // Mit Vorlage gelten deren Betreff und Inhalt.
  const template = asText(step.config['templateId']) !== '';
  return html`${f.select({
    id: 'step-action',
    label: t('editor.action'),
    hint: actions.length === 0 && complete ? t('editor.action.empty') : null,
    value: step.action ?? '',
    none: t('editor.action.none'),
    options: actions.map((a) => ({ value: a.key, label: a.label })),
    set: (key) => patch({ action: key === '' ? null : key, config: {} }),
  })}
  ${(info?.fields ?? []).map(({ name, label, type, options }): Html => {
    const id = `config-${name}`;
    const value = asText(step.config[name]);
    const set = (next: unknown): void => store.setConfig(step, name, next);
    switch (type) {
      case 'boolean':
        return f.check({ id, label, checked: step.config[name] === true, wide: true, set });
      case 'html':
        return template ? nothing : view.htmlField(name, label, value, set);
      case 'textarea':
        return f.area({ id, label, value, wide: true, set });
      case 'template-ref':
        return f.select({
          id,
          label,
          hint: value === '' ? null : t('editor.action.templateOverrides'),
          value,
          none: t('editor.action.templateInline'),
          options: byId(templates.filter((x) => x.type === 'email')),
          set,
        });
      case 'select':
        return f.select({
          id,
          label,
          error: choiceUnknown(options, value) ? t('editor.action.choice.unknown') : null,
          value,
          none: t('editor.action.choice.none'),
          options: options ?? [],
          set,
        });
      case 'workflow-ref':
        return f.select({
          id,
          label,
          value,
          none: t('editor.workflow.none'),
          options: byId(definitions),
          set,
        });
      default:
        return template && name === 'subject' ? nothing : f.text({ id, label, value, set });
    }
  })}`;
}

function fields(
  f: Form,
  step: EditorStep,
  patch: (change: Partial<EditorStep>) => void,
): TemplateResult {
  const { store, t } = f;
  const { uploadHandlers, complete } = store.catalogs;

  /** «+ Feld» legt `feld` / «Feld» / Text an (E-23). */
  const add = (): void => {
    let name = 'feld';
    for (let n = 2; step.fields.some((x) => x.name === name); n++) {
      name = `feld_${n}`;
    }
    patch({
      fields: [...step.fields, { name, label: t('editor.fields.new.label'), type: 'text' }],
    });
  };

  const row = (field: EditorField, i: number): TemplateResult => {
    const set = (change: Partial<EditorField>): void =>
      patch({ fields: step.fields.map((x, n) => (n === i ? { ...x, ...change } : x)) });
    const handler = uploadHandlers.find((h) => h.key === field.handler);
    return html`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${field.label || field.name}
      data-field=${i}
    >
      ${f.text({
        id: `field-${i}-name`,
        label: t('editor.fields.name'),
        mono: true,
        value: field.name,
        set: (name) => set({ name }),
      })}
      ${f.text({
        id: `field-${i}-label`,
        label: t('editor.fields.label'),
        value: field.label,
        set: (label) => set({ label }),
      })}
      ${f.select({
        id: `field-${i}-type`,
        label: t('editor.fields.type'),
        hint:
          field.type === 'display' ? t('editor.fields.display.hint', { name: field.name }) : null,
        value: field.type,
        options: FIELD_TYPES.map((x) => ({ value: x, label: t(`editor.fields.type.${x}`) })),
        set: (type) => set({ type }),
      })}
      ${
        field.type === 'file'
          ? f.select({
              id: `field-${i}-handler`,
              label: t('editor.fields.handler'),
              hint:
                handler?.description ??
                (complete
                  ? t(
                      uploadHandlers.length === 0
                        ? 'editor.fields.handler.empty'
                        : 'editor.fields.handler.missing',
                    )
                  : null),
              value: field.handler ?? '',
              none: t('editor.fields.handler.none'),
              options: named(uploadHandlers.map((h) => ({ name: h.key, label: h.label }))),
              set: (key) => set({ handler: key || undefined }),
            })
          : nothing
      }
      ${
        field.type === 'display'
          ? nothing
          : f.check({
              id: `field-${i}-required`,
              label: t('editor.fields.required'),
              hint: field.required
                ? t(
                    field.type === 'boolean'
                      ? 'editor.fields.required.hint.boolean'
                      : 'editor.fields.required.hint',
                  )
                : null,
              checked: field.required === true,
              set: (on) => set({ required: on || undefined }),
            })
      }
      ${f.check({
        id: `field-${i}-sensitive`,
        label: t('editor.fields.sensitive'),
        hint: t('editor.fields.sensitive.hint'),
        checked: field.sensitive === true,
        set: (on) => set({ sensitive: on || undefined }),
      })}
      ${field.type === 'select' ? choices(f, field, i, (options) => set({ options })) : options(f, field)}
      <div class="tools wide">
        ${f.order(
          (n) => `field-${n}`,
          i,
          step.fields.length,
          t('editor.order.field', { name: field.label || field.name }),
          (to) => patch({ fields: moved(step.fields, i, to) }),
        )}
        ${f.remove(
          t('editor.fields.remove', { name: field.name }),
          () => patch({ fields: step.fields.filter((_, n) => n !== i) }),
          'field-add',
        )}
      </div>
    </div>`;
  };

  return html`<section class="block" aria-labelledby="fields-title">
    <h4 id="fields-title" part="subtitle">${t('editor.fields.title')}</h4>
    ${step.fields.map(row)}
    ${f.add('field-add', t('editor.fields.add'), add, `field-${step.fields.length}-name`)}
  </section>`;
}

/** Optionen einer Auswahl: je Zeile Wert und Beschriftung (#106). */
function choices(
  f: Form,
  field: EditorField,
  index: number,
  set: (options: readonly OptionRow[]) => void,
): TemplateResult {
  const { t } = f;
  const rows = optionRows(field.options);
  const id = (n: number): string => `field-${index}-option-${n}`;
  const change = (n: number, part: OptionRow): void =>
    set(rows.map((row, k) => (k === n ? { ...row, ...part } : row)));
  const texts = Array.isArray(field.options) && field.options.some((o) => typeof o === 'string');

  return html`<div
    class="wide options"
    role="group"
    aria-labelledby="field-${index}-options"
    data-choices
  >
    <h5 id="field-${index}-options" part="subtitle">${t('editor.fields.options.title')}</h5>
    ${rows.length === 0 ? f.hint(t('editor.fields.options.none')) : nothing}
    ${texts ? f.hint(t('editor.fields.options.texts')) : nothing}
    ${rows.map((row, n) => {
      const value = optionText(row['value']);
      const label = optionText(row['label']);
      const name = label || value || t('editor.fields.option.name', { n: n + 1 });
      const problem = optionProblem(rows, n);
      return html`<div
        class="option"
        role="group"
        aria-label=${t('editor.fields.option.name', { n: n + 1 })}
        data-option=${n}
      >
        ${f.text({
          id: `${id(n)}-value`,
          label: t('editor.fields.option.value'),
          hint: n === 0 ? t('editor.fields.option.value.hint') : null,
          error:
            problem &&
            t(
              problem === 'option_empty'
                ? 'editor.fields.option.empty'
                : 'editor.fields.option.duplicate',
            ),
          mono: true,
          value,
          set: (next) => change(n, { value: next }),
        })}
        ${f.text({
          id: `${id(n)}-label`,
          label: t('editor.fields.option.label'),
          hint: n === 0 ? t('editor.fields.option.label.hint') : null,
          value: label,
          set: (next) => change(n, { label: next }),
        })}
        <div class="tools">
          ${f.order(id, n, rows.length, name, (to) => set(moved(rows, n, to)))}
          ${f.remove(
            t('editor.fields.option.remove', { name }),
            () => set(rows.filter((_, k) => k !== n)),
            `field-${index}-option-add`,
          )}
        </div>
      </div>`;
    })}
    ${f.add(
      `field-${index}-option-add`,
      t('editor.fields.option.add'),
      () => set([...rows, { value: '', label: '' }]),
      `${id(rows.length)}-value`,
    )}
  </div>`;
}

/** Beschriftungen zu Werten, wie die Oberflächen sie lesen (`docs/schritt-ui.md`). */
function options(f: Form, field: EditorField): Html {
  if (field.options === undefined) {
    return nothing;
  }
  const { t } = f;
  const list = parseOptions(field.options)
    .map((o) => `${o.value} → ${o.label}`)
    .join(', ');
  const byPosition =
    Array.isArray(field.options) && field.options.some((o) => typeof o === 'string');
  return html`<div class="wide" data-options>
    ${f.hint(t('editor.fields.options', { list: list || '–' }))}
    ${byPosition ? f.hint(t('editor.fields.options.position')) : nothing}
    ${f.hint(t('editor.fields.options.hint'))}
  </div>`;
}
