import { html, nothing, svg, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import type { WfMessageParams } from '../../../workflow-client/src/lib/i18n/format-message';

export type Translate = (key: string, params?: WfMessageParams) => string;

export type Html = TemplateResult | typeof nothing;

export interface Option {
  readonly value: string;
  readonly label: string;
}

interface Control {
  /** Eindeutig im Element; zugleich die Marke für Tests. */
  readonly id: string;
  readonly label: string;
  readonly hint?: string | null | undefined;
  readonly error?: string | null | undefined;
  /** Über die ganze Breite. */
  readonly wide?: boolean;
}

interface TextControl extends Control {
  readonly value: string;
  readonly set: (value: string) => void;
  readonly mono?: boolean;
  /** `password`: Der Browser soll weder ausfüllen noch speichern. */
  readonly type?: 'number' | 'date' | 'password';
  readonly inputMode?: 'url';
  readonly rows?: number;
  readonly min?: number;
  readonly max?: number;
  readonly placeholder?: string;
  readonly list?: string;
  readonly maxLength?: number;
  /** Nur dieses Feld; sonst gilt {@link Fields.readOnly}. */
  readonly readOnly?: boolean;
}

interface SelectControl extends Control {
  readonly value: string;
  readonly options: readonly Option[];
  readonly set: (value: string) => void;
  /** Text der leeren Auswahl; ohne ihn gibt es keine. */
  readonly none?: string;
  readonly disabled?: boolean;
  readonly after?: Html;
}

/** Bedienelemente der Formulare, alle mit sichtbarer Beschriftung. */
export class Fields {
  constructor(
    readonly t: Translate,
    /** Nach einer Handlung: Fokus auf den ersten Treffer. */
    readonly focus: (...selectors: readonly string[]) => void,
  ) {}

  get readOnly(): boolean {
    return false;
  }

  text(c: TextControl): TemplateResult {
    return this.#field(
      c,
      html`<input
        id=${c.id}
        part="input"
        class=${c.mono ? 'mono' : nothing}
        type=${c.type ?? 'text'}
        min=${c.min ?? nothing}
        max=${c.max ?? nothing}
        list=${c.list ?? nothing}
        maxlength=${c.maxLength ?? nothing}
        placeholder=${c.placeholder ?? nothing}
        inputmode=${c.inputMode ?? nothing}
        autocomplete=${c.type === 'password' ? 'new-password' : 'off'}
        ?readonly=${this.readOnly || c.readOnly}
        aria-invalid=${c.error ? 'true' : nothing}
        aria-describedby=${describedBy(c)}
        .value=${live(c.value)}
        @input=${(e: Event) => c.set((e.target as HTMLInputElement).value)}
      />`,
    );
  }

  area(c: TextControl): TemplateResult {
    return this.#field(
      c,
      html`<textarea
        id=${c.id}
        part="input"
        class=${c.mono ? 'mono' : nothing}
        maxlength=${c.maxLength ?? nothing}
        rows=${c.rows ?? nothing}
        spellcheck=${c.mono ? 'false' : nothing}
        ?readonly=${this.readOnly}
        aria-invalid=${c.error ? 'true' : nothing}
        aria-describedby=${describedBy(c)}
        .value=${live(c.value)}
        @input=${(e: Event) => c.set((e.target as HTMLTextAreaElement).value)}
      ></textarea>`,
    );
  }

  /** Ein gespeicherter Wert, den die Liste nicht kennt, bleibt als Auswahl stehen. */
  select(c: SelectControl): TemplateResult {
    const known = c.value === '' || c.options.some((o) => o.value === c.value);
    return this.#field(
      c,
      html`<select
          id=${c.id}
          part="input"
          data-value=${c.value}
          ?disabled=${this.readOnly || c.disabled}
          aria-invalid=${c.error ? 'true' : nothing}
          aria-describedby=${describedBy(c)}
          @change=${(e: Event) => c.set((e.target as HTMLSelectElement).value)}
        >
          ${c.none === undefined ? nothing : html`<option value="">${c.none}</option>`}
          ${c.options.map((o) => html`<option value=${o.value}>${o.label}</option>`)}
          ${known ? nothing : html`<option value=${c.value}>${c.value}</option>`}
        </select>
        ${c.after ?? nothing}`,
    );
  }

  check(
    c: Control & {
      checked: boolean;
      set: (on: boolean) => void;
      role?: 'switch';
      disabled?: boolean;
    },
  ): TemplateResult {
    return html`<div class="field ${c.wide ? 'wide' : ''}" part="field">
      <label class="check">
        <input
          id=${c.id}
          type="checkbox"
          role=${c.role ?? nothing}
          part="checkbox"
          ?disabled=${this.readOnly || c.disabled}
          aria-describedby=${describedBy(c)}
          .checked=${live(c.checked)}
          @change=${(e: Event) => c.set((e.target as HTMLInputElement).checked)}
        />
        ${c.label}
      </label>
      ${this.#below(c)}
    </div>`;
  }

  hint(text: string): TemplateResult {
    return html`<p class="hint wide" part="hint">${text}</p>`;
  }

  /** Knopf, der etwas anlegt; `then` bekommt danach den Fokus. Schreibgeschützt gibt es ihn nicht. */
  add(id: string, label: string, click: () => void, then: string): Html {
    return this.readOnly
      ? nothing
      : html`<button
          type="button"
          class="add"
          part="button"
          id=${id}
          @click=${() => {
            click();
            this.focus(byIdSelector(then), byIdSelector(id));
          }}
        >
          ${label}
        </button>`;
  }

  /** Zwei Knöpfe, die den Eintrag `index` in seiner Liste verschieben; der Fokus wandert mit. */
  order(
    id: (index: number) => string,
    index: number,
    count: number,
    name: string,
    move: (to: number) => void,
  ): Html {
    const button = (direction: 'up' | 'down', to: number): TemplateResult => {
      const label = this.t(`editor.order.${direction}`, { name });
      const other = direction === 'up' ? 'down' : 'up';
      return html`<button
        type="button"
        class="order"
        part="button button-order"
        id="${id(index)}-${direction}"
        aria-label=${label}
        title=${label}
        ?disabled=${to < 0 || to >= count}
        @click=${() => {
          move(to);
          // Am Rand ist derselbe Knopf gesperrt und nimmt keinen Fokus.
          this.focus(
            `${byIdSelector(`${id(to)}-${direction}`)}:not([disabled])`,
            byIdSelector(`${id(to)}-${other}`),
          );
        }}
      >
        <svg viewBox="0 0 16 16" aria-hidden="true">
          ${svg`<path d=${direction === 'up' ? 'M3 10l5-5 5 5' : 'M3 6l5 5 5-5'} />`}
        </svg>
      </button>`;
    };
    return this.readOnly || count < 2
      ? nothing
      : html`${button('up', index - 1)} ${button('down', index + 1)}`;
  }

  /**
   * Knopf mit ×; `label` nennt, was er entfernt, `then` bekommt danach den Fokus. `locked`: warum es
   * nicht geht.
   */
  remove(label: string, click: () => void, then: string, locked: string | null = null): Html {
    return this.readOnly
      ? nothing
      : html`<button
          type="button"
          class="remove"
          part="button button-remove"
          aria-label=${label}
          title=${locked ?? label}
          ?data-locked=${locked !== null}
          aria-disabled=${locked === null ? nothing : 'true'}
          @click=${() => {
            if (locked !== null) {
              return;
            }
            click();
            this.focus(byIdSelector(then));
          }}
        >
          <svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d="M4 4l8 8M12 4l-8 8" />`}</svg>
        </button>`;
  }

  #field(c: Control, control: TemplateResult): TemplateResult {
    return html`<div class="field ${c.wide ? 'wide' : ''}" part="field">
      <label class="field-label" part="field-label" for=${c.id}>${c.label}</label>
      ${control} ${this.#below(c)}
    </div>`;
  }

  #below(c: Control): TemplateResult {
    return html`${
      c.error
        ? html`<span id="${c.id}-error" class="error" part="error">${c.error}</span>`
        : nothing
    }
    ${c.hint ? html`<span id="${c.id}-hint" class="hint" part="hint">${c.hint}</span>` : nothing}`;
  }
}

/** IDs enthalten Schlüssel aus Definitionen, also auch Punkte und Klammern. */
const byIdSelector = (id: string): string => `[id="${CSS.escape(id)}"]`;

/** Verschiebt einen Eintrag; die Liste selbst bleibt, wie sie ist. */
export function moved<T>(list: readonly T[], from: number, to: number): T[] {
  const next = [...list];
  next.splice(to, 0, ...next.splice(from, 1));
  return next;
}

function describedBy(c: Control): string | typeof nothing {
  return (
    [c.error ? `${c.id}-error` : '', c.hint ? `${c.id}-hint` : ''].filter((x) => x).join(' ') ||
    nothing
  );
}

/**
 * Lit setzt die Auswahl vor ihren Einträgen; ändern sich beide zusammen, etwa beim Umbenennen,
 * ginge sie verloren. Deshalb nach jedem Zeichnen.
 */
export function syncSelects(root: ParentNode): void {
  for (const select of root.querySelectorAll<HTMLSelectElement>('select[data-value]')) {
    const value = select.dataset['value']!;
    if (select.value !== value) {
      select.value = value;
    }
  }
}
