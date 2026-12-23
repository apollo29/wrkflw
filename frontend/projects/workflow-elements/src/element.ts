import {
  html,
  LitElement,
  nothing,
  type PropertyDeclarations,
  type PropertyValues,
  type TemplateResult,
} from 'lit';
import {
  formatMessage,
  type WfMessageParams,
} from '../../workflow-client/src/lib/i18n/format-message';
import { fetchApi, type WfApiError, type WfElementsApi } from './api';
import { onConfigChange, sharedConfig, type WfElementsConfig } from './config';
import { MESSAGES_ELEMENTS_DE } from './messages.de';

/**
 * Gemeinsames aller Elemente (ADR 19): Einstellungen der Seite und des Elements, Texte und der
 * Lebenszyklus. {@link start} läuft beim Einhängen und bei neuen Angaben, {@link stop} beim
 * Trennen; beide mehrfach (Turbo).
 */
export abstract class WfElement extends LitElement {
  static override readonly properties: PropertyDeclarations = {
    apiBase: { attribute: 'api-base' },
    config: { attribute: false },
  };

  declare apiBase: string | null;
  /** Einstellungen nur für dieses Element; sie gehen denen der Seite vor. */
  declare config: WfElementsConfig | null;

  #offConfig: (() => void) | null = null;
  /** Woher das Geladene stammt; `null`, solange es keinen Zugang gab. */
  #origin: { readonly api: unknown; readonly base: string | undefined } | null = null;
  #discarded = false;
  /** {@link entered} vor dem Neustart; der vergisst Zugangsdaten schon beim Beenden. */
  #hadInput = false;

  constructor() {
    super();
    this.apiBase = null;
    this.config = null;
  }

  /** Beginnt neu zu laden; räumt eine laufende Anzeige selbst auf. */
  protected abstract start(): void;

  /** Beendet Abfragen und Timer. */
  protected abstract stop(): void;

  /** Gibt es Eingaben, die noch nicht gespeichert sind? */
  protected get dirty(): boolean {
    return false;
  }

  /** Steht etwas im Element, das {@link forget} verwirft? Mehr als {@link dirty}: auch Zugangsdaten. */
  protected get entered(): boolean {
    return this.dirty;
  }

  /**
   * Verwirft Geladenes und offene Eingaben: Sie gehören zu einer anderen API ({@link connect}) und dürfen
   * nie an die neue gehen. Eine offene Rückfrage gilt ebenfalls nicht mehr.
   */
  protected forget(): void {}

  /** Ist schon etwas geladen? Dann ändert eine spätere Einstellung nur Texte. */
  protected abstract get loaded(): boolean;

  /** Attribute, die neu laden; die gemeinsamen gehören immer dazu. */
  protected restartsOn(changed: PropertyValues): boolean {
    return changed.has('apiBase') || changed.has('config');
  }

  override connectedCallback(): void {
    super.connectedCallback();
    this.#offConfig = onConfigChange(() => {
      if (!this.loaded) {
        this.start();
      }
      this.requestUpdate();
    });
    if (this.hasUpdated) {
      this.start();
    }
  }

  override disconnectedCallback(): void {
    super.disconnectedCallback();
    this.#offConfig?.();
    this.#offConfig = null;
    this.stop();
  }

  protected override willUpdate(changed: PropertyValues): void {
    if (this.isConnected && this.restartsOn(changed)) {
      this.#hadInput = this.entered;
      this.start();
      this.#hadInput = false;
    }
  }

  protected get settings(): WfElementsConfig {
    return { ...sharedConfig(), ...this.config };
  }

  /**
   * Zugang zur API oder `null`, solange der Host Attribut oder Einstellung noch nicht setzt. Ist es eine
   * andere als vorher, beginnt das Element leer; {@link renderDiscarded} sagt es, wenn Eingaben offen waren.
   */
  protected connect(): WfElementsApi | null {
    const config = this.settings;
    const base = this.apiBase ?? config.apiBase;
    const { api } = config;
    if (api === undefined && base === undefined) {
      return null;
    }
    const before = this.#origin;
    this.#origin = { api, base };
    if (before !== null && (before.api !== api || before.base !== base)) {
      this.#discarded ||= this.#hadInput || this.entered;
      this.forget();
      this.requestUpdate();
    }
    // Fehlt dem eigenen Zugang etwas, meldet das Element einen Fehler.
    return api === undefined ? fetchApi(base!, config) : (api as WfElementsApi);
  }

  /** Hinweis, dass offene Eingaben mit dem Wechsel der API weg sind. */
  protected renderDiscarded(): TemplateResult | typeof nothing {
    return this.#discarded
      ? html`<div class="banner" part="banner" role="alert" data-discarded>
          <span>${this.t('state.discarded')}</span>
          <button
            type="button"
            part="button"
            @click=${() => {
              this.#discarded = false;
              this.requestUpdate();
              this.moveFocus('h2');
            }}
          >
            ${this.t('action.close')}
          </button>
        </div>`
      : nothing;
  }

  /** Deutsche Texte des Elements; ein eigener Einstieg bringt weitere mit. */
  protected get catalog(): Readonly<Record<string, string>> {
    return MESSAGES_ELEMENTS_DE;
  }

  protected t(key: string, params?: WfMessageParams): string {
    const messages: Readonly<Record<string, string | undefined>> = {
      ...this.catalog,
      ...sharedConfig().messages,
      ...this.config?.messages,
    };
    const text = messages[key];
    return text ? formatMessage(text, params) : key;
  }

  protected errorText(error: WfApiError): string {
    const key = `error.${error.code}`;
    const known = this.t(key);
    return known !== key ? known : error.message || this.t('error.unknown');
  }

  /**
   * Nach einer Handlung im Element: Fokus auf den ersten Treffer. Wer inzwischen anderswo auf
   * der Seite arbeitet, behält den Fokus.
   */
  protected moveFocus(...selectors: readonly string[]): void {
    void this.updateComplete.then(() => {
      const active = document.activeElement;
      let inside = active === null || active === document.body;
      // `activeElement` nennt bei verschachteltem Shadow DOM den äussersten Host.
      for (let host: Element | null = this; host !== null && !inside;) {
        inside = host === active;
        const root: Node = host.getRootNode();
        host = root instanceof ShadowRoot ? root.host : null;
      }
      if (inside) {
        const found = selectors.map((s) => this.renderRoot.querySelector<HTMLElement>(s));
        found.find((e) => e !== null)?.focus({ preventScroll: true });
      }
    });
  }

  /** Fehler mit «Erneut versuchen», über dem Inhalt. */
  protected renderBanner(
    error: string | null,
    /** `null`, wenn ein neuer Versuch nichts ändern kann. */
    retry: (() => unknown) | null,
  ): TemplateResult | typeof nothing {
    return error === null
      ? nothing
      : html`<div class="banner" part="banner" role="alert">
          <span>${this.t('runner.error', { message: error })}</span>
          ${
            retry === null
              ? nothing
              : html`<button type="button" part="button" @click=${() => void retry()}>
                  ${this.t('runner.retry')}
                </button>`
          }
        </div>`;
  }

  protected emit<T>(name: string, detail: T): void {
    this.dispatchEvent(new CustomEvent<T>(name, { detail, bubbles: true, composed: true }));
  }

  /** Zeitpunkt in der Sprache der Texte (`locale`). */
  protected dateTime(iso: string | null): string {
    return this.#format(iso, { dateStyle: 'medium', timeStyle: 'short' });
  }

  /** Nur der Tag. */
  protected day(iso: string): string {
    return this.#format(iso, { dateStyle: 'medium' });
  }

  /** Ein Kalendertag `JJJJ-MM-TT`, überall derselbe, etwa «3.2.1990». */
  protected calendarDay(iso: string): string {
    return this.#format(iso, {
      day: 'numeric',
      month: 'numeric',
      year: 'numeric',
      timeZone: 'UTC',
    });
  }

  #format(iso: string | null, format: Intl.DateTimeFormatOptions): string {
    const date = iso === null ? null : new Date(iso);
    if (date === null || Number.isNaN(date.getTime())) {
      return iso ?? '';
    }
    try {
      return new Intl.DateTimeFormat(this.settings.locale ?? 'de-CH', format).format(date);
    } catch {
      return new Intl.DateTimeFormat('de-CH', format).format(date);
    }
  }
}
