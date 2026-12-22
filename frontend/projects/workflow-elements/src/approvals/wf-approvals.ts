import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { WfApiError, type WfApprovalApi } from '../api';
import { WfElement } from '../element';
import { baseStyles } from '../styles';
import { type ApprovalItem, type ApprovalList, subjectText } from './model';
import { approvalStyles } from './styles';
import type { WfApproval } from './wf-approval';

const PAGE_SIZE = 20;

/** Teile von `<wf-approval>`, die auch über `wf-approvals::part(…)` erreichbar sind. */
const DETAIL_PARTS =
  'card, head, label, title, facts, fields, subtitle, field, field-label, value, link, previous, ' +
  'item, comment, status, text, hint, overdue, actions, button, button-primary, button-reject, ' +
  'dialog, dialog-title, input, error, banner';

/**
 * `<wf-approvals api-base="/api/wrkflw">`: «Meine Freigaben», die offenen Freigaben der eigenen
 * Rollen, älteste Frist zuerst (ADR 18).
 *
 * Mit `detail-url="/freigaben/{id}"` verlinkt jede Zeile eine Seite des Hosts; sonst zeigt das
 * Element die Freigabe an Ort und Stelle mit `<wf-approval>`, dessen Ereignisse weitersteigen.
 */
export class WfApprovals extends WfElement {
  static override readonly styles = [baseStyles, approvalStyles];

  static override readonly properties = {
    detailUrl: { attribute: 'detail-url' },
  };

  declare detailUrl: string | null;

  #api: WfApprovalApi | null = null;
  #load: AbortController | null = null;
  #list: ApprovalList | null = null;
  #offset = 0;
  #error: string | null = null;
  /** An Ort und Stelle geöffnete Freigabe. */
  #open: number | null = null;

  constructor() {
    super();
    this.detailUrl = null;
  }

  protected override get loaded(): boolean {
    return this.#list !== null;
  }

  /** Holt die Liste neu. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    try {
      let list = await api.approvals(PAGE_SIZE, this.#offset, load.signal);
      if (list.approvals.length === 0 && this.#offset > 0 && !load.signal.aborted) {
        // Die Seite ist inzwischen leer: auf die letzte mit Inhalt.
        this.#offset = Math.max(0, Math.ceil(list.total / PAGE_SIZE) - 1) * PAGE_SIZE;
        list = await api.approvals(PAGE_SIZE, this.#offset, load.signal);
      }
      if (load.signal.aborted) {
        return;
      }
      this.#list = list;
      this.#error = null;
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#error = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  protected override start(): void {
    this.stop();
    this.#error = null;
    this.#api = this.connect();
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#load?.abort();
    this.#load = null;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    if (this.#focusDetail) {
      this.#focusDetail = false;
      this.renderRoot.querySelector<WfApproval>('wf-approval')?.focusTitle();
    }
  }

  #focusDetail = false;

  #show(id: number): void {
    this.#open = id;
    this.#focusDetail = true;
    this.requestUpdate();
  }

  async #back(): Promise<void> {
    const id = this.#open;
    this.#open = null;
    this.requestUpdate();
    await this.refresh();
    this.moveFocus(`[data-approval="${id}"]`, 'h2');
  }

  async #page(offset: number): Promise<void> {
    this.#offset = Math.max(0, offset);
    await this.refresh();
    this.moveFocus('h2');
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    if (this.#open !== null) {
      return html`<div class="actions">
          <button
            type="button"
            class="link"
            part="button button-back"
            @click=${() => void this.#back()}
          >
            ${this.t('approvals.back')}
          </button>
        </div>
        <wf-approval
          exportparts=${DETAIL_PARTS}
          .apiBase=${this.apiBase}
          .config=${this.config}
          .approvalId=${String(this.#open)}
        ></wf-approval>`;
    }
    const list = this.#list;
    return html`
      ${
        this.#error === null
          ? nothing
          : html`<div class="banner" part="banner" role="alert">
              <span>${this.t('runner.error', { message: this.#error })}</span>
              <button type="button" part="button" @click=${() => void this.refresh()}>
                ${this.t('runner.retry')}
              </button>
            </div>`
      }
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${list === null && this.#error === null ? 'true' : nothing}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t('approvals.title')}</h2>
        ${
          list !== null
            ? this.#renderList(list)
            : this.#error === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : nothing
        }
      </section>
    `;
  }

  #renderList(list: ApprovalList): TemplateResult {
    if (list.approvals.length === 0) {
      return html`<p part="text">${this.t('approvals.empty')}</p>`;
    }
    const to = this.#offset + list.approvals.length;
    return html`<ul part="list">
        ${repeat(
          list.approvals,
          (a) => a.id,
          (a) => this.#renderItem(a),
        )}
      </ul>
      ${
        this.#offset === 0 && to >= list.total
          ? nothing
          : html`<nav class="actions" part="actions" aria-label=${this.t('approvals.pages')}>
              ${this.#pageButton('approvals.previous', this.#offset - PAGE_SIZE, this.#offset > 0)}
              ${this.#pageButton('approvals.next', this.#offset + PAGE_SIZE, to < list.total)}
              <p class="hint" part="hint" aria-live="polite">
                ${this.t('approvals.range', { from: this.#offset + 1, to, total: list.total })}
              </p>
            </nav>`
      }`;
  }

  #pageButton(label: string, offset: number, enabled: boolean): TemplateResult {
    return html`<button
      type="button"
      part="button"
      ?disabled=${!enabled}
      @click=${() => void this.#page(offset)}
    >
      ${this.t(label)}
    </button>`;
  }

  #renderItem(a: ApprovalItem): TemplateResult {
    const facts = [
      a.definitionName,
      subjectText(a),
      a.level > 1 ? `${this.t('approval.level')} ${a.level}` : '',
      a.dueAt === null ? '' : `${this.t('approval.due')}: ${this.dateTime(a.dueAt)}`,
    ];
    return html`<li part="item">
      ${
        this.detailUrl
          ? html`<a
              class="open"
              part="link"
              data-approval=${a.id}
              href=${this.detailUrl.replaceAll('{id}', encodeURIComponent(String(a.id)))}
              >${a.title}</a
            >`
          : html`<button
              type="button"
              class="link open"
              part="link"
              data-approval=${a.id}
              @click=${() => this.#show(a.id)}
            >
              ${a.title}
            </button>`
      }
      <span class="hint" part="hint">${facts.filter(Boolean).join(' · ')}</span>
      ${
        a.overdue
          ? html`<span class="overdue" part="overdue">${this.t('approval.overdue')}</span>`
          : nothing
      }
    </li>`;
  }
}
