import { html, nothing, type TemplateResult } from 'lit';
import type { ModelInfo } from '../../../workflow-client/src/lib/api/models';
import type { EditorStep } from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import { OTP } from '../../../workflow-client/src/lib/editor/model/operations';
import { asList, asRecord, asText, byId, type Form, type Html, named, token } from './form';

/** Tabelle wählen; Angaben, die zur alten gehörten, fallen weg. */
function table(
  f: Form,
  step: EditorStep,
  models: readonly ModelInfo[],
  dependent: readonly string[],
  hint?: string,
): TemplateResult {
  return f.select({
    id: 'entity',
    label: f.t('editor.data.table'),
    hint: models.length === 0 ? f.t('editor.data.table.empty') : hint,
    value: asText(step.config['entity']),
    none: f.t('editor.data.table.none'),
    options: named(models),
    set: (entity) =>
      f.store.updateStep(step.name, (s) => {
        const config = Object.fromEntries(
          Object.entries(s.config).filter(([key]) => key !== 'entity' && !dependent.includes(key)),
        );
        return { ...s, config: entity === '' ? config : { ...config, entity } };
      }),
  });
}

/** Ein Text direkt aus `config`. */
function configText(
  f: Form,
  step: EditorStep,
  key: string,
  label: string,
  more: { readonly hint?: string; readonly placeholder?: string } = {},
): TemplateResult {
  return f.text({
    id: key,
    label: f.t(label),
    value: asText(step.config[key]),
    mono: true,
    ...more,
    set: (value) => f.store.setConfig(step, key, value),
  });
}

/** Ein Feld der gewählten Tabelle. */
function column(
  f: Form,
  step: EditorStep,
  model: ModelInfo | undefined,
  key: string,
  label: string,
  hint?: string,
): TemplateResult {
  return f.select({
    id: key,
    label: f.t(label),
    hint,
    value: asText(step.config[key]),
    none: f.t('editor.data.field.none'),
    options: named(model?.fields ?? []),
    disabled: model === undefined,
    set: (value) => f.store.setConfig(step, key, value),
  });
}

/** Weitere Felder als Kästchen; gewählte, die die Tabelle nicht (mehr) kennt, bleiben stehen. */
function extraColumns(f: Form, step: EditorStep, model: ModelInfo | undefined): TemplateResult {
  const chosen = asList(step.config['fields']);
  const known = model?.fields.map((x) => x.name) ?? [];
  const names = [...known, ...chosen.filter((n) => !known.includes(n))];
  return html`<fieldset class="wide" part="group">
    <legend class="field-label" part="field-label">${f.t('editor.data.fields')}</legend>
    ${
      names.length === 0
        ? f.hint(f.t('editor.data.fields.first'))
        : html`<div class="checks">
            ${names.map((name) =>
              f.check({
                id: `fields-${name}`,
                label: model?.fields.find((x) => x.name === name)?.label ?? name,
                checked: chosen.includes(name),
                set: (on) =>
                  f.store.setConfig(
                    step,
                    'fields',
                    names.filter((n) => (n === name ? on : chosen.includes(n))),
                  ),
              }),
            )}
          </div>`
    }
  </fieldset>`;
}

const columnVars = (step: EditorStep, as: string): string =>
  asList(step.config['fields'])
    .map((name) => token(`${as}_${name}`))
    .join(', ');

/** Datencheck (9.7): Tabelle, Datensatz, Feld, Ergebnis, weitere Felder. */
export function dataCheck(f: Form, step: EditorStep): TemplateResult {
  const { models } = f.store.catalogs;
  const model = models.find((m) => m.name === step.config['entity']);
  const as = asText(step.config['as']) || 'checkedValue';
  const vars = columnVars(step, as);
  return html`${table(f, step, models, ['field', 'fields'])}
  ${configText(f, step, 'id', 'editor.data.id')}
  ${column(f, step, model, 'field', 'editor.data.field')}
  ${configText(f, step, 'as', 'editor.data.as', {
    placeholder: 'checkedValue',
    hint: f.t('editor.data.check.asHint', { as }),
  })}
  ${extraColumns(f, step, model)}
  ${vars === '' ? nothing : f.hint(f.t('editor.data.fields.hint', { vars }))}`;
}

/** Daten schreiben (9.7, E-20 bis E-22). */
export function dataWrite(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const { writableModels } = store.catalogs;
  const fields =
    writableModels
      .find((m) => m.name === step.config['entity'])
      ?.fields.filter((x) => x.writable) ?? [];
  const values = asRecord(step.config['values']);
  const names = [
    ...fields.map((x) => x.name),
    ...Object.keys(values).filter((n) => !fields.some((x) => x.name === n)),
  ];
  // Nur die eine Spalte ändert sich; die übrigen bleiben, wie sie dastehen.
  const set = (name: string, value: unknown): void => {
    const { [name]: _, ...rest } = values;
    const next = value === undefined ? rest : { ...values, [name]: value };
    store.setConfig(step, 'values', Object.keys(next).length > 0 ? next : undefined);
  };

  const row = (name: string): TemplateResult => {
    const label = fields.find((x) => x.name === name)?.label ?? name;
    const on = name in values;
    const raw = values[name];
    // `"wert"` oder `{wert, wenn, sonst?}`; ein leeres «Sonst» lässt die Spalte unverändert (E-21).
    const complex = raw !== null && typeof raw === 'object' ? asRecord(raw) : null;
    const patch = (change: Readonly<Record<string, unknown>>): void =>
      set(name, { ...complex, ...change });
    const conditional = complex !== null && 'wenn' in complex;
    const value = asText(complex === null ? raw : complex['wert']);
    return html`<div
      class="box columns"
      part="group"
      role="group"
      aria-label=${label}
      data-column=${name}
    >
      ${f.check({
        id: `write-${name}`,
        label: label === name ? name : `${label} (${name})`,
        checked: on,
        wide: true,
        set: (x) => set(name, x ? '' : undefined),
      })}
      ${
        !on
          ? nothing
          : html`${f.text({
              id: `write-${name}-value`,
              label: t('editor.data.write.value'),
              placeholder: t('editor.data.write.valuePlaceholder'),
              value,
              set: (wert) => (complex === null ? set(name, wert) : patch({ wert })),
            })}
            ${f.check({
              id: `write-${name}-conditional`,
              label: t('editor.data.write.conditional'),
              checked: conditional,
              set: (x) => set(name, x ? { wert: value, wenn: '' } : value),
            })}
            ${
              conditional
                ? html`${f.text({
                    id: `write-${name}-when`,
                    label: t('editor.data.write.when'),
                    mono: true,
                    placeholder: "context['x'] == 'y'",
                    value: asText(complex['wenn']),
                    set: (wenn) => patch({ wenn }),
                  })}
                  ${f.text({
                    id: `write-${name}-else`,
                    label: t('editor.data.write.else'),
                    hint: t('editor.data.write.elseHint'),
                    placeholder: t('editor.data.write.elsePlaceholder'),
                    value: asText(complex['sonst']),
                    set: (sonst) => {
                      const { sonst: _, ...rest } = complex;
                      set(name, sonst === '' ? rest : { ...rest, sonst });
                    },
                  })}`
                : nothing
            }`
      }
    </div>`;
  };

  return html`${table(f, step, writableModels, ['values'], t('editor.data.table.writeHint'))}
    ${configText(f, step, 'id', 'editor.data.id')}
    <fieldset class="wide" part="group">
      <legend class="field-label" part="field-label">${t('editor.data.write.values')}</legend>
      ${
        names.length === 0
          ? f.hint(t('editor.data.fields.first'))
          : html`${names.map(row)} ${f.hint(t('editor.data.write.timeHint'))}`
      }
    </fieldset>
    ${f.check({
      id: 'anlegen',
      label: t('editor.data.write.create'),
      hint: t('editor.data.write.createHint'),
      checked: step.config['anlegen'] === true,
      set: (on) => store.setConfig(step, 'anlegen', on),
    })}
    ${configText(f, step, 'as', 'editor.data.as', {
      placeholder: 'written',
      hint: t('editor.data.write.asHint', { as: asText(step.config['as']) || 'written' }),
    })}`;
}

/** Zahl in `config`; leer gilt die Vorgabe. */
function configNumber(
  f: Form,
  step: EditorStep,
  key: string,
  label: string,
  fallback: number,
  max?: number,
): TemplateResult {
  return f.text({
    id: key,
    label: f.t(label),
    type: 'number',
    min: 1,
    ...(max === undefined ? {} : { max }),
    value: asText(step.config[key]),
    placeholder: String(fallback),
    set: (raw) => {
      const value = Math.min(Math.round(Number(raw)), max ?? Infinity);
      f.store.setConfig(step, key, value > 0 ? value : undefined);
    },
  });
}

/** «Code anfordern» (ADR 13): Tabelle, Suchfeld, E-Mail-Feld, Beschriftung und Mail. */
export function otpRequest(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const { models, templates } = store.catalogs;
  const model = models.find((m) => m.name === step.config['entity']);
  const input = step.fields.find((x) => x.name === OTP.identifierField);
  return html`${table(f, step, models, ['field', 'emailField'], t('editor.otp.table.hint'))}
  ${f.text({
    id: 'otp-label',
    label: t('editor.otp.inputLabel'),
    value: input?.label ?? '',
    // Das Eingabefeld ist fest; nur seine Beschriftung ist frei.
    set: (label) =>
      store.updateStep(step.name, (s) => ({
        ...s,
        fields: [
          { type: 'text', ...input, name: OTP.identifierField, label },
          ...s.fields.filter((x) => x.name !== OTP.identifierField),
        ],
      })),
  })}
  ${column(f, step, model, 'field', 'editor.otp.field', t('editor.otp.field.hint'))}
  ${column(f, step, model, 'emailField', 'editor.otp.emailField', t('editor.otp.emailField.hint'))}
  ${f.select({
    id: 'templateId',
    label: t('editor.otp.template'),
    hint: t('editor.otp.template.hint'),
    value: asText(step.config['templateId']),
    none: t('editor.otp.template.none'),
    options: byId(templates.filter((x) => x.type === 'email')),
    set: (id) => store.setConfig(step, 'templateId', id),
  })}
  ${configNumber(f, step, 'validMinutes', 'editor.otp.minutes', 10, 1440)}
  ${f.hint(t('editor.otp.neutral'))}`;
}

/** «Code prüfen» (ADR 13): was vom gefundenen Datensatz in den Kontext kommt, und die Versuche. */
export function otpVerify(f: Form, step: EditorStep): Html {
  const { store, t } = f;
  const request = store.model.steps.find((s) => s.action === 'otp_request');
  const model = store.catalogs.models.find((m) => m.name === request?.config['entity']);
  const as = asText(step.config['as']) || 'bestaetigt';
  return html`${f.hint(
    request === undefined
      ? t('editor.otp.verify.noRequest')
      : t('editor.otp.verify.request', { name: request.name }),
  )}
  ${configText(f, step, 'as', 'editor.data.as', {
    placeholder: 'bestaetigt',
    hint: t('editor.otp.verify.asHint', { as, vars: columnVars(step, as) || '–' }),
  })}
  ${configNumber(f, step, 'maxAttempts', 'editor.otp.attempts', 5)} ${extraColumns(f, step, model)}`;
}
