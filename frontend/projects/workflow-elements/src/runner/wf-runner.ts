import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import type { CurrentStep } from '../../../workflow-client/src/lib/api/models';
import {
  displayValue,
  type FieldOption,
  initialValues,
  isDate,
  newEventKey,
  optionLabel,
  parseStepUi,
  payloadFor,
  RUNNER_POLL_LIMIT_MS,
  RUNNER_POLL_MS,
  type RunnerField,
  runnerState,
  stateMessageKey,
  type StepUi,
} from '../../../workflow-client/src/lib/runner/runner-model';
import { WfApiError, type WfRunnerApi } from '../api';
import type { WfElementsConfig } from '../config';
import { WfElement } from '../element';
import { pageTemplate } from '../page-template';
import { baseStyles } from '../styles';
import { runnerStyles } from './styles';

/** Nutzlast von `wf-step-change` und `wf-finished`: ohne Kontext, er kann heikle Angaben enthalten. */
export interface WfStepEventDetail {
  readonly instanceId: string;
  readonly step: string;
  readonly status: CurrentStep['status'];
  readonly finished: boolean;
}

interface FileState {
  readonly status: 'checking' | 'done' | 'rejected';
  readonly text: string;
}

/** Eine Anzeige eines Durchlaufs; beim Trennen und bei einer neuen ID beginnt eine neue. */
interface Session {
  readonly instanceId: string;
  readonly api: WfRunnerApi;
}

const OTP_CODE = 'otpCode';
/** Halb ausgefülltes Datumsfeld: Der Browser gibt den Text nicht her, und leer gesendet ginge er verloren. */
const INCOMPLETE_DATE = 'unvollständig';
/** «Zurück» in `#pending`; Ereignisse heissen nie so (kein Doppelpunkt am Ende). */
const BACK = 'back:';

/**
 * `<wf-runner api-base="/api/wrkflw" instance-id="…">`: ein Durchlauf für Endnutzer (F-50, F-85).
 *
 * Zeigt den offenen Schritt mit Seitenvorlage, Feldern und einem Knopf je Ereignis, sonst
 * Warte- und Endzustände. Texte aus Definitionen und Eingaben gehen nur als Text ins DOM.
 * Beim Trennen vom DOM enden Abfragen und Timer, beim Wiedereinhängen lädt der Stand neu
 * (Turbo). Eine gesendete Eingabe wird nie abgebrochen.
 *
 * @fires wf-step-change - neuer Schritt oder Status, {@link WfStepEventDetail}
 * @fires wf-finished - der Durchlauf ist beendet, {@link WfStepEventDetail}
 */
export class WfRunner extends WfElement {
  static override readonly styles = [baseStyles, runnerStyles];

  static override readonly properties = {
    instanceId: { attribute: 'instance-id' },
  };

  declare instanceId: string | null;

  #session: Session | null = null;
  #load: AbortController | null = null;
  #pollTimer: ReturnType<typeof setTimeout> | null = null;
  #pollStarted = 0;

  #step: CurrentStep | null = null;
  #ui: StepUi = parseStepUi(null);
  #values: Record<string, string | boolean> = {};
  #files: Record<string, FileState> = {};
  #fieldErrors: Record<string, string> = {};
  #page: TemplateResult | null = null;
  #error: string | null = null;
  #sending: string | null = null;
  #stillRunning = false;
  /** Gesendet, der Stand danach steht noch aus. */
  #sent = false;
  /** Gesendet, und den Durchlauf darf die Person nicht mehr sehen: Jetzt ist jemand anderes dran. */
  #confirmed = false;
  /** Schlüssel des noch nicht bestätigten Ereignisses (Wiederholung nach Netzfehler, Q-04). */
  #pending: { instanceId: string; step: string; event: string; key: string } | null = null;
  /** Nach einer Handlung im Element wandert der Fokus auf den neuen Schritt, sonst nie. */
  #moveFocus = false;
  /** «Zurück» wechselt gleich in den Eltern-Ablauf. */
  #following = false;

  constructor() {
    super();
    this.instanceId = null;
  }

  /** Der angezeigte Schritt, wie ihn die API liefert; `null`, solange geladen wird. */
  get currentStep(): CurrentStep | null {
    return this.#step;
  }

  protected override get loaded(): boolean {
    return this.#step !== null;
  }

  protected override restartsOn(changed: PropertyValues): boolean {
    return changed.has('instanceId') || super.restartsOn(changed);
  }

  /** Holt den aktuellen Stand. */
  async refresh(): Promise<void> {
    const session = this.#session;
    if (session === null) {
      return;
    }
    this.#cancelLoad();
    const load = (this.#load = new AbortController());
    try {
      const step = await session.api.currentStep(session.instanceId, load.signal);
      if (!load.signal.aborted) {
        this.#error = null;
        this.#confirmed = false;
        this.#sent &&= step.status === 'running';
        this.#apply(session, step);
      }
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      const e = WfApiError.from(error);
      this.#confirmed = this.#sent && (e.status === 403 || e.status === 404);
      if (this.#confirmed) {
        this.#sent = false;
        this.#clearStep();
        this.requestUpdate();
        if (this.#moveFocus) {
          this.#moveFocus = false;
          this.moveFocus('h2');
        }
      } else {
        this.#error = this.errorText(e);
      }
      this.requestUpdate();
    }
  }

  /** Setzt den Fokus auf den Titel des Schritts. */
  override focus(options?: FocusOptions): void {
    this.renderRoot.querySelector<HTMLElement>('h2')?.focus(options);
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override forget(): void {
    this.#clearStep();
    this.#confirmed = false;
  }

  protected override start(): void {
    this.stop();
    const id = this.instanceId ?? '';
    if (this.#step !== null && this.#step.instanceId !== id) {
      this.#clearStep();
    }
    this.#error = null;
    this.#sending = null;
    this.#sent = false;
    this.#confirmed = false;
    const api = this.connect();
    if (id === '' || api === null) {
      return; // Der Host setzt Attribut oder Einstellung noch.
    }
    this.#session = { instanceId: id, api };
    this.#moveFocus = this.#following;
    this.#following = false;
    void this.refresh();
  }

  protected override stop(): void {
    this.#session = null;
    this.#cancelLoad();
    this.#pollStarted = 0;
    this.#moveFocus = false;
    for (const [name, file] of Object.entries(this.#files)) {
      if (file.status === 'checking') {
        delete this.#files[name];
      }
    }
  }

  #cancelLoad(): void {
    this.#load?.abort();
    this.#load = null;
    if (this.#pollTimer !== null) {
      clearTimeout(this.#pollTimer);
      this.#pollTimer = null;
    }
  }

  #clearStep(): void {
    this.#step = null;
    this.#ui = parseStepUi(null);
    this.#values = {};
    this.#files = {};
    this.#fieldErrors = {};
    this.#page = null;
    this.#stillRunning = false;
  }

  #apply(session: Session, step: CurrentStep): void {
    const previous = this.#step;
    const changed = previous?.step !== step.step || previous.status !== step.status;
    if (changed) {
      this.#clearStep();
      this.#ui = parseStepUi(step.ui);
      this.#values = initialValues(this.#ui.fields, step.context);
    }
    this.#step = step;
    this.#poll(step);
    this.requestUpdate();
    if (step.interactive && this.#page === null) {
      void this.#loadPage(session, step);
    }
    if (!changed) {
      this.#moveFocus &&= step.status === 'running';
      return;
    }
    if (this.#moveFocus && step.status !== 'running') {
      this.#moveFocus = false;
      this.moveFocus('h2');
    }
    this.#announce('wf-step-change', step);
    if (step.finished) {
      this.#announce('wf-finished', step);
    }
  }

  #poll(step: CurrentStep): void {
    if (step.status !== 'running') {
      this.#pollStarted = 0;
      return;
    }
    this.#pollStarted ||= Date.now();
    this.#stillRunning = Date.now() - this.#pollStarted >= RUNNER_POLL_LIMIT_MS;
    if (this.#stillRunning) {
      this.#pollStarted = 0;
    } else {
      this.#pollTimer = setTimeout(() => void this.refresh(), RUNNER_POLL_MS);
    }
  }

  async #loadPage(session: Session, step: CurrentStep): Promise<void> {
    const id = this.#ui.template;
    if (id === null || this.#load === null) {
      return;
    }
    try {
      const { body } = await session.api.template(id, this.#load.signal);
      if (this.#session === session && this.#step === step) {
        this.#page = pageTemplate(body, step.context);
        this.requestUpdate();
      }
    } catch {
      // Ohne Vorlage bleibt der Schritt bedienbar.
    }
  }

  #announce(name: string, step: CurrentStep): void {
    this.emit<WfStepEventDetail>(name, {
      instanceId: step.instanceId,
      step: step.step,
      status: step.status,
      finished: step.finished,
    });
  }

  // ------------------------------------------------------------ Handlungen

  get #busy(): boolean {
    return (
      this.#sending !== null || Object.values(this.#files).some((f) => f.status === 'checking')
    );
  }

  /** Ereignis senden; ein Doppelklick wirkt einmal (Q-04). */
  async send(event: string): Promise<void> {
    const session = this.#session;
    const step = this.#step;
    if (session === null || step === null || this.#busy) {
      return;
    }
    // Aus einem leeren Feld halb Ausgefülltes meldet der Browser nicht als Eingabe.
    for (const input of this.renderRoot.querySelectorAll<HTMLInputElement>('input[type=date]')) {
      if (input.validity.badInput) {
        this.#values[input.dataset['field'] ?? ''] = INCOMPLETE_DATE;
      }
    }
    const key = this.#keyFor(session, step, event);
    this.#fieldErrors = {};
    await this.#act(session, event, async () => {
      const payload = payloadFor(this.#ui.fields, this.#values);
      await session.api.sendEvent(session.instanceId, event, payload, key);
      this.#pending = null;
    });
  }

  /** Wiederholt nach einem Netzfehler den Schlüssel: Der Server kann schon gehandelt haben. */
  #keyFor(session: Session, step: CurrentStep, event: string): string {
    const { instanceId } = session;
    const p = this.#pending;
    const same = p?.instanceId === instanceId && p.step === step.step && p.event === event;
    const key = same ? p.key : newEventKey();
    this.#pending = { instanceId, step: step.step, event, key };
    return key;
  }

  /** «Ein Schritt zurück», wenn der Schritt es erlaubt; das kann in den Eltern-Ablauf führen. */
  async back(): Promise<void> {
    const session = this.#session;
    const step = this.#step;
    if (session !== null && step?.canGoBack && !this.#busy) {
      const key = this.#keyFor(session, step, BACK);
      await this.#act(session, BACK, async () => {
        const { id } = await session.api.back(session.instanceId, key);
        this.#pending = null;
        if (id !== session.instanceId && this.instanceId === session.instanceId) {
          // Aus einem Unter-Ablauf in den Eltern-Ablauf. Als Attribut, damit auch eine Kopie
          // der Seite im Turbo-Cache den richtigen Durchlauf zeigt.
          this.#following = true;
          this.setAttribute('instance-id', id);
          await this.updateComplete;
        }
      });
    }
  }

  /** Führt eine Handlung aus und lädt danach den neuen Stand. */
  async #act(session: Session, sending: string, run: () => Promise<unknown>): Promise<void> {
    this.#sending = sending;
    this.#error = null;
    this.requestUpdate();
    try {
      await run();
    } catch (e) {
      const error = WfApiError.from(e);
      if (error.code !== 'network') {
        this.#pending = null; // Abgelehnt: ein neuer Versuch ist ein neues Ereignis.
      }
      if (this.#session === session) {
        this.#sending = null;
        this.#reject(error);
      }
      return;
    }
    if (this.#session !== session) {
      // Inzwischen umgehängt: Der Stand kann noch der alte sein. Ein anderer Durchlauf lädt selbst.
      if (this.#session?.instanceId === session.instanceId) {
        void this.refresh();
      }
      return;
    }
    // Der Schritt ist erledigt. Schlägt das Laden fehl, darf sein Formular nicht mehr dastehen.
    this.#moveFocus = true;
    this.#sent = true;
    const done = this.#step;
    await this.refresh();
    if (this.#session === session) {
      this.#sending = null;
      if (this.#error !== null && this.#step === done) {
        this.#clearStep();
      }
      this.requestUpdate();
    }
  }

  #reject(error: WfApiError): void {
    // Abgelehnte Eingabe (ADR 13): die Meldung gehört ans Feld, nicht in ein Banner.
    const errors: Record<string, string> = {};
    for (const { name } of this.#ui.fields) {
      const first = error.fields[name]?.[0];
      if (typeof first === 'string' && first !== '') {
        errors[name] = first;
      }
    }
    if (error.code === 'input_rejected' && Object.keys(errors).length > 0) {
      this.#fieldErrors = errors;
      if (errors[OTP_CODE] !== undefined) {
        this.#values[OTP_CODE] = '';
      }
      this.requestUpdate();
      this.moveFocus('[aria-invalid="true"]');
    } else {
      this.#error = this.errorText(error);
      this.requestUpdate();
    }
  }

  #retry(): void {
    this.#error = null;
    this.requestUpdate();
    if (this.#pending !== null && this.#pending.step === this.#step?.step) {
      void (this.#pending.event === BACK ? this.back() : this.send(this.#pending.event));
    } else {
      this.#moveFocus = true;
      void this.refresh();
    }
  }

  /** Upload über die Host-App (F-54); eine Ablehnung lässt den Schritt offen. */
  async #upload(field: RunnerField, input: HTMLInputElement): Promise<void> {
    const file = input.files?.[0];
    const step = this.#step;
    const upload = this.#uploadFile;
    if (!file || !step || !upload) {
      return;
    }
    const state: FileState = { status: 'checking', text: this.t('runner.file.checking') };
    this.#files[field.name] = state;
    this.requestUpdate();
    let value = '';
    let next: FileState;
    try {
      const result = await upload(file, {
        handler: field.handler,
        instanceId: step.instanceId,
        step: step.step,
        field: field.name,
      });
      if ('value' in result) {
        value = result.value;
        next = { status: 'done', text: this.t('runner.file.done', { name: file.name }) };
      } else {
        next = { status: 'rejected', text: result.rejected };
      }
    } catch {
      next = { status: 'rejected', text: this.t('runner.file.failed') };
    }
    if (this.#files[field.name] !== state) {
      return; // Schritt gewechselt oder Element getrennt.
    }
    this.#files[field.name] = next;
    this.#values[field.name] = value;
    if (next.status === 'rejected') {
      input.value = '';
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Anzeige

  get #uploadFile(): WfElementsConfig['uploadFile'] {
    return this.settings.uploadFile;
  }

  protected override render(): TemplateResult {
    const step = this.#step;
    const announcement = step
      ? `${this.#ui.title || step.step}: ${this.t(`status.instance.${step.status}`)}`
      : this.#confirmed
        ? this.t('runner.sent.title')
        : '';
    return html`
      <div class="sr-only" aria-live="polite">${announcement}</div>
      ${this.#error === null ? nothing : this.#renderError(this.#error)}
      ${
        step === null
          ? this.#confirmed
            ? this.#renderSent()
            : this.#renderLoading()
          : runnerState(step) === 'interactive'
            ? this.#renderForm(step)
            : this.#renderState(step)
      }
    `;
  }

  #renderError(message: string): TemplateResult {
    return html`<div class="banner" part="banner" role="alert">
      <span>${this.t('runner.error', { message })}</span>
      <button type="button" part="button" @click=${() => this.#retry()}>
        ${this.t('runner.retry')}
      </button>
    </div>`;
  }

  #renderSent(): TemplateResult {
    return html`<section class="card" part="card" data-state="sent">
      <header part="head">
        <h2 id="title" part="title" tabindex="-1">${this.t('runner.sent.title')}</h2>
      </header>
      <p part="text">${this.t('runner.sent.text')}</p>
    </section>`;
  }

  #renderLoading(): TemplateResult | typeof nothing {
    return this.#error !== null
      ? nothing
      : html`<section class="card" part="card" aria-busy="true">
          <p class="hint">${this.t('runner.loading')}</p>
        </section>`;
  }

  #renderForm(step: CurrentStep): TemplateResult {
    const ui = this.#ui;
    const first = step.events[0]?.event;
    return html`<form
      class="card"
      part="card"
      novalidate
      aria-labelledby="title"
      aria-busy=${this.#busy ? 'true' : nothing}
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        if (first !== undefined) {
          void this.send(first);
        }
      }}
    >
      <header part="head">
        <span class="label" part="label">${this.t('runner.interactive')}</span>
        <h2 id="title" part="title" tabindex="-1">${ui.title || step.step}</h2>
        ${
          ui.description
            ? html`<p class="description" part="description">${ui.description}</p>`
            : nothing
        }
      </header>
      ${this.#page === null ? nothing : html`<div class="page" part="page">${this.#page}</div>`}
      ${repeat(
        ui.fields,
        (f) => `${step.step}/${f.name}`,
        (f, i) => this.#renderField(f, `f${i}`, step),
      )}
      <div class="actions" part="actions">
        ${step.events.map((e, i) => this.#renderEvent(e.event, e.label, i === 0))}
        ${
          step.canGoBack
            ? html`<button
                type="button"
                class="back"
                part="button button-back"
                aria-disabled=${this.#busy ? 'true' : nothing}
                @click=${() => void this.back()}
              >
                ${this.t('runner.back')}
              </button>`
            : nothing
        }
      </div>
    </form>`;
  }

  /** Der erste Knopf sendet auch bei der Eingabetaste, wie in einem gewöhnlichen Formular. */
  #renderEvent(event: string, label: string, primary: boolean): TemplateResult {
    return html`<button
      type=${primary ? 'submit' : 'button'}
      class=${primary ? 'primary' : ''}
      part=${primary ? 'button button-primary' : 'button'}
      data-event=${event}
      aria-disabled=${this.#busy ? 'true' : nothing}
      @click=${primary ? nothing : () => void this.send(event)}
    >
      ${this.#sending === event ? this.t('runner.sending') : label}
    </button>`;
  }

  #renderField(f: RunnerField, id: string, step: CurrentStep): TemplateResult {
    if (f.type === 'display') {
      return html`<div class="field" part="field">
        <span class="field-label" part="field-label">${f.label}</span>
        <span part="value" data-field=${f.name}>${this.#shown(f, step)}</span>
      </div>`;
    }
    const file = this.#files[f.name];
    const error = file?.status === 'rejected' ? file.text : this.#fieldErrors[f.name];
    const hint = f.type === 'file' ? this.#fileHint(f, file) : '';
    const describedBy = [hint && `${id}-hint`, error && `${id}-error`].filter(Boolean).join(' ');
    const label = f.label + (f.required ? ' *' : '');
    const notes = html`
      ${hint ? html`<span class="hint" part="hint" id="${id}-hint">${hint}</span>` : nothing}
      ${
        error
          ? html`<span class="error" part="error" id="${id}-error" role="alert">${error}</span>`
          : nothing
      }
    `;
    const invalid = error ? 'true' : nothing;
    const required = f.required ? 'true' : nothing;

    if (f.type === 'boolean') {
      return html`<div class="field" part="field">
        <label class="check" part="field-label">
          <input
            type="checkbox"
            part="checkbox"
            data-field=${f.name}
            .checked=${live(this.#values[f.name] === true)}
            aria-required=${required}
            aria-invalid=${invalid}
            aria-describedby=${describedBy || nothing}
            @change=${(e: Event) => (this.#values[f.name] = (e.target as HTMLInputElement).checked)}
          />
          <span>${label}</span>
        </label>
        ${notes}
      </div>`;
    }
    const control =
      f.type === 'file'
        ? html`<input
            id=${id}
            type="file"
            part="input"
            data-field=${f.name}
            ?disabled=${this.#uploadFile === undefined || this.#busy}
            aria-required=${required}
            aria-invalid=${invalid}
            aria-describedby=${describedBy || nothing}
            @change=${(e: Event) => void this.#upload(f, e.target as HTMLInputElement)}
          />`
        : f.type === 'select'
          ? html`<select
              id=${id}
              part="input"
              data-field=${f.name}
              aria-required=${required}
              aria-invalid=${invalid}
              aria-describedby=${describedBy || nothing}
              @change=${(e: Event) => (this.#values[f.name] = (e.target as HTMLSelectElement).value)}
            >
              ${this.#choices(f).map(
                (o) =>
                  html`<option
                    value=${o.value}
                    .selected=${live(o.value === String(this.#values[f.name] ?? ''))}
                  >
                    ${o.label}
                  </option>`,
              )}
            </select>`
          : this.#renderInput(f, id, { required, invalid, describedBy: describedBy || nothing });
    return html`<div class="field" part="field">
      <label class="field-label" part="field-label" for=${id}>${label}</label>
      ${control}${notes}
    </div>`;
  }

  /** Textfeld, auch für Zahl und Datum. */
  #renderInput(
    f: RunnerField,
    id: string,
    aria: Record<'required' | 'invalid' | 'describedBy', string | typeof nothing>,
  ): TemplateResult {
    const value = String(this.#values[f.name] ?? '');
    const incomplete = value === INCOMPLETE_DATE;
    // Einen ungültigen gespeicherten Wert zeigte ein Datumsfeld nicht.
    const date = f.type === 'date' && (value === '' || incomplete || isDate(value));
    return html`<input
      id=${id}
      type=${date ? 'date' : 'text'}
      part="input"
      data-field=${f.name}
      .value=${live(date && incomplete ? '' : value)}
      placeholder=${f.type === 'date' ? this.t('runner.date.format') : nothing}
      autocomplete=${f.name === OTP_CODE ? 'one-time-code' : nothing}
      inputmode=${f.name === OTP_CODE ? 'numeric' : f.type === 'number' ? 'decimal' : nothing}
      aria-required=${aria.required}
      aria-invalid=${aria.invalid}
      aria-describedby=${aria.describedBy}
      @input=${(e: Event) => {
        const input = e.target as HTMLInputElement;
        this.#values[f.name] = input.validity.badInput ? INCOMPLETE_DATE : input.value;
      }}
    />`;
  }

  /** Mit leerer erster Zeile; ein nicht mehr angebotener Wert bleibt sichtbar, der Server lehnt ihn ab. */
  #choices(f: RunnerField): readonly FieldOption[] {
    const value = String(this.#values[f.name] ?? '');
    const all = [{ value: '', label: this.t('runner.select.none') }, ...(f.options ?? [])];
    return all.some((o) => o.value === value) ? all : [...all, { value, label: value }];
  }

  #shown(f: RunnerField, step: CurrentStep): string {
    const raw = step.context[f.name];
    const value = optionLabel(f.options, raw) ?? displayValue(raw);
    if (typeof value === 'boolean') {
      return this.t(value ? 'runner.yes' : 'runner.no');
    }
    return value ?? this.t('runner.empty');
  }

  #fileHint(f: RunnerField, file: FileState | undefined): string {
    if (this.#uploadFile === undefined) {
      return this.t('runner.file.unavailable');
    }
    if (file !== undefined && file.status !== 'rejected') {
      return file.text;
    }
    return this.#values[f.name] ? this.t('runner.file.stored') : '';
  }

  #renderState(step: CurrentStep): TemplateResult {
    return html`<section class="card" part="card" data-state=${runnerState(step)}>
      <header part="head">
        <span class="label" part="status">${this.t(`status.instance.${step.status}`)}</span>
        <h2 id="title" part="title" tabindex="-1">${this.#ui.title || step.step}</h2>
      </header>
      <p part="text">${this.t(stateMessageKey(step, this.#stillRunning))}</p>
      ${
        step.finished
          ? nothing
          : html`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                @click=${() => {
                  this.#moveFocus = true;
                  void this.refresh();
                }}
              >
                ${this.t('runner.refresh')}
              </button>
            </div>`
      }
    </section>`;
  }
}
