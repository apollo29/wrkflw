import type { Editor } from '@tiptap/core';
import {
  html,
  LitElement,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  svg,
  type TemplateResult,
} from 'lit';
import { live } from 'lit/directives/live.js';
import {
  applyStyles,
  emailifyHtml,
  parseHtml,
  PREVIEW_CSS,
  previewHtml,
} from '../../../workflow-client/src/lib/editor/html/email-extensions';
import {
  createHtmlEditor,
  type HtmlCommand,
  PLACEHOLDER_NAME,
  runHtmlCommand,
  safeHref,
  safeImageSrc,
  setHtml,
} from '../../../workflow-client/src/lib/editor/html/html-document';
import { checkAddresses } from '../../../workflow-client/src/lib/editor/html/email-addresses';
import type { WfMessageParams } from '../../../workflow-client/src/lib/i18n/format-message';
import { baseStyles } from '../styles';
import { htmlFieldStyles } from './styles';

type Bar = 'link' | 'button' | 'image';
interface BarState {
  readonly kind: Bar;
  text: string;
  url: string;
  invalid: boolean;
}
type Active = readonly [string | Record<string, unknown>, Record<string, unknown>?];

interface Tool {
  readonly command: HtmlCommand;
  /** Schlüssel des Textes; ist `icon` oder `glyph` gesetzt, nennt er den Knopf nur. */
  readonly label?: string;
  readonly glyph?: string;
  readonly icon?: string;
  readonly active?: Active;
}

/** Zeichen wie im Angular-Client (viewBox 0 0 16 16). */
const TOOLS: readonly (readonly Tool[])[] = [
  [
    { command: 'bold', label: 'html.bold', glyph: 'B', active: ['bold'] },
    { command: 'italic', label: 'html.italic', glyph: 'I', active: ['italic'] },
    { command: 'underline', label: 'html.underline', glyph: 'U', active: ['underline'] },
    { command: 'strike', label: 'html.strike', glyph: 'S', active: ['strike'] },
  ],
  [
    { command: 'h2', glyph: 'H2', active: ['heading', { level: 2 }] },
    { command: 'h3', glyph: 'H3', active: ['heading', { level: 3 }] },
    { command: 'bulletList', label: 'html.bulletList', active: ['bulletList'] },
    { command: 'orderedList', label: 'html.orderedList', active: ['orderedList'] },
    { command: 'blockquote', label: 'html.quote', active: ['blockquote'] },
  ],
  [
    {
      command: 'left',
      label: 'html.alignLeft',
      icon: 'M2 4h12M2 8h8M2 12h11',
      active: [{ textAlign: 'left' }],
    },
    {
      command: 'center',
      label: 'html.alignCenter',
      icon: 'M2 4h12M4 8h8M3 12h10',
      active: [{ textAlign: 'center' }],
    },
    {
      command: 'right',
      label: 'html.alignRight',
      icon: 'M2 4h12M6 8h8M3 12h11',
      active: [{ textAlign: 'right' }],
    },
  ],
  [
    { command: 'undo', label: 'html.undo', icon: 'M5 3 2 6l3 3M2 6h7.5a4 4 0 0 1 0 8H7' },
    { command: 'redo', label: 'html.redo', icon: 'M11 3l3 3-3 3M14 6H6.5a4 4 0 0 0 0 8H9' },
    {
      command: 'clear',
      label: 'html.clear',
      icon: 'M4 3h9M8.5 3 6 13M3 13h5M11 10l3 3M14 10l-3 3',
    },
  ],
];

const TABLE_TOOLS: readonly Tool[] = [
  { command: 'rowAdd', label: 'html.rowAdd' },
  { command: 'rowDelete', label: 'html.rowDelete' },
  { command: 'colAdd', label: 'html.colAdd' },
  { command: 'colDelete', label: 'html.colDelete' },
  { command: 'headerRow', label: 'html.headerRow' },
  { command: 'tableDelete', label: 'html.tableDelete' },
];

/**
 * HTML-Editor für Vorlagen (9.11), Teil von `<wf-templates>` und `<wf-editor>`. Neuer Inhalt kommt als
 * `wf-html-input` mit dem HTML als `detail`.
 *
 * @internal kein eigenes Element für Hosts
 */
export class WfHtmlField extends LitElement {
  static override readonly styles = [baseStyles, htmlFieldStyles];

  static override readonly properties: PropertyDeclarations = {
    value: { attribute: false },
    label: { attribute: false },
    placeholders: { attribute: false },
    samples: { attribute: false },
    uploadImage: { attribute: false },
    readOnly: { attribute: false },
    t: { attribute: false },
  };

  declare value: string;
  declare label: string;
  declare placeholders: readonly string[];
  /** Beispielwerte der Vorschau. */
  declare samples: Readonly<Record<string, string>>;
  declare uploadImage: ((file: File) => Promise<string>) | null;
  declare readOnly: boolean;
  declare t: (key: string, params?: WfMessageParams) => string;

  #editor: Editor | null = null;
  #bar: BarState | null = null;
  #custom = '';
  #source = false;
  /** Der Quelltext, wie er getippt wurde; `value` ist derselbe mit geprüften Adressen. */
  #typed: { readonly text: string; readonly value: string } | null = null;
  #preview = false;
  #uploadError = false;

  constructor() {
    super();
    this.value = '';
    this.label = '';
    this.placeholders = [];
    this.samples = {};
    this.uploadImage = null;
    this.readOnly = false;
    this.t = (key) => key;
  }

  override connectedCallback(): void {
    super.connectedCallback();
    if (this.hasUpdated) {
      this.#mount();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#unmount();
  }

  protected override firstUpdated(): void {
    this.#mount();
  }

  protected override updated(changed: PropertyValues): void {
    if (changed.has('value') || changed.has('samples')) {
      this.#fillPreview();
    }
  }

  #mount(): void {
    this.#unmount();
    this.#editor = createHtmlEditor({
      element: this.renderRoot.querySelector<HTMLElement>('.content')!,
      html: this.value,
      injectCSS: false,
      attributes: { role: 'textbox', 'aria-multiline': 'true', 'aria-label': this.label },
      onUpdate: (value) => this.#changed(value),
      onSelectionUpdate: () => this.requestUpdate(),
    });
    this.#editor.setEditable(!this.readOnly, false);
    this.requestUpdate();
  }

  #unmount(): void {
    this.#editor?.destroy();
    this.#editor = null;
  }

  #changed(value: string): void {
    this.value = value;
    this.dispatchEvent(new CustomEvent('wf-html-input', { detail: value }));
  }

  #run(command: HtmlCommand): void {
    if (this.#editor !== null) {
      runHtmlCommand(this.#editor, command);
      this.requestUpdate();
    }
  }

  #active([name, attributes]: Active): boolean {
    return typeof name === 'string'
      ? (this.#editor?.isActive(name, attributes) ?? false)
      : (this.#editor?.isActive(name) ?? false);
  }

  // ------------------------------------------------------------ Link, Button, Bild, Platzhalter

  #openBar(kind: Bar): void {
    const closing = this.#bar?.kind === kind;
    if (closing) {
      this.#bar = null;
    } else {
      const href = kind === 'link' ? (this.#editor?.getAttributes('link')['href'] as unknown) : '';
      this.#bar = { kind, text: '', url: typeof href === 'string' ? href : '', invalid: false };
    }
    this.requestUpdate();
    void this.updateComplete.then(() =>
      this.renderRoot
        .querySelector<HTMLElement>(closing ? `[data-bar=${kind}]` : '.bar input')
        ?.focus(),
    );
  }

  #applyBar(): void {
    const bar = this.#bar;
    const editor = this.#editor;
    if (bar === null || editor === null) {
      return;
    }
    const url = bar.kind === 'image' ? safeImageSrc(bar.url) : safeHref(bar.url);
    const label = bar.text.trim();
    if (url === null || (bar.kind === 'button' && label === '')) {
      bar.invalid = true;
      this.requestUpdate();
      return;
    }
    const chain = editor.chain().focus();
    if (bar.kind === 'link') {
      chain.extendMarkRange('link').setLink({ href: url }).run();
    } else if (bar.kind === 'image') {
      chain.setImage({ src: url }).run();
    } else {
      chain.insertContent({ type: 'emailButton', attrs: { label, href: url } }).run();
    }
    this.#bar = null;
    this.requestUpdate();
  }

  #unlink(): void {
    this.#editor?.chain().focus().extendMarkRange('link').unsetLink().run();
    this.#bar = null;
    this.requestUpdate();
  }

  #insertPlaceholder(name: string): void {
    if (PLACEHOLDER_NAME.test(name)) {
      this.#editor?.chain().focus().insertContent(`{{${name}}}`).run();
      this.#custom = '';
      this.requestUpdate();
    }
  }

  async #upload(input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    input.value = '';
    if (!file || this.uploadImage === null) {
      return;
    }
    let src: string | null = null;
    try {
      src = safeImageSrc(await this.uploadImage(file));
    } catch (error) {
      console.error(error);
    }
    this.#uploadError = src === null;
    if (src !== null) {
      this.#editor?.chain().focus().setImage({ src }).run();
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Quelltext und Vorschau

  /** Gespeichert werden kann jederzeit, darum gilt die Prüfung der Adressen schon beim Tippen. */
  #typeSource(text: string): void {
    const value = checkAddresses(text);
    this.#typed = { text, value };
    this.#changed(value);
  }

  #toggleSource(): void {
    this.#source = !this.#source;
    this.#typed = null;
    const editor = this.#editor;
    if (!this.#source && editor !== null) {
      const before = emailifyHtml(editor.getHTML());
      if (this.value !== before) {
        setHtml(editor, this.value);
        this.#changed(emailifyHtml(editor.getHTML()));
      }
    }
    this.requestUpdate();
  }

  /**
   * Füllt den Rahmen der Vorschau. Ohne `allow-scripts` läuft darin nichts. Stile gehen über das
   * CSSOM, weil der Rahmen die Content-Security-Policy der Seite erbt.
   */
  #fillPreview(): void {
    const frame = this.renderRoot.querySelector('iframe');
    const doc = frame?.contentDocument;
    const view = frame?.contentWindow as (Window & typeof globalThis) | null | undefined;
    if (!frame || !doc?.body || !view) {
      return;
    }
    const sheet = new view.CSSStyleSheet();
    sheet.replaceSync(PREVIEW_CSS);
    doc.adoptedStyleSheets = [sheet];
    const content = previewHtml(this.value, this.samples, (name) =>
      this.t('html.sample', { name }),
    );
    doc.body.replaceChildren(...parseHtml(content).childNodes);
    applyStyles(doc.body);
    frame.style.height = `${doc.documentElement.scrollHeight + 2}px`;
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const inTable = this.#active(['table']);
    return html`<div class="editor" part="editor">
        <div class="toolbar" part="toolbar" role="group" aria-label=${this.t('html.toolbar')}>
          ${
            this.#source || this.readOnly
              ? nothing
              : html`${TOOLS.map(
                  (group) => html`<div class="group">${group.map((t) => this.#tool(t))}</div>`,
                )}
                ${this.#renderPlaceholders()} ${this.#renderInsert(inTable)}`
          }
          <div class="group">
            ${this.#toggle('html.source', 'source', this.#source, () => this.#toggleSource())}
            ${this.#toggle('html.preview', 'preview', this.#preview, () => {
              this.#preview = !this.#preview;
              this.requestUpdate();
            })}
          </div>
          ${
            inTable && !this.#source && !this.readOnly
              ? html`<div class="group" role="group" aria-label=${this.t('html.table')} data-table>
                  ${TABLE_TOOLS.map((t) => this.#tool(t))}
                </div>`
              : nothing
          }
        </div>
        ${this.#bar === null || this.#source ? nothing : this.#renderBar(this.#bar)}
        ${
          this.#uploadError
            ? html`<p class="bar error" part="error" role="alert">${this.t('error.unknown')}</p>`
            : nothing
        }
        <div class="content" part="content" ?hidden=${this.#source}></div>
        ${
          this.#source
            ? html`<textarea
                class="source"
                part="input source"
                spellcheck="false"
                ?readonly=${this.readOnly}
                aria-label=${this.t('html.source')}
                .value=${live(this.#typed?.value === this.value ? this.#typed.text : this.value)}
                @input=${(e: Event) => this.#typeSource((e.target as HTMLTextAreaElement).value)}
                @change=${() => {
                  this.#typed = null;
                  this.requestUpdate();
                }}
              ></textarea>`
            : nothing
        }
      </div>
      ${
        this.#preview
          ? html`<div class="preview" part="preview">
              <span class="label" part="label">${this.t('html.previewTitle')}</span>
              <iframe
                sandbox="allow-same-origin"
                srcdoc="<!doctype html>"
                title=${this.t('html.previewTitle')}
                @load=${() => this.#fillPreview()}
              ></iframe>
            </div>`
          : nothing
      }`;
  }

  #tool({ command, label, glyph, icon, active }: Tool): TemplateResult {
    const text = label === undefined ? undefined : this.t(label);
    return html`<button
      type="button"
      part="button"
      class=${glyph === undefined ? nothing : command}
      data-command=${command}
      aria-label=${text !== undefined && (glyph ?? icon) !== undefined ? text : nothing}
      title=${text !== undefined && (glyph ?? icon) !== undefined ? text : nothing}
      aria-pressed=${active === undefined ? nothing : String(this.#active(active))}
      @click=${() => this.#run(command)}
    >
      ${
        icon === undefined
          ? (glyph ?? text)
          : html`<svg viewBox="0 0 16 16" aria-hidden="true">${svg`<path d=${icon} />`}</svg>`
      }
    </button>`;
  }

  #toggle(label: string, name: string, on: boolean, click: () => void): TemplateResult {
    return html`<button
      type="button"
      part="button"
      data-toggle=${name}
      aria-pressed=${String(on)}
      @click=${click}
    >
      ${this.t(label)}
    </button>`;
  }

  #renderPlaceholders(): TemplateResult {
    const valid = PLACEHOLDER_NAME.test(this.#custom.trim());
    return html`<div class="group">
      <select
        part="input"
        aria-label=${this.t('html.placeholder')}
        @change=${(e: Event) => {
          const select = e.target as HTMLSelectElement;
          const name = select.value;
          select.value = '';
          this.#insertPlaceholder(name);
        }}
      >
        <option value="">${this.t('html.placeholder.choose')}</option>
        ${this.placeholders.map((p) => html`<option value=${p}>${p}</option>`)}
      </select>
      <input
        part="input"
        data-custom
        aria-label=${this.t('html.placeholder.custom')}
        placeholder=${this.t('html.placeholder.custom')}
        .value=${live(this.#custom)}
        @input=${(e: Event) => {
          this.#custom = (e.target as HTMLInputElement).value;
          this.requestUpdate();
        }}
        @keydown=${(e: KeyboardEvent) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            this.#insertPlaceholder(this.#custom.trim());
          }
        }}
      />
      <button
        type="button"
        part="button"
        ?disabled=${!valid}
        @click=${() => this.#insertPlaceholder(this.#custom.trim())}
      >
        ${this.t('html.placeholder.insert')}
      </button>
    </div>`;
  }

  #renderInsert(inTable: boolean): TemplateResult {
    const bar = (kind: Bar, label: string): TemplateResult =>
      html`<button
        type="button"
        part="button"
        data-bar=${kind}
        aria-expanded=${String(this.#bar?.kind === kind)}
        @click=${() => this.#openBar(kind)}
      >
        ${this.t(label)}
      </button>`;
    return html`<div class="group">
      ${bar('link', 'html.link')}
      ${
        this.uploadImage === null
          ? nothing
          : html`<button
                type="button"
                part="button"
                @click=${() =>
                  this.renderRoot.querySelector<HTMLInputElement>('input[type=file]')?.click()}
              >
                ${this.t('html.image')}
              </button>
              <input
                type="file"
                accept="image/*"
                hidden
                @change=${(e: Event) => void this.#upload(e.target as HTMLInputElement)}
              />`
      }
      ${bar('image', 'html.imageUrl')} ${bar('button', 'html.button')}
      ${this.#tool({ command: 'rule', label: 'html.rule' })}
      ${this.#tool({ command: 'columns', label: 'html.columns' })}
      ${inTable ? nothing : this.#tool({ command: 'table', label: 'html.table' })}
    </div>`;
  }

  #renderBar(bar: BarState): TemplateResult {
    const field = (key: 'text' | 'url', label: string): TemplateResult =>
      html`<div class="field">
        <label for=${`bar-${key}`}>${this.t(label)}</label>
        <input
          id=${`bar-${key}`}
          part="input"
          aria-invalid=${bar.invalid ? 'true' : nothing}
          aria-describedby=${bar.invalid ? 'bar-error' : nothing}
          .value=${live(bar[key])}
          @input=${(e: Event) => {
            bar[key] = (e.target as HTMLInputElement).value;
          }}
        />
      </div>`;
    return html`<form
      class="bar"
      part="bar"
      novalidate
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        this.#applyBar();
      }}
    >
      ${bar.kind === 'button' ? field('text', 'html.text') : nothing} ${field('url', 'html.url')}
      <button type="submit" class="primary" part="button button-primary">
        ${this.t('html.apply')}
      </button>
      ${
        bar.kind === 'link' && this.#active(['link'])
          ? html`<button type="button" part="button" @click=${() => this.#unlink()}>
              ${this.t('html.unlink')}
            </button>`
          : nothing
      }
      <button type="button" part="button" @click=${() => this.#openBar(bar.kind)}>
        ${this.t('action.close')}
      </button>
      ${
        bar.invalid
          ? html`<p id="bar-error" class="error" part="error" role="alert">
              ${this.t('html.urlInvalid')}
            </p>`
          : nothing
      }
    </form>`;
  }
}
