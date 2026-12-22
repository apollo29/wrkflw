import { html, nothing, type TemplateResult } from 'lit';
import {
  assistantCondition,
  compileCondition,
  type ConditionOp,
  type EditorStep,
  type EditorTransition,
} from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import { type Form, type Html, moved } from './form';

const OPS: readonly ConditionOp[] = ['==', '!=', '>', '<', '>=', '<='];

/** Übergänge eines Schritts (9.8, E-26 bis E-29). */
export function renderTransitions(f: Form, step: EditorStep): TemplateResult {
  const { store, t } = f;
  const interactive = step.type === 'interactive';
  // Nur mit einem Pflichtfeld ergibt «ohne Pflichtprüfung» Sinn (ADR 15).
  const hasRequired = step.fields.some((x) => x.required === true && x.type !== 'display');
  const names = store.model.steps.map((s) => s.name);

  const change = (update: (list: readonly EditorTransition[]) => EditorTransition[]): void =>
    store.updateStep(step.name, (s) => ({ ...s, transitions: update(s.transitions) }));
  const patch = (index: number, value: Partial<EditorTransition>): void =>
    change((list) => list.map((x, i) => (i === index ? { ...x, ...value } : x)));

  const add = (): void =>
    change((list) => [
      ...list,
      {
        to: names.find((n) => n !== step.name) ?? '',
        event: interactive ? 'submit' : null,
        mode: 'else',
        condition: { field: '', op: '==', value: '' },
        raw: 'true',
        label: '',
      },
    ]);

  /**
   * Assistent und «Erweitert» führen ihre Bedingung getrennt, gespeichert wird die offene Seite.
   * Der Wechsel nimmt sie mit, aber nur, was verlustfrei hinüberpasst: Ein leerer Assistent sagt
   * nichts über den Ausdruck und überschriebe ihn mit `true`.
   */
  const setMode = (index: number, x: EditorTransition, mode: string): void => {
    if (mode === 'raw') {
      const filled = x.condition.field.trim() !== '';
      patch(index, { mode, raw: filled ? compileCondition(x.condition) : x.raw });
    } else {
      patch(index, { mode: 'assistant', condition: assistantCondition(x.raw) });
    }
  };

  const condition = (x: EditorTransition, i: number): Html => {
    if (x.mode === 'else') {
      return f.readOnly
        ? f.hint(t('editor.transitions.unconditional'))
        : html`<div class="actions wide" part="actions">
            <button
              type="button"
              part="button"
              data-condition
              @click=${() => {
                patch(i, { mode: 'assistant' });
                f.focus(`#t${i}-field`);
              }}
            >
              ${t('editor.transitions.addCondition')}
            </button>
          </div>`;
    }
    const mode = f.select({
      id: `t${i}-mode`,
      label: t('editor.transitions.mode'),
      value: x.mode,
      options: [
        { value: 'assistant', label: t('editor.transitions.mode.assistant') },
        { value: 'raw', label: t('editor.transitions.mode.raw') },
      ],
      set: (value) => setMode(i, x, value),
    });
    if (x.mode === 'raw') {
      return html`${mode}
      ${f.text({
        id: `t${i}-raw`,
        label: t('editor.transitions.expression'),
        value: x.raw,
        mono: true,
        placeholder: "context['x'] == 'y'",
        set: (raw) => patch(i, { raw }),
      })}`;
    }
    const set = (value: Partial<EditorTransition['condition']>): void =>
      patch(i, { condition: { ...x.condition, ...value } });
    return html`${mode}
      ${f.text({
        id: `t${i}-field`,
        label: t('editor.transitions.field'),
        value: x.condition.field,
        mono: true,
        list: 'variables',
        set: (field) => set({ field }),
      })}
      ${f.select({
        id: `t${i}-op`,
        label: t('editor.transitions.op'),
        value: x.condition.op,
        options: OPS.map((op) => ({ value: op, label: t(`editor.transitions.op.${op}`) })),
        set: (op) => set({ op: op as ConditionOp }),
      })}
      ${f.text({
        id: `t${i}-value`,
        label: t('editor.transitions.value'),
        hint: t('editor.transitions.valueHint'),
        value: x.condition.value,
        set: (value) => set({ value }),
      })}
      <p class="hint wide" part="hint">
        ${t('editor.transitions.expression')}:
        <output class="mono" data-expression>${compileCondition(x.condition)}</output>
      </p>`;
  };

  // Ein Knopf je Ereignis; die erste Beschriftung gilt (E-29).
  const buttons = new Map<string, string>();
  for (const x of interactive ? step.transitions : []) {
    const event = (x.event ?? '').trim();
    if (event !== '' && !buttons.has(event)) {
      buttons.set(event, x.label.trim() || event);
    }
  }

  return html`<section class="block" aria-labelledby="transitions-title">
    <h4 id="transitions-title" part="subtitle">
      ${t(interactive ? 'editor.transitions.titleInteractive' : 'editor.transitions.title')}
    </h4>
    ${f.hint(
      t(
        step.transitions.length === 0
          ? 'editor.transitions.empty'
          : interactive
            ? 'editor.transitions.hintInteractive'
            : 'editor.transitions.hint',
      ),
    )}
    <datalist id="variables">
      ${store.variables.map((v) => html`<option value=${v.name}></option>`)}
    </datalist>
    ${step.transitions.map(
      (x, i) =>
        html`<div
          class="box columns"
          part="group"
          role="group"
          aria-label=${t('editor.transitions.id', { n: i + 1 })}
          data-transition=${x.mode}
        >
          ${
            interactive
              ? html`${f.text({
                  id: `t${i}-event`,
                  label: t('editor.transitions.event'),
                  value: x.event ?? '',
                  mono: true,
                  placeholder: 'submit',
                  set: (event) => patch(i, { event: event === '' ? null : event }),
                })}
                ${f.text({
                  id: `t${i}-label`,
                  label: t('editor.transitions.button'),
                  value: x.label,
                  set: (label) => patch(i, { label }),
                })}
                ${
                  hasRequired
                    ? f.check({
                        id: `t${i}-skip`,
                        label: t('editor.transitions.skipRequired'),
                        hint: t('editor.transitions.skipRequired.title'),
                        checked: x.skipRequired === true,
                        wide: true,
                        set: (on) => patch(i, { skipRequired: on || undefined }),
                      })
                    : nothing
                }`
              : nothing
          }
          ${condition(x, i)}
          <div class="head wide">
            ${f.select({
              id: `t${i}-to`,
              label: t(
                x.mode === 'else' ? 'editor.transitions.elseGoto' : 'editor.transitions.goto',
              ),
              error: names.includes(x.to) ? null : t('validation.target_unknown'),
              value: x.to,
              options: names.map((n) => ({ value: n, label: n })),
              ...(x.to === '' ? { none: t('editor.transitions.target.none') } : {}),
              set: (to) => patch(i, { to }),
            })}
            <div class="tools">
              ${f.order(
                (n) => `t${n}`,
                i,
                step.transitions.length,
                t('editor.order.transition', { n: i + 1 }),
                (to) => change((list) => moved(list, i, to)),
              )}
              ${f.remove(
                t('editor.transitions.remove'),
                () => change((list) => list.filter((_, n) => n !== i)),
                'transition-add',
              )}
            </div>
          </div>
        </div>`,
    )}
    ${f.add(
      'transition-add',
      t('editor.transitions.add'),
      add,
      `t${step.transitions.length}-${interactive ? 'event' : 'to'}`,
    )}
    ${
      buttons.size === 0
        ? nothing
        : html`<p class="hint" part="hint" data-buttons>
            ${t('editor.transitions.preview')}
            ${[...buttons.values()].map((b) => html` <span class="pill">${b}</span>`)}
          </p>`
    }
  </section>`;
}
