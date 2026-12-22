import { html, nothing, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type { EditorInput } from '../../../workflow-client/src/lib/editor/model/definition-mapping';
import type { Form } from './form';
import { token } from './form';
import { kindOf } from './store';

/** Seitenspalte (9.6): Schritte, Start-Schritt, Startkontext, Kontext-Variablen. */
export function renderSide(f: Form): TemplateResult {
  const { store, t } = f;
  const { model } = store;
  const unreachable = new Set(store.unreachable);

  const step = (name: string): TemplateResult => {
    const kind = kindOf(model.steps.find((s) => s.name === name)!);
    const reasons = store.errors.filter((e) => e.step === name).map((e) => e.message);
    const about = [
      t(`step.kind.${kind}`) + (name === model.startStep ? ` · ${t('editor.steps.start')}` : ''),
      ...(unreachable.has(name) ? [t('editor.steps.unreachable')] : []),
    ];
    return html`<li part="item" data-step=${name}>
      <div class="step" data-kind=${kind}>
        <button
          type="button"
          class="link open"
          part="link"
          aria-current=${store.selected === name ? 'true' : nothing}
          @click=${() => store.select(name)}
        >
          <span class="dot" aria-hidden="true"></span>${name}
        </button>
        ${f.remove(t('editor.steps.delete', { name }), () => store.remove(name), 'steps-title')}
      </div>
      <span class="hint" part="hint">${about.join(' · ')}</span>
      ${reasons.map((r) => html`<span class="error" part="error">${r}</span>`)}
    </li>`;
  };

  const setInput = (index: number, change: Partial<EditorInput>): void =>
    store.update((m) => ({
      ...m,
      inputs: m.inputs.map((input, i) => (i === index ? { ...input, ...change } : input)),
    }));

  return html`<section class="block" aria-labelledby="steps-title">
      <h3 id="steps-title" part="subtitle" tabindex="-1">${t('editor.steps.title')}</h3>
      ${
        model.steps.length === 0
          ? f.hint(t('editor.flow.empty'))
          : html`<ul part="list">
                ${repeat(store.order, (name) => name, step)}
              </ul>
              ${f.select({
                id: 'start-step',
                label: t('editor.startStep'),
                value: model.startStep,
                options: model.steps.map((s) => ({ value: s.name, label: s.name })),
                set: (startStep) => store.update((m) => ({ ...m, startStep })),
              })}`
      }
    </section>
    <section class="block" aria-labelledby="inputs-title">
      <h3 id="inputs-title" part="subtitle">${t('editor.inputs.title')}</h3>
      ${model.inputs.length === 0 ? f.hint(t('editor.inputs.empty')) : nothing}
      ${model.inputs.map(
        (input, i) =>
          html`<div class="box" part="group" data-input=${i}>
            ${f.text({
              id: `input-${i}-name`,
              label: t('editor.inputs.name'),
              value: input.name,
              mono: true,
              set: (name) => setInput(i, { name }),
            })}
            ${f.text({
              id: `input-${i}-label`,
              label: t('editor.inputs.label'),
              value: input.label,
              set: (label) => setInput(i, { label }),
            })}
            ${f.text({
              id: `input-${i}-example`,
              label: t('editor.inputs.example'),
              value: input.beispiel,
              set: (beispiel) => setInput(i, { beispiel }),
            })}
            <div class="head">
              ${f.check({
                id: `input-${i}-required`,
                label: t('editor.inputs.required'),
                checked: input.required,
                set: (required) => setInput(i, { required }),
              })}
              ${f.remove(
                t('editor.inputs.remove', { name: input.name }),
                () => store.update((m) => ({ ...m, inputs: m.inputs.filter((_, x) => x !== i) })),
                'input-add',
              )}
            </div>
          </div>`,
      )}
      ${f.add(
        'input-add',
        t('editor.inputs.add'),
        () =>
          // Neue Angaben sind Pflicht (9.6).
          store.update((m) => ({
            ...m,
            inputs: [...m.inputs, { name: '', label: '', required: true, beispiel: '' }],
          })),
        `input-${model.inputs.length}-name`,
      )}
    </section>
    <section class="block" aria-labelledby="vars-title">
      <h3 id="vars-title" part="subtitle">${t('editor.vars.title')}</h3>
      ${
        store.variables.length === 0
          ? f.hint(t('editor.vars.empty'))
          : html`<ul class="vars" part="variables">
              ${store.variables.map(
                (v) =>
                  html`<li>
                    <span class="mono">${token(v.name)}</span>
                    <span class="hint" part="hint"
                      >${t(
                        `editor.vars.origin.${v.origin.kind}`,
                        v.origin.kind === 'input' ? {} : { step: v.origin.step },
                      )}</span
                    >
                  </li>`,
              )}
            </ul>`
      }
    </section>`;
}
