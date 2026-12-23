import { html, nothing, svg, type TemplateResult } from 'lit';
import type { FlowSection } from '../../../workflow-client/src/lib/editor/model/flow';
import {
  forkPaths,
  laneGeometry,
  mergePaths,
} from '../../../workflow-client/src/lib/editor/model/flow-geometry';
import type { Form } from './form';
import { kindIcon } from './icons';
import { kindOf } from './store';

const ARROW = html`<svg class="arrow" viewBox="0 0 22 10" aria-hidden="true">
  <path d="M1 5h18M15 1.5 19 5l-4 3.5" />
</svg>`;

/**
 * Ablauf-Vorschau (9.5): Kacheln in Reihen, Verzweigungen mit Spuren und Zusammenführung. Breite
 * Bilder scrollen in ihrem Rahmen (E-18).
 */
export function renderFlow(f: Form, collapsed: boolean, toggle: () => void): TemplateResult {
  const { store, t } = f;
  const kinds = new Map(store.model.steps.map((s) => [s.name, kindOf(s)]));
  const invalid = new Set(store.errors.map((e) => e.step));

  const tile = (name: string): TemplateResult => {
    const kind = kinds.get(name) ?? 'automatic';
    return html`<button
      type="button"
      class="tile ${invalid.has(name) ? 'invalid' : ''}"
      part="tile"
      data-kind=${kind}
      aria-pressed=${String(store.selected === name)}
      @click=${() => store.select(name)}
    >
      ${kindIcon(kind)}${name}
      ${invalid.has(name) ? html`<span class="sr-only">(${t('editor.step.issues')})</span>` : nothing}
    </button>`;
  };
  const chain = (names: readonly string[], lead = false): TemplateResult[] =>
    names.map((name, i) => html`${lead || i > 0 ? ARROW : nothing}${tile(name)}`);
  const bundle = (height: number, paths: readonly string[]): TemplateResult =>
    html`<svg class="bundle" height=${height} viewBox="0 0 56 ${height}" aria-hidden="true">
      ${paths.map((d) => svg`<path d=${d} />`)}
    </svg>`;

  const fork = (s: Extract<FlowSection, { kind: 'fork' }>): TemplateResult => {
    const { height } = laneGeometry(s.lanes.length);
    // Neben dem Weg nach einer Ablehnung heisst der einzige andere «Freigegeben», nicht «Sonst».
    const approved =
      s.lanes.some((l) => l.rejection) && s.lanes.filter((l) => !l.rejection).length === 1;
    return html`<div class="fork" data-fork>
      ${s.prev === null ? nothing : html`${tile(s.prev)}${ARROW}`} ${tile(s.from)}
      ${bundle(height, forkPaths(s.lanes.length))}
      <div>
        ${s.lanes.map(
          ({ label, rejection, steps }) =>
            html`<div class="lane" data-lane>
              ${
                rejection
                  ? html`<span class="condition button">${t('editor.flow.rejected')}</span>`
                  : nothing
              }
              ${
                rejection && label.kind === 'else'
                  ? nothing
                  : html`<span class="condition ${label.kind}"
                      >${
                        label.kind === 'condition'
                          ? label.text
                          : label.kind === 'button'
                            ? t('editor.flow.button', { label: label.text })
                            : t(approved ? 'editor.flow.approved' : 'editor.flow.else')
                      }</span
                    >`
              }
              ${chain(steps, true)}
              ${s.merge === null ? nothing : html`<span class="fill" aria-hidden="true"></span>`}
            </div>`,
        )}
      </div>
      ${
        s.merge === null
          ? nothing
          : html`<span class="sr-only">${t('editor.flow.merge')}</span>
              ${bundle(height, mergePaths(s.lanes.length))} ${tile(s.merge)} ${chain(s.tail, true)}
              ${s.continues ? html`<span aria-hidden="true">…</span>` : nothing}`
      }
    </div>`;
  };

  return html`<section class="block" part="flow" aria-labelledby="flow-title">
    <div class="head">
      <h3 id="flow-title" part="subtitle">${t('editor.flow.title')}</h3>
      <button
        type="button"
        part="button"
        aria-expanded=${String(!collapsed)}
        aria-label="${t('editor.flow.label')}: ${t(
          collapsed ? 'editor.flow.expand' : 'editor.flow.collapse',
        )}"
        @click=${toggle}
      >
        ${t(collapsed ? 'editor.flow.expand' : 'editor.flow.collapse')}
      </button>
    </div>
    ${
      collapsed
        ? nothing
        : store.sections.length === 0
          ? f.hint(t('editor.flow.empty'))
          : html`<div class="frame" part="flow-frame">
              ${store.sections.map((s, i) =>
                s.kind === 'chain'
                  ? html`<div class="chain">${chain(s.steps, i > 0)}</div>`
                  : s.kind === 'fork'
                    ? fork(s)
                    : html`<div class="chain unreachable">
                        <span class="hint" part="hint">${t('editor.flow.unreachable')}</span>
                        ${s.steps.map(tile)}
                      </div>`,
              )}
            </div>`
    }
  </section>`;
}
