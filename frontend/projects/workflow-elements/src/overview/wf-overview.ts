import { html, nothing, svg, type TemplateResult } from 'lit';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import { activeVersionOf } from '../../../workflow-client/src/lib/api/active-version';
import type {
  DefinitionStatus,
  DefinitionStructure,
  DefinitionSummary,
  VersionSummary,
} from '../../../workflow-client/src/lib/api/models';
import { thumbnailLayout } from '../../../workflow-client/src/lib/overview/thumbnail';
import { WfApiError, type WfOverviewApi } from '../api';
import { ConfirmController } from '../confirm';
import { deleteQuestion, deleteRefusal, type WfDefinitionDeletedDetail } from '../delete-workflow';
import { WfElement } from '../element';
import { baseStyles, listStyles } from '../styles';
import { fillUrl } from '../urls';
import { overviewStyles } from './styles';

type Filter = 'all' | DefinitionStatus;
const FILTERS: readonly Filter[] = ['all', 'active', 'draft', 'inactive'];

/** Ältere Versionen eines aufgeklappten Ablaufs; `list` fehlt, solange sie laden. */
interface Versions {
  readonly list?: readonly VersionSummary[];
  readonly error?: string;
}

/**
 * `<wf-overview api-base="/api/wrkflw">`: alle Abläufe mit Status, Durchläufen und älteren
 * Versionen (E-60 bis E-68). Der Zugang braucht das Admin-Recht der Engine-API.
 *
 * Wohin es weitergeht, bestimmt der Host mit Adressen; ohne sie stehen nur Texte da:
 * `editor-url="/workflows/{id}"`, `version-url="/workflows/{id}/v/{version}"`,
 * `new-url="/workflows/neu"`. `hide-delete` blendet «Workflow löschen» aus.
 *
 * @fires wf-definition-deleted - gelöscht, {@link WfDefinitionDeletedDetail}
 */
export class WfOverview extends WfElement {
  static override readonly styles = [baseStyles, listStyles, overviewStyles];

  static override readonly properties = {
    editorUrl: { attribute: 'editor-url' },
    versionUrl: { attribute: 'version-url' },
    newUrl: { attribute: 'new-url' },
    hideDelete: { type: Boolean, attribute: 'hide-delete' },
  };

  declare editorUrl: string | null;
  declare versionUrl: string | null;
  declare newUrl: string | null;
  /** Blendet «Workflow löschen» aus. */
  declare hideDelete: boolean;

  readonly #confirm = new ConfirmController(this);
  #api: WfOverviewApi | null = null;
  /** Endet mit dem Element, damit späte Antworten nichts mehr anzeigen. */
  #life = new AbortController();
  #load: AbortController | null = null;
  #all: readonly DefinitionSummary[] | null = null;
  #error: string | null = null;
  #notice: { readonly ok: boolean; readonly text: string } | null = null;
  #deleting = false;
  #query = '';
  #filter: Filter = 'all';
  /** Aufgeklappte Abläufe. */
  readonly #open = new Map<string, Versions>();

  constructor() {
    super();
    this.editorUrl = null;
    this.versionUrl = null;
    this.newUrl = null;
    this.hideDelete = false;
  }

  protected override get loaded(): boolean {
    return this.#all !== null;
  }

  /** Holt die Übersicht neu. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    try {
      const { definitions } = await api.definitions(load.signal);
      if (load.signal.aborted) {
        return;
      }
      this.#all = definitions;
      this.#error = null;
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#error = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  /** Meldet einen Workflow als gelöscht, etwa wenn der Host vom Editor hierher führt. */
  showDeleted(name: string): void {
    this.#notice = { ok: true, text: this.t('workflow.delete.done', { name }) };
    this.requestUpdate();
    this.moveFocus('h2');
    this.#showNotice();
  }

  protected override forget(): void {
    this.#confirm.close();
    this.#all = null;
    this.#open.clear();
    this.#notice = null;
  }

  protected override start(): void {
    this.stop();
    this.#error = null;
    this.#life = new AbortController();
    this.#api = this.connect();
    void this.refresh();
    for (const id of this.#open.keys()) {
      void this.#loadVersions(id);
    }
  }

  protected override stop(): void {
    this.#api = null;
    this.#life.abort();
    this.#load?.abort();
    this.#load = null;
  }

  async #loadVersions(id: string): Promise<void> {
    const { signal } = this.#life;
    if (this.#api === null) {
      return;
    }
    let result: Versions;
    try {
      const { versions } = await this.#api.versions(id, signal);
      result = { list: versions.filter((v) => v.deleteBlockedBy !== 'latest') };
    } catch (error) {
      result = { error: this.errorText(WfApiError.from(error)) };
    }
    if (!signal.aborted && this.#open.has(id)) {
      this.#open.set(id, result);
      this.requestUpdate();
    }
  }

  #toggle(id: string): void {
    if (!this.#open.delete(id)) {
      this.#open.set(id, {});
      void this.#loadVersions(id);
    }
    this.requestUpdate();
  }

  /** Entfernen mit Rückfrage (9.14); rückgängig machen lässt es sich nicht. */
  async #remove(id: string, version: number): Promise<void> {
    const { signal } = this.#life;
    const api = this.#api;
    const ok = await this.#confirm.ask({
      title: this.t('overview.version.confirm.title', { version }),
      text: this.t('overview.version.confirm.text', { id, version }),
      confirm: this.t('overview.version.remove', { version }),
      cancel: this.t('action.cancel'),
    });
    if (!ok || api === null || signal.aborted) {
      return;
    }
    this.#notice = null;
    try {
      await api.deleteVersion(id, version);
      this.#notice = { ok: true, text: this.t('overview.version.removed', { id, version }) };
    } catch (error) {
      this.#notice = { ok: false, text: this.errorText(WfApiError.from(error)) };
    }
    if (signal.aborted) {
      this.#notice = null;
      return;
    }
    this.requestUpdate();
    await Promise.all([this.#loadVersions(id), this.refresh()]);
    // Der Knopf ist mit seiner Zeile verschwunden.
    this.moveFocus(`[data-toggle="${CSS.escape(id)}"]`, 'h2');
    this.#showNotice();
  }

  /** Löscht den Ablauf mit allen Versionen, nach Rückfrage zum Stand von jetzt. */
  async #delete({ id, name }: DefinitionSummary): Promise<void> {
    const { signal } = this.#life;
    const api = this.#api;
    if (api?.deleteDefinition === undefined || api.definition === undefined || this.#deleting) {
      return;
    }
    this.#deleting = true;
    this.#notice = null;
    this.requestUpdate();
    let deleted = false;
    try {
      const { revision, totalInstances } = await api.definition(id, signal);
      const t = this.t.bind(this);
      if (
        signal.aborted ||
        !(await this.#confirm.ask(deleteQuestion(t, name, totalInstances ?? 0)))
      ) {
        return;
      }
      await api.deleteDefinition(id, revision ?? '');
      deleted = true;
    } catch (e) {
      const error = WfApiError.from(e);
      // Schon weg, etwa weil die Antwort eines ersten Versuchs verloren ging.
      deleted = error.status === 404;
      if (!deleted) {
        const text = deleteRefusal(this.t.bind(this), error) ?? this.errorText(error);
        this.#notice = { ok: false, text };
      }
    } finally {
      this.#deleting = false;
      this.requestUpdate();
    }
    if (deleted) {
      this.emit<WfDefinitionDeletedDetail>('wf-definition-deleted', { definitionId: id, name });
    }
    if (signal.aborted) {
      this.#notice = null;
      return;
    }
    if (deleted) {
      this.#notice = { ok: true, text: this.t('workflow.delete.done', { name }) };
      this.#open.delete(id);
    }
    await this.refresh();
    // Der Knopf ist mit seiner Zeile verschwunden; nach einer Ablehnung kann er es auch sein.
    this.moveFocus(`[data-delete="${CSS.escape(id)}"]`, 'h2');
    this.#showNotice();
  }

  /** Die Meldung steht über der Liste, der Knopf vielleicht weit unten. */
  #showNotice(): void {
    void this.updateComplete.then(() =>
      this.renderRoot.querySelector('[data-notice]')?.scrollIntoView?.({ block: 'nearest' }),
    );
  }

  #canDelete(d: DefinitionSummary): boolean {
    return (
      d.deletable === true &&
      !this.hideDelete &&
      this.settings.hideDelete !== true &&
      this.#api?.deleteDefinition !== undefined &&
      this.#api.definition !== undefined
    );
  }

  #visible(all: readonly DefinitionSummary[]): readonly DefinitionSummary[] {
    const query = this.#query.trim().toLocaleLowerCase();
    return all.filter(
      (d) =>
        (this.#filter === 'all' ||
          d.status === this.#filter ||
          (this.#filter === 'active' && activeVersionOf(d) !== null)) &&
        [d.name, d.id].some((s) => s.toLocaleLowerCase().includes(query)),
    );
  }

  /** Ein Klick auf die Zeile folgt ihrem Link (E-64); so gelten auch Turbo und Router des Hosts. */
  #openRow(event: MouseEvent): void {
    const target = event.target as Element;
    if (this.editorUrl && !target.closest('a, button')) {
      (event.currentTarget as Element).querySelector<HTMLAnchorElement>('a.open')?.click();
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const all = this.#all;
    const notice = this.#notice;
    return html`
      ${this.renderBanner(this.#error, () => this.refresh())}
      ${
        notice === null
          ? nothing
          : notice.ok
            ? html`<p part="notice" role="status" data-notice>${notice.text}</p>`
            : html`<div class="banner" part="banner" role="alert" data-notice>${notice.text}</div>`
      }
      <section
        class="card"
        part="card"
        aria-labelledby="title"
        aria-busy=${all === null && this.#error === null ? 'true' : nothing}
      >
        <h2 id="title" part="title" tabindex="-1">${this.t('overview.label')}</h2>
        ${
          this.newUrl
            ? html`<a class="open new" part="link link-new" href=${this.newUrl}
                >${this.t('overview.new')}</a
              >`
            : nothing
        }
        ${
          all !== null
            ? this.#renderList(all)
            : this.#error === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : nothing
        }
      </section>
      ${this.#confirm.render()}
    `;
  }

  #renderList(all: readonly DefinitionSummary[]): TemplateResult {
    if (all.length === 0) {
      return html`<p part="text">${this.t('overview.empty')}</p>`;
    }
    const visible = this.#visible(all);
    const count = this.t(this.editorUrl ? 'overview.footer' : 'overview.count', {
      n: visible.length,
    });
    return html`<div class="filters" part="filters">
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="query"
            >${this.t('overview.search')}</label
          >
          <input
            id="query"
            type="search"
            part="input"
            .value=${live(this.#query)}
            @input=${(e: Event) => {
              this.#query = (e.target as HTMLInputElement).value;
              this.requestUpdate();
            }}
          />
        </div>
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="filter"
            >${this.t('overview.filter')}</label
          >
          <select
            id="filter"
            part="input"
            @change=${(e: Event) => {
              this.#filter = (e.target as HTMLSelectElement).value as Filter;
              this.requestUpdate();
            }}
          >
            ${FILTERS.map(
              (f) =>
                html`<option value=${f} ?selected=${f === this.#filter}>
                  ${this.t(f === 'all' ? 'overview.filter.all' : `status.definition.${f}`)}
                </option>`,
            )}
          </select>
        </div>
      </div>
      <ul part="list">
        ${repeat(
          visible,
          (d) => d.id,
          (d) => this.#renderItem(d),
        )}
      </ul>
      <p class="hint" part="hint" role="status">
        ${visible.length === 0 ? this.t('overview.noMatch') : count}
      </p>`;
  }

  #renderItem(d: DefinitionSummary): TemplateResult {
    const open = this.#open.get(d.id);
    const older = `older-${encodeURIComponent(d.id)}`; // Eine ID darf keine Leerzeichen enthalten.
    const active = activeVersionOf(d);
    const beside = active === d.version ? null : active;
    const runs =
      d.totalInstances === 0
        ? this.t('overview.runs.none')
        : this.t('overview.runs', { running: d.runningInstances, total: d.totalInstances });
    const meta = this.t('overview.steps.meta', {
      n: d.structure?.steps.length ?? 0,
      date: this.day(d.updatedAt),
    });
    return html`<li part="item" data-workflow=${d.id}>
      <div
        class="row"
        part="row"
        ?data-linked=${Boolean(this.editorUrl)}
        @click=${(e: MouseEvent) => this.#openRow(e)}
      >
        ${this.#thumbnail(d.structure)}
        <div class="name">
          ${
            this.editorUrl
              ? html`<a class="open" part="link" href=${fillUrl(this.editorUrl, d.id)}
                  >${d.name}</a
                >`
              : html`<strong part="name">${d.name}</strong>`
          }
          <span class="hint" part="hint">${d.id}</span>
          <span part="text">${runs}</span>
          ${(d.olderRunning ?? []).map(
            (o) =>
              html`<span class="hint" part="hint"
                >${this.t('overview.runs.older', { running: o.running, version: o.version })}</span
              >`,
          )}
          <span class="hint" part="hint">${meta}</span>
        </div>
        <span>
          <span class="pill" part="pill">v${d.version}</span>
          <span class="pill ${d.status}" part="pill"
            >${this.t(`status.definition.${d.status}`)}</span
          >
          ${
            beside === null
              ? nothing
              : html`<span class="pill active" part="pill" data-active-version
                  >${this.t('overview.activeVersion', { version: beside })}</span
                >`
          }
        </span>
      </div>
      ${
        this.#canDelete(d)
          ? html`<button
              type="button"
              class="link open"
              part="button button-delete"
              data-delete=${d.id}
              aria-label=${`${d.name}: ${this.t('workflow.delete')}`}
              aria-disabled=${this.#deleting ? 'true' : nothing}
              @click=${() => void this.#delete(d)}
            >
              ${this.t('workflow.delete')}
            </button>`
          : nothing
      }
      ${
        d.olderVersions === 0
          ? nothing
          : html`<button
              type="button"
              class="link open"
              part="button button-older"
              data-toggle=${d.id}
              aria-expanded=${open === undefined ? 'false' : 'true'}
              aria-controls=${open === undefined ? nothing : older}
              aria-label=${`${d.name}: ${this.t('overview.older.long', { n: d.olderVersions })}`}
              @click=${() => this.#toggle(d.id)}
            >
              ${this.t('overview.older.long', { n: d.olderVersions })}
            </button>`
      }
      ${
        open === undefined
          ? nothing
          : html`<div id=${older} class="older" part="older">${this.#renderOlder(d, open)}</div>`
      }
    </li>`;
  }

  #renderOlder(d: DefinitionSummary, { list, error }: Versions): TemplateResult {
    if (error !== undefined) {
      return html`<p class="error" part="error" role="alert">${error}</p>`;
    }
    if (list === undefined) {
      return html`<p class="hint" part="hint">${this.t('overview.older.loading')}</p>`;
    }
    return html`<ul part="list">
      ${list.map((v) => {
        const { version } = v;
        return html`<li part="item" data-version=${version}>
          <span>
            <span class="pill" part="pill">v${version}</span>
            ${
              version === activeVersionOf(d)
                ? html`<span class="pill active" part="pill"
                    >${this.t('status.definition.active')}</span
                  >`
                : nothing
            }
            ${this.#versionRuns(v)} ·
            ${this.t('overview.version.changed', { date: this.day(v.updatedAt) })}
          </span>
          <span class="actions" part="actions">
            ${
              this.versionUrl
                ? html`<a
                    class="open"
                    part="link"
                    href=${fillUrl(this.versionUrl, d.id, version)}
                    aria-label=${`${this.t('overview.version.view')}: ${d.name} v${version}`}
                    >${this.t('overview.version.view')}</a
                  >`
                : nothing
            }
            ${
              v.deletable
                ? html`<button
                    type="button"
                    part="button button-remove"
                    data-remove
                    @click=${() => void this.#remove(d.id, version)}
                  >
                    ${this.t('overview.version.remove', { version })}
                  </button>`
                : html`<span class="hint" part="hint"
                    >${this.t(
                      v.deleteBlockedBy === 'current'
                        ? `overview.version.current.${v.status === 'active' ? 'active' : 'inactive'}`
                        : v.runningInstances > 0
                          ? 'overview.version.referencedRunning'
                          : 'overview.version.referenced',
                    )}</span
                  >`
            }
          </span>
        </li>`;
      })}
    </ul>`;
  }

  #versionRuns(v: VersionSummary): string {
    return v.totalInstances === 0
      ? this.t('overview.runs.none')
      : v.runningInstances > 0
        ? this.t('overview.version.runs.running', { n: v.runningInstances })
        : this.t('overview.version.runs.done', { n: v.totalInstances });
  }

  /** Kleines Ablaufbild ohne Text (E-63). */
  #thumbnail(structure: DefinitionStructure | null): TemplateResult {
    const { width, paths, squares, steps, branches } = thumbnailLayout(structure);
    return html`<svg
      part="thumbnail"
      viewBox="0 0 ${width} 40"
      preserveAspectRatio="xMinYMid meet"
      role="img"
      aria-label=${this.t(branches === 0 ? 'overview.thumb.altNone' : 'overview.thumb.alt', {
        steps,
        branches,
      })}
    >
      ${paths.map((d) => svg`<path d=${d} />`)}
      ${squares.map(
        (s) => svg`<rect class=${s.kind} x=${s.x} y=${s.y} width="8" height="8" rx="2" />`,
      )}
    </svg>`;
  }
}
