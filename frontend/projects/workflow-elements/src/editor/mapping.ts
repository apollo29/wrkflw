import { html, nothing, type TemplateResult } from 'lit';
import { startInputsOf } from '../../../workflow-client/src/lib/api/active-version';
import type { EditorStep } from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import { workflowInputs } from '../../../workflow-client/src/lib/editor/model/local-checks';
import {
  getAt,
  isEach,
  isItems,
  isLiteral,
  type Mapping,
  type MappingPath,
  parseSchema,
  previewPayload,
  type SchemaField,
  type SchemaNode,
  schemaTree,
  setAt,
  singleVariable,
  unknownMapped,
  unmappedRequired,
} from '../../../workflow-client/src/lib/editor/model/payload-schema';
import { asRecord, asText, byId, type Form, token } from './form';

const CUSTOM = '__custom__';

interface Picker {
  readonly id: string;
  readonly label: string;
  readonly value: unknown;
  readonly variables: readonly string[];
  readonly set: (value: string) => void;
  readonly custom?: boolean;
  readonly hint?: string | null;
  readonly error?: string | null;
  readonly wide?: boolean;
}

/** Ein Wert: verfügbare Variable, eigener Wert (Text mit Platzhaltern) oder nichts. */
function pickValue(f: Form, step: EditorStep, p: Picker): TemplateResult {
  const { store, t } = f;
  const key = `${step.name}|${p.id}`;
  const text = asText(isLiteral(p.value) ? p.value.value : p.value);
  const single = singleVariable(text);
  const choice =
    store.choice(key) === CUSTOM
      ? CUSTOM
      : text.trim() === ''
        ? ''
        : single !== null && p.variables.includes(single)
          ? single
          : CUSTOM;
  const custom = p.custom !== false;
  return f.select({
    id: p.id,
    label: p.label,
    hint: p.hint,
    error: p.error,
    wide: p.wide ?? false,
    value: choice,
    none: t('editor.api.unset'),
    options: [
      ...p.variables.map((v) => ({ value: v, label: token(v) })),
      // Ohne eigene Werte bleibt ein gespeicherter trotzdem sichtbar.
      ...(custom || choice === CUSTOM
        ? [{ value: CUSTOM, label: custom ? t('editor.api.custom') : text }]
        : []),
    ],
    set: (next) => {
      store.setChoice(key, next === CUSTOM ? CUSTOM : undefined);
      if (next !== CUSTOM) {
        p.set(next === '' ? '' : token(next));
      }
    },
    after:
      choice === CUSTOM && custom
        ? html`<input
            id="${p.id}-custom"
            part="input"
            class="mono"
            autocomplete="off"
            aria-label="${p.label}: ${t('editor.api.custom')}"
            placeholder=${t('editor.api.customPlaceholder')}
            ?readonly=${f.readOnly}
            .value=${text}
            @input=${(e: Event) => p.set((e.target as HTMLInputElement).value)}
          />`
        : nothing,
  });
}

/** Startkontext des gewählten Ablaufs (F-39), gespeichert in `config.inputs`. */
export function startWorkflow(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const { definitions } = store.catalogs;
  const target = asText(step.config['workflowId']);
  const inputs = startInputsOf(definitions.find((d) => d.id === target)) ?? [];
  const mapped = workflowInputs(step.config);
  const variables = store.variablesBefore(step);

  /** Zuordnungen zu Feldern, die der neue Ablauf nicht kennt, fallen weg (F-39). */
  const setTarget = (id: string): void => {
    const known = startInputsOf(definitions.find((d) => d.id === id));
    const kept = Object.entries(mapped).filter(
      ([name]) => id !== '' && (known === undefined || known.some((i) => i.name === name)),
    );
    store.updateStep(step.name, (s) => {
      const { workflowId: _, inputs: __, ...config } = s.config;
      return {
        ...s,
        config: {
          ...config,
          ...(id === '' ? {} : { workflowId: id }),
          ...(kept.length > 0 ? { inputs: Object.fromEntries(kept) } : {}),
        },
      };
    });
  };
  const setInput = (name: string, value: string): void => {
    const { [name]: _, ...rest } = mapped;
    const next = value.trim() === '' ? rest : { ...mapped, [name]: value };
    store.setConfig(step, 'inputs', Object.keys(next).length > 0 ? next : undefined);
  };

  return html`${f.select({
    id: 'workflowId',
    label: t('editor.workflow.target'),
    value: target,
    none: t('editor.workflow.none'),
    options: byId(definitions.filter((d) => d.id !== store.model.id)),
    set: setTarget,
  })}
  ${f.check({
    id: 'waitForCompletion',
    label: t('editor.workflow.wait'),
    hint: t('editor.workflow.wait.hint'),
    checked: step.config['waitForCompletion'] === true,
    set: (on) => store.setConfig(step, 'waitForCompletion', on),
  })}
  ${
    target === ''
      ? nothing
      : html`<fieldset class="wide columns" part="group">
          <legend class="field-label" part="field-label">${t('editor.workflow.inputs')}</legend>
          ${f.hint(
            t(inputs.length === 0 ? 'editor.workflow.inputs.none' : 'editor.workflow.inputs.hint'),
          )}
          ${inputs.map(({ name, label, required }) => {
            const inherited = mapped[name] === undefined && variables.includes(name);
            return pickValue(f, step, {
              id: `inputs-${name}`,
              label: required ? `${label} · ${t('editor.workflow.inputs.required')}` : label,
              hint: inherited ? t('editor.workflow.inputs.inherited', { name }) : null,
              error:
                required && mapped[name] === undefined && !inherited
                  ? t('editor.workflow.inputs.missing')
                  : null,
              value: mapped[name],
              variables,
              set: (value) => setInput(name, value),
            });
          })}
        </fieldset>`
  }`;
}

type ArrayMode = 'fixed' | 'each' | 'whole';

/** Schritt «API-Aufruf» (ADR 14): Endpunkt, Parameter, Payload nach Schema, Ergebnis-Variable. */
export function apiCall(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const { endpoints, complete } = store.catalogs;
  const name = asText(step.config['endpoint']);
  const endpoint = store.endpoint(name);
  const variables = store.variablesBefore(step);
  const params = asRecord(step.config['params']);
  const query = Object.entries(asRecord(step.config['query']));
  const payload = asRecord(step.config['payload']);
  const schema = parseSchema(endpoint?.requestSchema);
  const tree = schema === null ? null : schemaTree(schema);
  const missing = new Set(tree === null ? [] : unmappedRequired(tree, payload));
  const unknown = tree === null ? [] : unknownMapped(tree, payload);
  const as = asText(step.config['as']).trim() || 'api';

  const setObject = (key: string, value: Readonly<Record<string, unknown>>): void =>
    store.setConfig(step, key, Object.keys(value).length > 0 ? value : undefined);
  const setPayload = (path: MappingPath, value: unknown): void =>
    setObject('payload', setAt(payload, path, value));
  const setQuery = (rows: readonly (readonly [string, unknown])[]): void =>
    setObject('query', Object.fromEntries(rows));
  const patchQuery = (index: number, key: string, value: unknown): void =>
    setQuery(query.map((row, i) => (i === index ? [key, value] : row)));
  const freeParameter = (): string => {
    let n = query.length + 1;
    while (query.some(([key]) => key === `param${n}`)) {
      n++;
    }
    return `param${n}`;
  };

  /** Wechsel des Endpunkts verwirft Zuordnungen, die zum alten gehörten. */
  const setEndpoint = (value: string): void =>
    store.updateStep(step.name, (s) => {
      const { params: _, payload: __, endpoint: ___, ...config } = s.config;
      return { ...s, config: value === '' ? config : { ...config, endpoint: value } };
    });

  return html`${f.select({
    id: 'endpoint',
    label: t('editor.api.endpoint'),
    hint:
      endpoint === undefined
        ? endpoints.length === 0 && complete
          ? t('editor.api.endpoint.empty')
          : null
        : t('editor.api.endpoint.info', {
            method: endpoint.method,
            path: endpoint.path,
            connection: endpoint.connectionName,
          }),
    error:
      name !== '' && endpoint === undefined && complete
        ? t('editor.api.endpoint.unknown', { name })
        : null,
    value: name,
    none: t('editor.api.endpoint.none'),
    options: endpoints.map((e) => ({ value: e.name, label: `${e.label} (${e.name})` })),
    set: setEndpoint,
  })}
  ${f.text({
    id: 'as',
    label: t('editor.api.as'),
    hint: t('editor.api.asHint', {
      vars: [
        `${as}Status`,
        `${as}Ok`,
        ...(endpoint?.responseFields ?? []).map((x) => `${as}_${x.name}`),
      ]
        .map(token)
        .join(', '),
    }),
    placeholder: 'api',
    mono: true,
    value: asText(step.config['as']),
    set: (value) => store.setConfig(step, 'as', value),
  })}
  ${
    endpoint === undefined
      ? nothing
      : html`${
            (endpoint.pathParams ?? []).length === 0
              ? nothing
              : html`<fieldset class="wide columns" part="group">
                  <legend class="field-label" part="field-label">${t('editor.api.params')}</legend>
                  ${endpoint.pathParams!.map((p) =>
                    pickValue(f, step, {
                      id: `params-${p}`,
                      label: `${p} · ${t('editor.api.required')}`,
                      error: asText(params[p]).trim() === '' ? t('editor.api.missing') : null,
                      value: params[p],
                      variables,
                      set: (value) => {
                        const { [p]: _, ...rest } = params;
                        setObject('params', value.trim() === '' ? rest : { ...params, [p]: value });
                      },
                    }),
                  )}
                </fieldset>`
          }
          <fieldset class="wide" part="group">
            <legend class="field-label" part="field-label">${t('editor.api.query')}</legend>
            ${f.hint(t('editor.api.query.hint'))}
            ${query.map(
              ([key, value], i) =>
                html`<div class="box columns" part="group">
                  ${f.text({
                    id: `query-${i}-name`,
                    label: t('editor.api.query.key'),
                    mono: true,
                    value: key,
                    // Zwei gleiche Namen fielen zu einem zusammen; der zweite Wert ginge verloren.
                    set: (next) =>
                      query.some(([k], x) => x !== i && k === next)
                        ? undefined
                        : patchQuery(i, next, value),
                  })}
                  ${pickValue(f, step, {
                    id: `query-${i}`,
                    label: t('editor.transitions.value'),
                    value,
                    variables,
                    set: (next) => patchQuery(i, key, next),
                  })}
                  ${f.remove(
                    t('editor.api.query.remove'),
                    () => setQuery(query.filter((_, x) => x !== i)),
                    'query-add',
                  )}
                </div>`,
            )}
            ${f.add(
              'query-add',
              t('editor.api.query.add'),
              () => setQuery([...query, [freeParameter(), '']]),
              `query-${query.length}-name`,
            )}
          </fieldset>
          <fieldset class="wide columns" part="group">
            <legend class="field-label" part="field-label">${t('editor.api.payload')}</legend>
            ${
              tree === null
                ? f.hint(t('editor.api.payload.none'))
                : html`${f.hint(t('editor.api.payload.hint'))}
                    ${payloadFields(f, step, {
                      node: tree,
                      path: [],
                      prefix: '',
                      mapping: payload,
                      variables,
                      missing,
                      set: setPayload,
                    })}
                    ${
                      unknown.length === 0
                        ? nothing
                        : f.hint(t('editor.api.unknownFields', { paths: unknown.join(', ') }))
                    }
                    <details class="wide">
                      <summary>${t('editor.api.preview')}</summary>
                      ${f.hint(t('editor.api.preview.hint'))}
                      <pre class="mono" tabindex="0">
${JSON.stringify(previewPayload(tree, payload), null, 2)}</pre>
                    </details>`
            }
          </fieldset>`
  }`;
}

interface Payload {
  readonly node: SchemaNode;
  readonly path: MappingPath;
  /** Punkt-Pfad für die Pflicht-Markierung; `null` in Listen (prüft erst der Durchlauf). */
  readonly prefix: string | null;
  readonly mapping: Mapping;
  readonly variables: readonly string[];
  readonly missing: ReadonlySet<string>;
  readonly set: (path: MappingPath, value: unknown) => void;
}

/** Felder eines Objekts im Schema, rekursiv. */
function payloadFields(f: Form, step: EditorStep, p: Payload): TemplateResult {
  const { t } = f;
  return html`${p.node.properties.map((field) => {
    const path = [...p.path, field.name];
    const id = `payload-${path.join('.')}`;
    const { node } = field;
    const title = node.title ? `${node.title} (${field.name})` : field.name;
    const label = field.required ? `${title} · ${t('editor.api.required')}` : title;
    const error =
      p.prefix !== null && p.missing.has(p.prefix + field.name) ? t('editor.api.missing') : null;
    if (node.type === 'object') {
      return html`<fieldset class="wide columns" part="group" data-payload=${path.join('.')}>
        <legend class="field-label" part="field-label">${label}</legend>
        ${node.description ? f.hint(node.description) : nothing}
        ${payloadFields(f, step, {
          ...p,
          node,
          path,
          prefix: p.prefix === null ? null : `${p.prefix}${field.name}.`,
        })}
      </fieldset>`;
    }
    if (node.type === 'array') {
      return payloadList(f, step, p, { field, path, id, label, error });
    }
    const about = [
      node.type === 'any' ? null : node.type,
      node.format,
      node.enumValues?.map((v) => JSON.stringify(v)).join(' | '),
    ].filter((x) => x);
    return pickValue(f, step, {
      id,
      label,
      error,
      hint: [about.join(' · '), node.description].filter((x) => x).join(' — ') || null,
      value: getAt(p.mapping, path),
      variables: p.variables,
      set: (value) => p.set(path, value),
    });
  })}`;
}

/** Eine Liste: feste Einträge, je Element einer Listen-Variable oder die ganze Variable. */
function payloadList(
  f: Form,
  step: EditorStep,
  p: Payload,
  {
    field,
    path,
    id,
    label,
    error,
  }: {
    readonly field: SchemaField;
    readonly path: MappingPath;
    readonly id: string;
    readonly label: string;
    readonly error: string | null;
  },
): TemplateResult {
  const { store, t } = f;
  const value = getAt(p.mapping, path);
  const item = field.node.items;
  const key = `${step.name}|${id}-mode`;
  const mode: ArrayMode = isEach(value)
    ? 'each'
    : isItems(value)
      ? 'fixed'
      : typeof value === 'string' && value !== ''
        ? 'whole'
        : ((store.choice(key) as ArrayMode | undefined) ?? 'fixed');
  const entries = isItems(value) ? value.items : [];
  const setMode = (next: string): void => {
    store.setChoice(key, next);
    p.set(path, next === 'each' ? { each: '' } : next === 'fixed' ? { items: [{}] } : undefined);
  };
  // Im Element: `item` bzw. `item.<feld>`, dazu die übrigen Variablen.
  const itemVariables = [
    ...(item?.type === 'object' ? item.properties.map((x) => `item.${x.name}`) : ['item']),
    ...p.variables,
  ];

  return html`<fieldset class="wide columns" part="group" data-payload=${path.join('.')}>
    <legend class="field-label" part="field-label">${label}</legend>
    ${f.select({
      id: `${id}-mode`,
      label: t('editor.api.array.mode', { name: field.name }),
      error,
      value: mode,
      options: [
        { value: 'fixed', label: t('editor.api.array.fixed') },
        { value: 'each', label: t('editor.api.array.each') },
        { value: 'whole', label: t('editor.api.array.whole') },
      ],
      set: setMode,
    })}
    ${
      mode === 'each'
        ? html`${pickValue(f, step, {
            id: `${id}-each`,
            label: t('editor.api.array.source'),
            hint: t('editor.api.array.itemHint'),
            value: isEach(value) ? value.each : undefined,
            variables: p.variables,
            custom: false,
            set: (each) => p.set([...path, 'each'], each),
          })}
          ${
            item === null
              ? nothing
              : item.type === 'object'
                ? payloadFields(f, step, {
                    ...p,
                    node: item,
                    path: [...path, 'item'],
                    prefix: null,
                    variables: itemVariables,
                  })
                : pickValue(f, step, {
                    id: `${id}-item`,
                    label: t('editor.api.array.element'),
                    value: getAt(p.mapping, [...path, 'item']),
                    variables: itemVariables,
                    set: (next) => p.set([...path, 'item'], next),
                  })
          }`
        : mode === 'whole'
          ? pickValue(f, step, {
              id,
              label: t('editor.api.array.source'),
              value,
              variables: p.variables,
              custom: false,
              set: (next) => p.set(path, next),
            })
          : html`${entries.map((_, i) => {
              const at = [...path, 'items', i];
              const entry = t('editor.api.array.entry', { n: i + 1 });
              return html`<fieldset class="wide columns" part="group">
                <legend class="field-label" part="field-label">${entry}</legend>
                ${
                  item?.type === 'object'
                    ? payloadFields(f, step, { ...p, node: item, path: at, prefix: null })
                    : pickValue(f, step, {
                        id: `${id}-${i}`,
                        label: entry,
                        value: getAt(p.mapping, at),
                        variables: p.variables,
                        set: (next) => p.set(at, next),
                      })
                }
                ${f.remove(
                  `${t('editor.api.array.remove')}: ${entry}`,
                  () => {
                    const next = entries.filter((_x, x) => x !== i);
                    p.set(path, next.length === 0 ? undefined : { items: next });
                  },
                  `${id}-add`,
                )}
              </fieldset>`;
            })}
            ${f.add(
              `${id}-add`,
              t('editor.api.array.add'),
              () => p.set([...path, 'items'], [...entries, item?.type === 'object' ? {} : '']),
              `${id}-${entries.length}`,
            )}`
    }
  </fieldset>`;
}
