import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import type { InstanceStatus } from '../../../workflow-client/src/lib/api/models';
import {
  isDate,
  optionLabel,
  parseChoices,
  parseOptions,
} from '../../../workflow-client/src/lib/runner/runner-model';
import { WfApiError, type WfApprovalApi } from '../api';
import { WfElement } from '../element';
import { baseStyles, listStyles } from '../styles';
import {
  type Approval,
  type ApprovalDecision,
  type Decision,
  safeUrl,
  type SubmittedField,
  subjectText,
} from './model';
import { approvalStyles } from './styles';

/** Nutzlast von `wf-approval-decided`: ohne Kommentar und Angaben. */
export interface WfApprovalEventDetail {
  readonly approvalId: number;
  readonly instanceId: string;
  readonly decision: Decision;
  /** Stand des Durchlaufs nach dem Entscheid. */
  readonly status: InstanceStatus;
}

interface Session {
  readonly id: string;
  readonly api: WfApprovalApi;
}

interface Dialog {
  readonly decision: Decision;
  comment: string;
  commentError: string | null;
  error: string | null;
}

/** Danach stimmt die Anzeige nicht mehr: schon entschieden, Recht entzogen, zurückgezogen. */
const OUTDATED = [403, 404, 409];

/**
 * `<wf-approval api-base="/api/wrkflw" approval-id="…">`: eine Freigabe mit den eingereichten
 * Angaben und dem Entscheid (ADR 18, ADR 19).
 *
 * Ob jemand entscheiden darf und welche Werte sichtbar sind, sagt der Server; das Element zeigt
 * nur, was er liefert, und er prüft beim Entscheid erneut.
 *
 * @fires wf-approval-decided - entschieden, {@link WfApprovalEventDetail}
 */
export class WfApproval extends WfElement {
  static override readonly styles = [baseStyles, listStyles, approvalStyles];

  static override readonly properties = {
    approvalId: { attribute: 'approval-id' },
  };

  declare approvalId: string | null;

  #session: Session | null = null;
  #load: AbortController | null = null;
  #approval: Approval | null = null;
  #error: string | null = null;
  #dialog: Dialog | null = null;
  #sending = false;
  #moveFocus = false;

  constructor() {
    super();
    this.approvalId = null;
  }

  protected override get loaded(): boolean {
    return this.#approval !== null;
  }

  protected override restartsOn(changed: PropertyValues): boolean {
    return changed.has('approvalId') || super.restartsOn(changed);
  }

  /** Setzt den Fokus auf den Titel, sobald er dasteht. */
  focusTitle(): void {
    if (this.#approval !== null) {
      this.moveFocus('h2');
    } else {
      this.#moveFocus = true;
    }
  }

  /** Holt den aktuellen Stand. */
  async refresh(): Promise<void> {
    const session = this.#session;
    if (session === null) {
      return;
    }
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    try {
      const approval = await session.api.approval(session.id, load.signal);
      if (load.signal.aborted) {
        return;
      }
      this.#approval = approval;
      this.#error = null;
      if (!approval.canDecide && !this.#sending) {
        this.#dialog = null;
      }
      this.requestUpdate();
      if (this.#moveFocus) {
        this.#moveFocus = false;
        this.moveFocus('h2');
      }
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#error = this.errorText(WfApiError.from(error));
      this.requestUpdate();
    }
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override forget(): void {
    this.#approval = null;
  }

  protected override start(): void {
    this.stop();
    const id = String(this.approvalId ?? '');
    if (this.#approval !== null && String(this.#approval.id) !== id) {
      this.#approval = null;
    }
    this.#error = null;
    const api = this.connect();
    if (id === '' || api === null) {
      return; // Der Host setzt Attribut oder Einstellung noch.
    }
    this.#session = { id, api };
    void this.refresh();
  }

  protected override stop(): void {
    this.#session = null;
    this.#load?.abort();
    this.#load = null;
    this.#dialog = null;
    this.#sending = false;
    this.requestUpdate();
  }

  protected override updated(): void {
    const dialog = this.renderRoot.querySelector('dialog');
    if (dialog !== null && !dialog.open && this.isConnected) {
      dialog.showModal();
    }
  }

  // ------------------------------------------------------------ Entscheid

  #ask(decision: Decision): void {
    this.#dialog = { decision, comment: '', commentError: null, error: null };
    this.requestUpdate();
  }

  /** Über `close()`, damit der Browser den Fokus an den Knopf zurückgibt. */
  #cancel(): void {
    if (!this.#sending) {
      this.#closeDialog();
    }
  }

  #closeDialog(): void {
    this.#dialog = null;
    this.renderRoot.querySelector('dialog')?.close();
    this.requestUpdate();
  }

  async #decide(): Promise<void> {
    const session = this.#session;
    const dialog = this.#dialog;
    const approval = this.#approval;
    if (session === null || dialog === null || approval === null || this.#sending) {
      return;
    }
    this.#sending = true;
    dialog.error = null;
    dialog.commentError = null;
    this.requestUpdate();
    let status: InstanceStatus;
    try {
      const comment = dialog.comment.trim();
      ({ status } = await session.api.decide(session.id, dialog.decision, comment || null));
    } catch (e) {
      if (this.#session === session) {
        this.#sending = false;
        await this.#reject(dialog, WfApiError.from(e));
      }
      return;
    }
    // Auch wenn das Element inzwischen weg ist, ist der Entscheid gefallen.
    this.emit<WfApprovalEventDetail>('wf-approval-decided', {
      approvalId: approval.id,
      instanceId: approval.instanceId,
      decision: dialog.decision,
      status,
    });
    if (this.#session !== session) {
      void this.refresh();
      return;
    }
    this.#sending = false;
    this.#closeDialog();
    await this.#reload(session, approval);
  }

  async #reject(dialog: Dialog, error: WfApiError): Promise<void> {
    const comment = error.fields['comment']?.[0];
    if (error.code === 'input_rejected' && typeof comment === 'string') {
      dialog.commentError = comment;
      this.requestUpdate();
      this.moveFocus('textarea');
    } else if (OUTDATED.includes(error.status)) {
      const session = this.#session;
      this.#closeDialog();
      if (session !== null) {
        await this.#reload(session, this.#approval);
        // Den Grund nennt meist schon der neue Stand (`blockedReason`).
        if (this.#session === session && this.#approval?.canDecide !== false) {
          this.#error = error.status === 409 ? this.t('approval.outdated') : this.errorText(error);
          this.requestUpdate();
        }
      }
    } else {
      // Etwa ein Netzfehler: Der Kommentar bleibt stehen, nochmals senden ist gefahrlos.
      dialog.error = this.errorText(error);
      this.requestUpdate();
    }
  }

  /** Lädt neu; schlägt das fehl, dürfen die alten Knöpfe nicht mehr dastehen. */
  async #reload(session: Session, before: Approval | null): Promise<void> {
    this.#moveFocus = true;
    await this.refresh();
    if (this.#session === session && this.#error !== null && this.#approval === before) {
      this.#approval = null;
      this.requestUpdate();
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const a = this.#approval;
    return html`
      <div class="sr-only" aria-live="polite">
        ${a === null ? nothing : `${a.title}: ${this.t(`approval.state.${a.state}`)}`}
      </div>
      ${this.renderBanner(this.#error, () => this.refresh())}
      ${a !== null ? this.#renderApproval(a) : this.#error === null ? this.#renderLoading() : nothing}
      ${this.#dialog !== null && a !== null ? this.#renderDialog(this.#dialog, a) : nothing}
    `;
  }

  #renderLoading(): TemplateResult {
    return html`<section class="card" part="card" aria-busy="true">
      <p class="hint" part="hint">${this.t('runner.loading')}</p>
    </section>`;
  }

  #renderApproval(a: Approval): TemplateResult {
    return html`<section class="card" part="card" aria-labelledby="title">
      <header part="head">
        <span class="label" part="label">${a.definitionName}</span>
        <h2 id="title" part="title" tabindex="-1">${a.title}</h2>
      </header>
      <dl part="facts">
        ${this.#fact('approval.subject', subjectText(a))}
        ${this.#fact('approval.level', a.level > 1 ? String(a.level) : '')}
        ${this.#fact('approval.role', a.role)}
        ${this.#fact('approval.requested', this.dateTime(a.requestedAt))}
        ${this.#fact('approval.due', this.dateTime(a.dueAt), a.overdue)}
      </dl>
      <section part="fields" aria-labelledby="fields">
        <h3 id="fields" part="subtitle">${this.t('approval.fields')}</h3>
        ${
          a.fields.length === 0
            ? html`<p class="hint" part="hint">${this.t('approval.noFields')}</p>`
            : html`<dl>
                ${a.fields.map(
                  (f) =>
                    html`<dt part="field-label">${f.label || f.name}</dt>
                      <dd part="value" data-field=${f.name}>${this.#value(a, f)}</dd>`,
                )}
              </dl>`
        }
      </section>
      ${
        a.previous.length === 0
          ? nothing
          : html`<section part="previous" aria-labelledby="previous">
              <h3 id="previous" part="subtitle">${this.t('approval.previous')}</h3>
              <ol>
                ${a.previous.map(
                  (p) =>
                    html`<li part="item">
                      <strong>${p.title}</strong>${this.#renderDecision(p)}
                    </li>`,
                )}
              </ol>
            </section>`
      }
      ${a.state === 'open' ? this.#renderActions(a) : this.#renderState(a)}
    </section>`;
  }

  #fact(label: string, value: string, overdue = false): TemplateResult | typeof nothing {
    return value === ''
      ? nothing
      : html`<dt>${this.t(label)}</dt>
          <dd>
            ${value}
            ${
              overdue
                ? html`<span class="overdue" part="overdue">${this.t('approval.overdue')}</span>`
                : nothing
            }
          </dd>`;
  }

  #value(a: Approval, field: SubmittedField): TemplateResult | string {
    if (field.hidden === true) {
      return html`<em>${this.t('approval.hidden')}</em>`;
    }
    const { value } = field;
    if (value === null || value === undefined || value === '') {
      return this.t('runner.empty');
    }
    if (field.type === 'file') {
      return this.#file(a, field, value);
    }
    if (field.type === 'date' && typeof value === 'string' && isDate(value)) {
      return this.calendarDay(value);
    }
    const options = (field.type === 'select' ? parseChoices : parseOptions)(field.options);
    const texts = (Array.isArray(value) ? (value as unknown[]) : [value]).map((v) => {
      const label = optionLabel(options, v);
      if (label !== null) {
        return label;
      }
      if (typeof v === 'boolean') {
        return this.t(v ? 'runner.yes' : 'runner.no');
      }
      return typeof v === 'string' || typeof v === 'number' ? String(v) : null;
    });
    // Aufbauten eigener Feldarten nicht roh zeigen, aber auch nicht verschweigen.
    return texts.includes(null)
      ? html`<em>${this.t('approval.value.complex')}</em>`
      : html`<span class="text">${texts.join(', ') || this.t('runner.empty')}</span>`;
  }

  #file(a: Approval, field: SubmittedField, value: unknown): TemplateResult | string {
    let url: string | null = null;
    if (typeof value === 'string') {
      const { id: approvalId, instanceId } = a;
      try {
        url =
          this.settings.fileUrl?.({
            approvalId,
            instanceId,
            step: field.step,
            field: field.name,
            value,
          }) ?? null;
      } catch (error) {
        // Ein Fehler des Hosts darf die Freigabe nicht verdecken.
        console.error(error);
      }
    }
    const href = safeUrl(url, this.settings.fileOrigins);
    return href === null
      ? this.t('approval.value.file')
      : html`<a href=${href} target="_blank" rel="noopener" part="link"
          >${this.t('approval.value.fileOpen')}</a
        >`;
  }

  #renderDecision(d: ApprovalDecision): TemplateResult {
    const state = this.t(`approval.state.${d.state}`);
    const name = d.decidedBy?.name || d.decidedBy?.id;
    return html`<p>
        ${name ? this.t('approval.decidedBy', { state, name }) : state}
        ${d.decidedAt === null ? nothing : html`<span class="hint">${this.dateTime(d.decidedAt)}</span>`}
      </p>
      ${d.comment ? html`<p class="text" part="comment">${d.comment}</p>` : nothing}`;
  }

  #renderState(a: Approval): TemplateResult {
    return html`<section part="status" aria-labelledby="decision">
      <h3 id="decision" part="subtitle">${this.t('approval.decision')}</h3>
      ${this.#renderDecision(a)}
    </section>`;
  }

  #renderActions(a: Approval): TemplateResult {
    if (!a.canDecide) {
      const key = `approval.blocked.${a.blockedReason ?? 'unknown'}`;
      const text = this.t(key, { role: a.role });
      return html`<p part="text" data-blocked=${a.blockedReason ?? 'unknown'}>
        ${text === key ? this.t('approval.blocked.unknown') : text}
      </p>`;
    }
    return html`<div class="actions" part="actions">
      <button
        type="button"
        class="primary"
        part="button button-primary"
        data-decision="approve"
        @click=${() => this.#ask('approve')}
      >
        ${this.t('approval.approve')}
      </button>
      <button
        type="button"
        part="button button-reject"
        data-decision="reject"
        @click=${() => this.#ask('reject')}
      >
        ${this.t('approval.reject')}
      </button>
    </div>`;
  }

  #renderDialog(d: Dialog, a: Approval): TemplateResult {
    const reject = d.decision === 'reject';
    const described = [reject ? 'hint' : '', d.commentError === null ? '' : 'comment-error'];
    return html`<dialog
      part="dialog"
      aria-labelledby="question"
      aria-describedby=${reject ? 'hint' : nothing}
      @cancel=${(e: Event) => {
        e.preventDefault();
        this.#cancel();
      }}
      @close=${() => {
        // Manche Browser schliessen trotz `cancel` beim zweiten Escape.
        if (this.#dialog === d && !this.#sending) {
          this.#closeDialog();
        } else if (this.#dialog === d) {
          this.requestUpdate();
        }
      }}
    >
      <form
        novalidate
        aria-busy=${this.#sending ? 'true' : nothing}
        @submit=${(e: SubmitEvent) => {
          e.preventDefault();
          void this.#decide();
        }}
      >
        <h2 id="question" part="dialog-title">
          ${this.t(`approval.dialog.${d.decision}`, { title: a.title })}
        </h2>
        ${reject ? html`<p id="hint" part="text">${this.t(a.rejectContinues === true ? 'approval.dialog.rejectContinues' : 'approval.dialog.rejectHint')}</p>` : nothing}
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="comment">
            ${this.t('approval.dialog.comment')}
          </label>
          <textarea
            id="comment"
            part="input"
            .value=${live(d.comment)}
            aria-invalid=${d.commentError === null ? nothing : 'true'}
            aria-describedby=${described.filter(Boolean).join(' ') || nothing}
            @input=${(e: Event) => {
              d.comment = (e.target as HTMLTextAreaElement).value;
            }}
          ></textarea>
          ${
            d.commentError === null
              ? nothing
              : html`<span id="comment-error" class="error" part="error">${d.commentError}</span>`
          }
        </div>
        ${
          d.error === null
            ? nothing
            : html`<div class="banner" part="banner" role="alert">
                ${this.t('runner.error', { message: d.error })}
              </div>`
        }
        <div class="actions" part="actions">
          <button
            type="submit"
            class="primary"
            part="button button-primary"
            data-confirm
            aria-disabled=${this.#sending ? 'true' : nothing}
          >
            ${this.t(this.#sending ? 'approval.dialog.sending' : `approval.${d.decision}`)}
          </button>
          <button
            type="button"
            part="button"
            data-cancel
            aria-disabled=${this.#sending ? 'true' : nothing}
            @click=${() => this.#cancel()}
          >
            ${this.t('approval.dialog.cancel')}
          </button>
        </div>
      </form>
    </dialog>`;
  }
}
