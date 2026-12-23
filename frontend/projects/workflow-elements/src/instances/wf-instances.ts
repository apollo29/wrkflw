import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import type {
  HistoryEntry,
  InstanceStatus,
  InstanceSummary,
} from '../../../workflow-client/src/lib/api/models';
import { describeHistory } from '../../../workflow-client/src/lib/instances/history-text';
import {
  asInstanceStatus,
  canResume,
  INSTANCE_PAGE_SIZE,
  INSTANCE_STATUSES,
  isFinished,
  stepColor,
} from '../../../workflow-client/src/lib/instances/instance-rules';
import { MESSAGES_ADMIN } from '../admin/messages.de';
import { WfApiError, type WfInstancesApi } from '../api';
import { ConfirmController } from '../confirm';
import { WfElement } from '../element';
import { MESSAGES_ELEMENTS_DE } from '../messages.de';
import { baseStyles, listStyles } from '../styles';
import { fillUrl } from '../urls';
import { instancesStyles } from './styles';

const MESSAGES = { ...MESSAGES_ELEMENTS_DE, ...MESSAGES_ADMIN };

/** Farbe je Status. */
const KINDS: Readonly<Record<InstanceStatus, string>> = {
  running: 'automatic',
  waiting_event: 'interactive',
  waiting_timer: 'timer',
  completed: 'ok',
  failed: 'error',
  cancelled: 'neutral',
  rejected: 'error',
};

/** Nutzlast von `wf-instances-change`, z. B. um die Adresse der Seite anzupassen. */
export interface WfInstancesEventDetail {
  /** `null` heisst «alle». */
  readonly status: InstanceStatus | null;
}

/** Der aufgeklappte Verlauf. Späte Antworten gehören zu ihm, nicht zum inzwischen offenen. */
interface OpenHistory {
  readonly id: string;
  entries: readonly HistoryEntry[] | null;
  error: string | null;
}

/**
 * `<wf-instances api-base="/api/wrkflw">`: alle Durchläufe mit Status, Verlauf, Abbrechen und
 * Fortsetzen (F-90 bis F-92).
 *
 * **Nur für die Verwaltung:** Die API verlangt für Liste, Verlauf und Abbrechen das Admin-Recht. Setzt
 * der Host einen Guard, entscheidet allein er.
 *
 * `status` nennt den Filter, leer heisst alle; das Element führt ihn nach. `instance-url` ist die Seite
 * des Hosts zu einem Durchlauf, z. B. `/durchlaeufe/{id}`; ohne sie fehlt «Bearbeiten».
 *
 * @fires wf-instances-change - anderer Filter gewählt; {@link WfInstancesEventDetail}
 */
export class WfInstances extends WfElement {
  static override readonly styles = [baseStyles, listStyles, instancesStyles];

  static override readonly properties = {
    status: { reflect: true },
    instanceUrl: { attribute: 'instance-url' },
  };

  declare status: string | null;
  declare instanceUrl: string | null;

  readonly #confirm = new ConfirmController(this);
  #api: WfInstancesApi | null = null;
  /** Endet mit dem Element, damit späte Antworten nichts mehr anzeigen. */
  #life = new AbortController();
  #load: AbortController | null = null;
  #historyLoad: AbortController | null = null;
  /** Der angezeigte Filter; weicht `status` ab, hat der Host ihn geändert. */
  #status: InstanceStatus | null = null;
  #list: readonly InstanceSummary[] | null = null;
  /** So viele hat der Server geliefert; mehr, als dastehen, wenn sich die Liste dazwischen verschob. */
  #offset = 0;
  #hasMore = false;
  #counts: { readonly total: number; readonly running: number } | null = null;
  #open: OpenHistory | null = null;
  /** Farbe je `ablauf|schritt`. */
  #colors: ReadonlyMap<string, string> = new Map();
  #loadError: { readonly text: string; readonly append: boolean } | null = null;
  #actionError: { readonly text: string; readonly retry: (() => Promise<void>) | null } | null =
    null;
  #notice: string | null = null;
  /** Durchläufe, die gerade abgebrochen oder fortgesetzt werden. */
  readonly #busy = new Set<string>();

  constructor() {
    super();
    this.status = null;
    this.instanceUrl = null;
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES;
  }

  protected override get loaded(): boolean {
    return this.#list !== null;
  }

  /** Holt die Liste neu, ab dem Anfang; ein offener Verlauf bleibt offen. */
  async refresh(): Promise<void> {
    this.#actionError = null;
    void this.#loadColors();
    await this.#loadPage(false);
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override forget(): void {
    this.#confirm.close();
    this.#list = null;
    this.#hasMore = false;
    this.#counts = null;
    this.#open = null;
    this.#colors = new Map();
  }

  protected override start(): void {
    this.stop();
    this.#life = new AbortController();
    this.#api = this.connect();
    this.#loadError = null;
    this.#actionError = null;
    this.#notice = null;
    this.#setStatus(asInstanceStatus(this.status));
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#life.abort();
    this.#load?.abort();
    this.#load = null;
    this.#historyLoad?.abort();
    this.#historyLoad = null;
  }

  protected override willUpdate(changed: PropertyValues): void {
    super.willUpdate(changed);
    if (this.isConnected && this.hasUpdated && asInstanceStatus(this.status) !== this.#status) {
      this.#setStatus(asInstanceStatus(this.status));
      void this.#loadPage(false);
    }
  }

  // ------------------------------------------------------------ Laden

  #setStatus(status: InstanceStatus | null): void {
    if (status !== this.#status) {
      this.#status = status;
      this.#list = null;
      this.#hasMore = false;
      this.#open = null;
      this.#actionError = null;
      this.#notice = null;
    }
  }

  #filter(status: InstanceStatus | null): void {
    if (status === this.#status) {
      return;
    }
    this.#setStatus(status);
    this.status = status;
    this.emit<WfInstancesEventDetail>('wf-instances-change', { status });
    void this.#loadPage(false);
  }

  async #loadPage(append: boolean): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    this.requestUpdate();
    try {
      const { instances, counts } = await api.instances(
        this.#status,
        INSTANCE_PAGE_SIZE,
        append ? this.#offset : 0,
        load.signal,
      );
      if (load.signal.aborted) {
        return;
      }
      const before = append ? (this.#list ?? []) : [];
      // Die Liste kann sich zwischen zwei Seiten verschieben; dieselbe Zeile käme dann doppelt.
      const added = instances.filter((i) => !before.some((b) => b.id === i.id));
      this.#list = [...before, ...added];
      this.#offset = (append ? this.#offset : 0) + instances.length;
      this.#hasMore = instances.length === INSTANCE_PAGE_SIZE;
      this.#counts = {
        total: Object.values(counts).reduce((a, b) => a + b, 0),
        running: (counts.running ?? 0) + (counts.waiting_event ?? 0) + (counts.waiting_timer ?? 0),
      };
      this.#loadError = null;
      if (!append) {
        this.#reloadHistory();
      } else if (!this.#hasMore && added[0] !== undefined) {
        this.requestUpdate(); // Sonst sucht `moveFocus` die Zeile, bevor sie da ist.
        this.moveFocus(`[data-instance="${CSS.escape(added[0].id)}"] [data-history]`);
      }
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#loadError = { text: this.errorText(WfApiError.from(error)), append };
    }
    this.#load = null;
    this.requestUpdate();
  }

  /** Nur Zierde: Lässt der Host `GET /workflows` nicht zu, stimmt die Liste trotzdem. */
  async #loadColors(): Promise<void> {
    const { signal } = this.#life;
    try {
      const { definitions } = (await this.#api?.definitions(signal)) ?? { definitions: [] };
      if (!signal.aborted) {
        this.#colors = new Map(
          definitions.flatMap((d) =>
            (d.structure?.steps ?? []).map((s) => [`${d.id}|${s.name}`, stepColor(s.kind)]),
          ),
        );
        this.requestUpdate();
      }
    } catch {
      // Dann bleiben die Schritte ohne Farbe.
    }
  }

  #toggle(id: string): void {
    this.#historyLoad?.abort();
    this.#open = this.#open?.id === id ? null : { id, entries: null, error: null };
    this.requestUpdate();
    void this.#loadHistory();
  }

  #reloadHistory(): void {
    if (this.#open !== null && !this.#list?.some((i) => i.id === this.#open?.id)) {
      this.#open = null;
    }
    void this.#loadHistory();
  }

  async #loadHistory(): Promise<void> {
    const api = this.#api;
    const open = this.#open;
    if (api === null || open === null) {
      return;
    }
    this.#historyLoad?.abort();
    const { signal } = (this.#historyLoad = new AbortController());
    open.error = null;
    this.requestUpdate();
    try {
      const { history } = await api.instanceHistory(open.id, signal);
      if (!signal.aborted) {
        open.entries = history;
      }
    } catch (error) {
      if (!signal.aborted) {
        open.error = this.errorText(WfApiError.from(error));
      }
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Abbrechen und Fortsetzen

  /** Mit Rückfrage; rückgängig machen lässt es sich nicht. */
  async #askCancel(i: InstanceSummary): Promise<void> {
    await this.#ask('cancel', i, () =>
      this.#act(i.id, async (api) => {
        await api.cancelInstance(i.id);
        return 'instances.cancelled';
      }),
    );
  }

  /** Mit Rückfrage: Die gescheiterte Aktion läuft nochmals und kann schon etwas bewirkt haben. */
  async #askResume(i: InstanceSummary): Promise<void> {
    await this.#ask('resume', i, () =>
      this.#act(i.id, async (api) => {
        const brief = await api.resumeInstance?.(i.id);
        return brief?.status === 'failed' ? 'instances.resumed.failed' : 'instances.resumed';
      }),
    );
  }

  async #ask(what: string, i: InstanceSummary, act: () => Promise<void>): Promise<void> {
    if (this.#busy.has(i.id)) {
      return;
    }
    const { signal } = this.#life;
    const ok = await this.#confirm.ask({
      title: this.t(`instances.${what}.title`),
      text: this.t(`instances.${what}.text`, { id: i.subjectId ?? i.id, step: i.currentStep }),
      confirm: this.t(`instances.${what}.confirm`),
      // Ein fehlgeschlagener läuft nicht mehr weiter.
      cancel: this.t(
        what === 'cancel' && i.status === 'failed'
          ? 'instances.cancel.keepFailed'
          : `instances.${what}.keep`,
      ),
    });
    if (ok && !signal.aborted) {
      await act();
    }
  }

  /** `send` nennt die Meldung nach dem Erfolg. */
  async #act(id: string, send: (api: WfInstancesApi) => Promise<string>): Promise<void> {
    const api = this.#api;
    const { signal } = this.#life;
    if (api === null || this.#busy.has(id)) {
      return;
    }
    this.#busy.add(id);
    this.#actionError = null;
    this.#notice = null;
    this.requestUpdate();
    let error: WfApiError | null = null;
    let notice = '';
    try {
      notice = await send(api);
    } catch (e) {
      error = WfApiError.from(e);
    }
    this.#busy.delete(id);
    if (!signal.aborted) {
      if (error === null) {
        this.#notice = this.t(notice);
      } else {
        // Bei 409 steht der Durchlauf schon anders da; nochmals versuchen hilft nicht.
        this.#actionError = {
          text: this.errorText(error),
          retry: error.status === 409 ? null : () => this.#act(id, send),
        };
      }
      this.requestUpdate();
    }
    // Auch nach einem Umhängen (Turbo) und bei 409: Der Stand ist dann ein anderer.
    if (error === null || error.status === 409) {
      await this.#loadPage(false);
      if (error === null && !signal.aborted) {
        // Knopf oder ganze Zeile sind verschwunden.
        this.moveFocus(`[data-instance="${CSS.escape(id)}"] [data-history]`, 'h2');
      }
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const loading = this.#load !== null;
    const loadError = this.#loadError;
    const actionError = this.#actionError;
    const retry = actionError?.retry ?? null;
    return html`
      ${this.renderBanner(loadError?.text ?? null, () => this.#loadPage(loadError?.append ?? false))}
      ${this.renderBanner(actionError?.text ?? null, retry)}
      ${this.#notice === null ? nothing : html`<p part="notice" role="status">${this.#notice}</p>`}
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${loading ? 'true' : nothing}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t('instances.label')}</h2>
        <div class="bar" part="bar">
          <div class="filters" part="filters" role="group" aria-label=${this.t('instances.filter')}>
            ${[null, ...INSTANCE_STATUSES].map((s) => this.#renderFilter(s))}
          </div>
          <button type="button" part="button" data-refresh @click=${() => void this.refresh()}>
            ${this.t('action.refresh')}
          </button>
        </div>
        ${
          this.#list !== null
            ? this.#renderList(this.#list)
            : loadError === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : nothing
        }
      </section>
      ${this.#confirm.render()}
    `;
  }

  #renderFilter(status: InstanceStatus | null): TemplateResult {
    return html`<button
      type="button"
      part="button button-filter"
      data-status=${status ?? 'all'}
      aria-pressed=${status === this.#status ? 'true' : 'false'}
      @click=${() => this.#filter(status)}
    >
      ${
        status === null
          ? this.t('instances.filter.all')
          : html`<span class="dot" data-kind=${KINDS[status]} aria-hidden="true"></span>${this.t(
                `status.instance.${status}`,
              )}`
      }
    </button>`;
  }

  #renderList(list: readonly InstanceSummary[]): TemplateResult {
    if (list.length === 0) {
      return html`<p part="text">
          ${this.t(this.#status === null ? 'instances.empty' : 'instances.emptyFiltered')}
        </p>
        ${this.#renderCounts()}`;
    }
    // Rollen ausdrücklich: Mit `display: block` verlieren Tabellen in manchen Browsern ihre Bedeutung.
    return html`<table part="table" role="table" aria-labelledby="title">
        <thead role="rowgroup">
          <tr role="row">
            ${['workflow', 'subject', 'step', 'status', 'next', 'updated', 'history'].map(
              (c) => html`<th role="columnheader" scope="col">${this.t(`instances.col.${c}`)}</th>`,
            )}
          </tr>
        </thead>
        <tbody role="rowgroup">
          ${repeat(
            list,
            (i) => i.id,
            (i) => this.#renderRow(i),
          )}
        </tbody>
      </table>
      ${
        this.#hasMore
          ? html`<button
              type="button"
              class="more"
              part="button button-more"
              data-more
              aria-disabled=${this.#load === null ? nothing : 'true'}
              @click=${() => {
                if (this.#load === null) {
                  void this.#loadPage(true);
                }
              }}
            >
              ${this.t('instances.more')}
            </button>`
          : nothing
      }
      ${this.#renderCounts()}`;
  }

  #renderCounts(): TemplateResult | typeof nothing {
    return this.#counts === null
      ? nothing
      : html`<p class="hint" part="hint" role="status">
          ${this.t('instances.footer', this.#counts)}
        </p>`;
  }

  #renderRow(i: InstanceSummary): TemplateResult {
    const open = this.#open?.id === i.id ? this.#open : null;
    const historyId = `history-${encodeURIComponent(i.id)}`; // Eine ID darf keine Leerzeichen enthalten.
    const name = `${i.definitionName} ${i.subjectId ?? i.id}`;
    const color = this.#colors.get(`${i.definitionId}|${i.currentStep}`) ?? 'neutral';
    return html`<tr role="row" part="row" data-instance=${i.id}>
        ${this.#cell(
          'workflow',
          html`<strong part="name">${i.definitionName}</strong>
            <span class="hint" part="hint">${i.definitionId} · v${i.definitionVersion}</span>`,
        )}
        ${this.#cell('subject', html`${i.subjectId ?? '—'}`)}
        ${this.#cell(
          'step',
          html`<span class="square" data-kind=${color} aria-hidden="true"></span>${i.currentStep}`,
        )}
        ${this.#cell(
          'status',
          html`<span class="pill" part="pill" data-kind=${KINDS[i.status]}
              ><span class="dot" aria-hidden="true"></span>${this.t(
                `status.instance.${i.status}`,
              )}</span
            >
            ${
              i.status === 'failed' && i.lastError
                ? html`<span class="error" part="error" data-error>${i.lastError}</span>`
                : nothing
            }
            ${
              i.tasks
                ? html`<span class="hint" part="hint" data-tasks
                    >${this.t('instances.tasks', {
                      done: String(i.tasks.done),
                      total: String(i.tasks.total),
                    })}</span
                  >`
                : nothing
            }
            ${
              i.blockedSince
                ? html`<span class="error" part="error" data-blocked
                    >${this.t('instances.blocked', { since: this.dateTime(i.blockedSince) })}</span
                  >`
                : nothing
            }`,
        )}
        ${this.#cell('next', html`${i.wakeAt ? this.dateTime(i.wakeAt) : '—'}`)}
        ${this.#cell('updated', html`${this.dateTime(i.updatedAt)}`)}
        <td role="cell">
          <div class="row-actions" part="actions">
            ${
              i.status === 'waiting_event' && this.instanceUrl
                ? html`<a
                    class="open"
                    part="link"
                    data-edit
                    href=${fillUrl(this.instanceUrl, i.id)}
                    aria-label=${`${this.t('instances.edit')}: ${name}`}
                    >${this.t('instances.edit')}</a
                  >`
                : nothing
            }
            <button
              type="button"
              class="link open"
              part="button button-history"
              data-history
              aria-expanded=${open === null ? 'false' : 'true'}
              aria-controls=${open === null ? nothing : historyId}
              aria-label=${`${this.t('instances.history')}: ${name}`}
              @click=${() => this.#toggle(i.id)}
            >
              ${this.t('instances.history')}
            </button>
          </div>
        </td>
      </tr>
      ${
        open === null
          ? nothing
          : html`<tr role="row" class="history-row" id=${historyId}>
              <td role="cell" colspan="7">
                <div class="history" part="history">
                  <h3 part="subtitle">${this.t('instances.history.title')}</h3>
                  ${this.#renderHistory(open)} ${this.#renderActions(i)}
                </div>
              </td>
            </tr>`
      }`;
  }

  #renderActions(i: InstanceSummary): TemplateResult | typeof nothing {
    const resumable = canResume(i);
    if (isFinished(i) && !resumable) {
      return nothing;
    }
    const busy = this.#busy.has(i.id) ? 'true' : nothing;
    return html`<div class="row-actions" part="actions">
      ${
        resumable && this.#api?.resumeInstance !== undefined
          ? html`<button
              type="button"
              part="button button-resume"
              data-resume-instance
              aria-disabled=${busy}
              @click=${() => void this.#askResume(i)}
            >
              ${this.t('instances.resume')}
            </button>`
          : nothing
      }
      <button
        type="button"
        class="danger"
        part="button button-danger"
        data-cancel-instance
        aria-disabled=${busy}
        @click=${() => void this.#askCancel(i)}
      >
        ${this.t('instances.cancel')}
      </button>
    </div>`;
  }

  #cell(column: string, value: TemplateResult): TemplateResult {
    return html`<td role="cell">
      <div class="labelled">
        <span class="col">${this.t(`instances.col.${column}`)}</span>
        <div>${value}</div>
      </div>
    </td>`;
  }

  #renderHistory({ entries, error }: OpenHistory): TemplateResult {
    if (error !== null) {
      return this.renderBanner(error, () => this.#loadHistory()) as TemplateResult;
    }
    if (entries === null) {
      return html`<p class="hint" part="hint">${this.t('instances.history.loading')}</p>`;
    }
    if (entries.length === 0) {
      return html`<p class="hint" part="hint">${this.t('instances.history.empty')}</p>`;
    }
    return html`<ol part="list">
      ${describeHistory(entries, (key, params) => this.t(key, params)).map(
        (line) =>
          html`<li part="item">
            <span class="hint" part="hint">${this.dateTime(line.at)}</span>
            <span class=${line.error ? 'error' : nothing} part=${line.error ? 'error' : 'text'}
              >${line.text}</span
            >
          </li>`,
      )}
    </ol>`;
  }
}
