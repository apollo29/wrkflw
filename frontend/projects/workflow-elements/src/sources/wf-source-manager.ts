import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { MESSAGES_ADMIN } from '../admin/messages.de';
import { adminStyles } from '../admin/styles';
import { WfApiError, type WfDataSourcesApi } from '../api';
import { ConfirmController } from '../confirm';
import { WfElement } from '../element';
import { Fields, syncSelects, type Translate } from '../form/fields';
import { formStyles } from '../form/styles';
import { MESSAGES_ELEMENTS_DE } from '../messages.de';
import { baseStyles, listStyles } from '../styles';
import { UnsavedController } from '../unsaved';
import { ConnectionForm } from './connection-form';
import { EndpointForm } from './endpoint-form';
import { ModelForm } from './model-form';
import type { SourceArea, SourceForm, SourceHost, SourceLists } from './source-form';
import { TriggerForm } from './trigger-form';

const MESSAGES = { ...MESSAGES_ELEMENTS_DE, ...MESSAGES_ADMIN };

/** Nutzlast von `wf-source-change`, z. B. um die Adresse der Seite anzupassen. */
export interface WfSourceEventDetail {
  readonly area: SourceArea;
  /** Name des Eintrags; `null`, wenn keiner oder ein noch nicht gespeicherter offen ist. */
  readonly sourceId: string | null;
}

interface Item {
  readonly id: string;
  readonly title: string;
  readonly sub: string;
}

interface Lists extends SourceLists {
  readonly items: readonly Item[];
}

interface Area {
  /** Texte heissen `sources.<texts>.…`. */
  readonly texts: string;
  readonly hint?: string;
  lists(api: WfDataSourcesApi, signal: AbortSignal, t: Translate): Promise<Lists>;
  load(
    host: SourceHost,
    api: WfDataSourcesApi,
    id: string,
    signal: AbortSignal,
  ): Promise<SourceForm>;
  create(host: SourceHost): SourceForm;
}

const AREAS: Readonly<Record<SourceArea, Area>> = {
  connections: {
    texts: 'connection',
    async lists(api, signal) {
      const { connections } = await api.connections(signal);
      return {
        connections,
        items: connections.map((c) => ({ id: c.id, title: c.name, sub: c.id })),
      };
    },
    load: async (host, api, id, signal) =>
      new ConnectionForm(host, await api.connection(id, signal)),
    create: (host) => new ConnectionForm(host, null),
  },
  models: {
    texts: 'model',
    hint: 'sources.model.hostHint',
    async lists(api, signal, t) {
      const [{ models }, { connections }] = await Promise.all([
        api.restModels(signal),
        api.connections(signal),
      ]);
      const items = models.map((m) => ({
        id: m.name,
        title: m.label,
        sub: t('sources.model.via', { name: m.name, connection: m.connection }),
      }));
      return { connections, items };
    },
    load: async (host, api, id, signal) => new ModelForm(host, await api.restModel(id, signal)),
    create: (host) => new ModelForm(host, null),
  },
  endpoints: {
    texts: 'endpoint',
    hint: 'sources.endpoint.listHint',
    async lists(api, signal) {
      const [{ endpoints }, { connections }] = await Promise.all([
        api.endpoints(signal),
        api.connections(signal),
      ]);
      const items = endpoints.map((e) => ({
        id: e.name,
        title: e.label,
        sub: `${e.method} ${e.path} · ${e.connection}`,
      }));
      return { connections, items };
    },
    load: async (host, api, id, signal) => new EndpointForm(host, await api.endpoint(id, signal)),
    create: (host) => new EndpointForm(host, null),
  },
  triggers: {
    texts: 'trigger',
    async lists(api, signal, t) {
      const [{ triggers }, { models }, { definitions: workflows }] = await Promise.all([
        api.triggers(signal),
        api.dataModels(false, signal),
        api.definitions(signal),
      ]);
      const items = triggers.map((x) => ({
        id: x.id,
        title: x.name,
        sub: t('sources.trigger.via', { model: x.model, workflow: x.definitionId }),
      }));
      return { models, workflows, items };
    },
    load: async (host, api, id, signal) => new TriggerForm(host, await api.trigger(id, signal)),
    create: (host) => new TriggerForm(host, null),
  },
};
const AREA_NAMES = Object.keys(AREAS) as SourceArea[];

/** Unbekanntes heisst «Verbindungen», wie ohne Angabe. */
const asArea = (value: string | null): SourceArea =>
  AREA_NAMES.find((a) => a === value) ?? 'connections';

/**
 * `<wf-source-manager api-base="/api/wrkflw">`: Verbindungen, Datenmodelle und Endpunkte, über
 * die Abläufe fremde Dienste erreichen, und Trigger, die Abläufe starten. Die API verlangt das Admin-Recht.
 *
 * **Zugangsdaten** zeigt das Element nie, nur ob welche hinterlegt sind. Eingegebene gehen einmal an die
 * API und stehen sonst nirgends: nicht in Attributen, Ereignissen oder Meldungen.
 *
 * `area` und `source-id` nennen, was offen ist; das Element führt sie nach. Offene Änderungen schützt es
 * wie `<wf-publication-manager>`.
 *
 * @fires wf-source-change - anderer Bereich oder Eintrag offen, oder ein Wechsel des Hosts wurde
 * abgelehnt; {@link WfSourceEventDetail} nennt, was offen ist
 */
export class WfSourceManager extends WfElement {
  static override readonly styles = [baseStyles, listStyles, formStyles, adminStyles];

  static override readonly properties = {
    area: { reflect: true },
    sourceId: { attribute: 'source-id', reflect: true },
  };

  declare area: string | null;
  declare sourceId: string | null;

  readonly #confirm = new ConfirmController(this);
  readonly #unsaved = new UnsavedController(this, {
    ask: () =>
      this.#confirm.ask({
        title: this.t('dialog.unsaved.title'),
        text: this.t('sources.switch.text'),
        confirm: this.t('dialog.unsaved.discard'),
        cancel: this.t('action.cancel'),
      }),
    discard: () => this.#close(),
  });
  #api: WfDataSourcesApi | null = null;
  #listLoad: AbortController | null = null;
  #load: AbortController | null = null;
  /** Hat die Host-App Datenquellen eingerichtet? `null`, solange das offen ist. */
  #available: boolean | null = null;
  /** Was offen ist oder gerade lädt; weichen die Attribute ab, hat der Host sie geändert. */
  #area: SourceArea = 'connections';
  #id: string | null = null;
  #lists: Lists | null = null;
  #form: SourceForm | null = null;
  /** Eine Rückfrage zum Wechsel ist offen. */
  #switching: 'host' | 'user' | null = null;
  #listError: string | null = null;
  #loadError: string | null = null;
  #notice: { readonly ok: boolean; readonly text: string } | null = null;

  readonly #host: SourceHost;

  constructor() {
    super();
    this.area = null;
    this.sourceId = null;
    const api = (): WfDataSourcesApi | null => this.#api;
    const lists = (): SourceLists => this.#lists ?? {};
    const listsFailed = (): boolean => this.#listError !== null;
    const t: SourceHost['t'] = (key, params) => this.t(key, params);
    this.#host = {
      get api() {
        return api();
      },
      get lists() {
        return lists();
      },
      get listsFailed() {
        return listsFailed();
      },
      t,
      fields: new Fields(t, (...to) => this.moveFocus(...to)),
      update: () => this.requestUpdate(),
      notify: (form, notice) => {
        if (form === this.#form) {
          this.#notice = notice;
          this.requestUpdate();
        }
      },
      save: () => void this.save(),
      track: (work) => this.#unsaved.track(work),
      saved: (form, wasNew) => this.#saved(form, wasNew),
      errorText: (error) => this.errorText(error),
      dateTime: (iso) => this.dateTime(iso),
      banner: (error, retry) => this.renderBanner(error, retry),
      link: (area, id) => {
        const known = AREA_NAMES.find((a) => a === area);
        return known === undefined ? null : () => void this.#go(known, id, false, true);
      },
    };
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES;
  }

  protected override get loaded(): boolean {
    return this.#lists !== null;
  }

  /** Gibt es Änderungen, die noch nicht gespeichert sind? */
  override get dirty(): boolean {
    return this.#form?.dirty ?? false;
  }

  protected override get entered(): boolean {
    return this.#form?.entered ?? false;
  }

  /** Speichert den offenen Eintrag; `false`, wenn es nicht geklappt hat. */
  save(): Promise<boolean> {
    return this.#unsaved.save(async () => (await this.#form?.save()) ?? false);
  }

  /** Holt Liste, Verwendung und Protokoll neu; offene Eingaben bleiben. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#listLoad?.abort();
    const { signal } = (this.#listLoad = new AbortController());
    try {
      const { dataSources: available = false } = await api.capabilities(signal);
      if (signal.aborted) {
        return;
      }
      this.#listError = null;
      this.#available = available;
      this.requestUpdate();
      if (!available) {
        return;
      }
      if (this.#form !== null) {
        this.#form.loadDetails();
      } else if (this.#load === null) {
        void this.#loadForm();
      }
      const lists = await AREAS[this.#area].lists(api, signal, this.#host.t);
      if (signal.aborted) {
        return;
      }
      this.#lists = lists;
      this.#form?.follow();
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.#listError = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override forget(): void {
    this.#confirm.close();
    this.#close();
    this.#available = null;
    this.#lists = null;
    this.#notice = null;
  }

  protected override start(): void {
    this.stop();
    this.#listError = null;
    this.#api = this.connect();
    if (!this.dirty) {
      this.#setArea(asArea(this.area));
      this.#id = this.sourceId || null;
      this.#form = null;
      this.#loadError = null;
    }
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#listLoad?.abort();
    this.#listLoad = null;
    this.#load?.abort();
    this.#load = null;
    // Bleibt für ein Umhängen erhalten, aber ohne eingegebene Zugangsdaten.
    this.#form?.close();
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    syncSelects(this.renderRoot);
    if (asArea(this.area) !== this.#area || (this.sourceId || null) !== this.#id) {
      if (this.#switching === null) {
        void this.#go(asArea(this.area), this.sourceId || null);
      }
    } else if (this.#switching === 'host' && this.#unsaved.asking) {
      // Der Host ist zurück beim offenen Eintrag; die Rückfrage hat keinen Anlass mehr.
      this.#confirm.close();
    }
  }

  // ------------------------------------------------------------ Auswahl

  #setArea(area: SourceArea): void {
    if (area !== this.#area) {
      this.#area = area;
      this.#lists = null;
    }
  }

  #close(): void {
    this.#form?.close();
    this.#form = null;
  }

  /** Öffnet einen Eintrag, einen neuen (`isNew`) oder keinen; fragt vorher nach offenen Änderungen. */
  async #go(area: SourceArea, id: string | null, isNew = false, byUser = false): Promise<void> {
    const before = this.#id;
    this.#switching = byUser ? 'user' : 'host';
    const ok = await this.#unsaved.mayDiscard();
    this.#switching = null;
    if (!ok) {
      this.#reflect();
      if (!byUser || this.#id !== before) {
        this.#changed(); // Der Host hatte gewechselt, z. B. über «Zurück»; seine Adresse stimmt nicht.
      }
      return;
    }
    if (!byUser) {
      // Während der Rückfrage kann der Host weitergewechselt haben, z. B. über «Vorwärts».
      area = asArea(this.area);
      id = this.sourceId || null;
    }
    const otherArea = area !== this.#area;
    this.#close();
    this.#setArea(area);
    this.#id = id;
    this.#notice = null;
    this.#form = isNew ? AREAS[area].create(this.#host) : null;
    this.#reflect();
    if (byUser) {
      this.#changed();
    }
    if (otherArea) {
      this.#listError = null;
      void this.refresh();
    }
    await this.#loadForm();
    if (byUser && (isNew || id !== null)) {
      this.moveFocus('#source-title');
    }
  }

  /** Führt die Attribute nach, ohne erneut zu laden. */
  #reflect(): void {
    this.area = this.#area;
    this.sourceId = this.#id;
    this.requestUpdate();
  }

  /** Neu gespeichert: Das Element bleibt dabei, ausser ein Wechsel wartet schon. */
  #keep(): void {
    if (this.#switching === null) {
      this.#reflect();
      this.#changed();
    }
  }

  #changed(): void {
    this.emit<WfSourceEventDetail>('wf-source-change', { area: this.#area, sourceId: this.#id });
  }

  async #loadForm(): Promise<void> {
    this.#load?.abort();
    this.#load = null;
    this.#loadError = null;
    this.requestUpdate();
    const api = this.#api;
    const id = this.#id;
    if (api === null || id === null || this.#available !== true) {
      return;
    }
    const { signal } = (this.#load = new AbortController());
    try {
      const form = await AREAS[this.#area].load(this.#host, api, id, signal);
      if (signal.aborted) {
        return;
      }
      this.#form = form;
      form.loadDetails();
      form.follow();
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.#loadError = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Bearbeiten

  #saved(form: SourceForm, wasNew: boolean): void {
    if (form === this.#form) {
      this.#notice = { ok: true, text: this.t('sources.saved', { id: form.id ?? '' }) };
      if (wasNew) {
        this.#id = form.id;
        this.#keep();
      }
    }
    void this.refresh();
  }

  async #remove(form: SourceForm): Promise<void> {
    const api = this.#api;
    const { id } = form;
    if (id === null) {
      return;
    }
    const ok = await this.#confirm.ask({
      title: this.t('sources.delete.title', { id }),
      text: this.t('sources.delete.text'),
      confirm: this.t('action.delete'),
      cancel: this.t('action.cancel'),
    });
    if (!ok || api === null) {
      return;
    }
    this.#notice = null;
    try {
      await form.remove(api, id);
    } catch (e) {
      const error = WfApiError.from(e);
      // Die Engine nennt unter dem Eintrag selbst, wer ihn verwendet.
      const reasons = Object.values(error.fields).flat().join(' ');
      this.#host.notify(form, { ok: false, text: reasons || this.errorText(error) });
      return;
    }
    if (form === this.#form) {
      this.#close();
      this.#id = null;
      this.#notice = { ok: true, text: this.t('sources.deleted', { id }) };
      this.#reflect();
      this.#changed();
      this.moveFocus('h2');
    }
    void this.refresh();
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    return html`
      ${this.renderDiscarded()} ${this.renderBanner(this.#listError, () => this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t('sources.title')}</h2>
        ${
          this.#available === true
            ? this.#renderLayout()
            : this.#available === null && this.#listError === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : html`<p part="text" data-unavailable>${this.t('sources.unavailable')}</p>
                  ${
                    this.#available === false
                      ? html`<p class="hint" part="hint">${this.t('sources.unavailable.hint')}</p>`
                      : nothing
                  }`
        }
      </section>
      ${this.#confirm.render()}
    `;
  }

  #renderLayout(): TemplateResult {
    const { texts, hint } = AREAS[this.#area];
    const form = this.#form;
    return html`<div class="areas" part="areas" role="group" aria-label=${this.t('sources.area')}>
        ${AREA_NAMES.map(
          (area) =>
            html`<button
              type="button"
              part="button button-area"
              data-area=${area}
              aria-pressed=${area === this.#area ? 'true' : 'false'}
              @click=${() => {
                if (area !== this.#area) {
                  void this.#go(area, null, false, true);
                }
              }}
            >
              ${this.t(`sources.area.${area}`)}
            </button>`,
        )}
      </div>
      <div class="layout" part="layout">
        <div>
          ${this.#renderList()}
          <button
            type="button"
            class="add"
            part="button button-new"
            data-new
            @click=${() => void this.#go(this.#area, null, true, true)}
          >
            ${this.t(`sources.${texts}.new`)}
          </button>
          ${hint === undefined ? nothing : html`<p class="hint" part="hint">${this.t(hint)}</p>`}
        </div>
        <div>
          ${this.#renderNotice()} ${this.renderBanner(this.#loadError, () => this.#loadForm())}
          ${
            form !== null
              ? form.render(() => void this.#remove(form))
              : this.#loadError !== null
                ? nothing
                : html`<p class="hint" part="hint">
                    ${this.t(this.#id === null ? 'sources.none' : 'runner.loading')}
                  </p>`
          }
        </div>
      </div>`;
  }

  #renderList(): TemplateResult | typeof nothing {
    const items = this.#lists?.items;
    if (items === undefined) {
      return this.#listError === null
        ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
        : nothing;
    }
    if (items.length === 0) {
      return html`<p class="hint" part="hint">
        ${this.t(`sources.${AREAS[this.#area].texts}.empty`)}
      </p>`;
    }
    return html`<ul part="list">
      ${repeat(
        items,
        (item) => item.id,
        (item) =>
          html`<li part="item">
            <button
              type="button"
              class="link open"
              part="link"
              data-source=${item.id}
              aria-current=${item.id === this.#id ? 'true' : nothing}
              @click=${() => void this.#go(this.#area, item.id, false, true)}
            >
              ${item.title}
            </button>
            <span class="hint mono" part="hint">${item.sub}</span>
          </li>`,
      )}
    </ul>`;
  }

  #renderNotice(): TemplateResult | typeof nothing {
    return this.#notice === null
      ? nothing
      : this.#notice.ok
        ? html`<p part="notice" role="status">${this.#notice.text}</p>`
        : html`<div class="banner" part="banner" role="alert">${this.#notice.text}</div>`;
  }
}
