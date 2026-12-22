import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import { repeat } from 'lit/directives/repeat.js';
import type {
  DefinitionVersion,
  Template,
  TemplateSummary,
  TemplateType,
  Usage,
} from '../../../workflow-client/src/lib/api/models';
import { previewText } from '../../../workflow-client/src/lib/editor/html/email-extensions';
import {
  TEMPLATE_ID_PATTERN,
  type TemplateSuggestions,
  templateSuggestions,
} from '../../../workflow-client/src/lib/templates/template-rules';
import { WfApiError, type WfTemplatesApi } from '../api';
import { ConfirmController } from '../confirm';
import { WfElement } from '../element';
import { MESSAGES_ELEMENTS_DE } from '../messages.de';
import { baseStyles, listStyles } from '../styles';
import { fillUrl } from '../urls';
import { MESSAGES_TEMPLATES } from './messages.de';
import { templatesStyles } from './styles';

const MESSAGES = { ...MESSAGES_ELEMENTS_DE, ...MESSAGES_TEMPLATES };

/** Nutzlast von `wf-template-change`, z. B. um die Adresse der Seite anzupassen. */
export interface WfTemplateEventDetail {
  /** `null`, wenn keine oder eine noch nicht gespeicherte Vorlage offen ist. */
  readonly templateId: string | null;
  readonly type: TemplateType;
}

type Draft = Omit<Template, 'type'>;

interface UsageRow extends Usage {
  readonly name: string;
  readonly latest: boolean;
}

/** Eine offene Vorlage. Späte Antworten gehören zu ihr, nicht zu dem, was inzwischen offen ist. */
interface Edit {
  readonly type: TemplateType;
  isNew: boolean;
  /** Stand auf dem Server; damit überschreibt Speichern keine fremde Änderung. */
  revision: string | undefined;
  saved: Draft;
  draft: Draft;
  idError: string | null;
  /** `null`, solange sie lädt. */
  usage: readonly UsageRow[] | 'failed' | null;
  suggestions: TemplateSuggestions;
}

const EMPTY: Draft = { id: '', name: '', subject: '', body: '' };
const NO_SUGGESTIONS: TemplateSuggestions = { placeholders: [], samples: {} };

/** Teile des HTML-Editors, die auch über `wf-templates::part(…)` erreichbar sind. */
const HTML_PARTS =
  'editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error';

const same = (a: Draft, b: Draft): boolean =>
  a.id === b.id && a.name === b.name && a.subject === b.subject && a.body === b.body;

const asType = (type: string | null): TemplateType => (type === 'page' ? 'page' : 'email');

/**
 * `<wf-templates api-base="/api/wrkflw">`: Vorlagen für E-Mails und Seiten anlegen, bearbeiten und
 * löschen (9.11). Der Zugang braucht das Admin-Recht der Engine-API.
 *
 * `type` (`email`, `page`) und `template-id` nennen, was offen ist; das Element führt sie nach.
 * `editor-url` und `version-url` verlinken die Abläufe, die eine Vorlage verwenden, wie bei
 * `<wf-overview>`. Offene Änderungen schützt es bei einem Wechsel, beim Schliessen der Seite und
 * bei einer Turbo-Navigation; andere Router fragen {@link dirty}.
 *
 * @fires wf-template-change - andere Vorlage oder Art offen, {@link WfTemplateEventDetail}
 */
export class WfTemplates extends WfElement {
  static override readonly styles = [baseStyles, listStyles, templatesStyles];

  static override readonly properties = {
    type: { reflect: true },
    templateId: { attribute: 'template-id', reflect: true },
    editorUrl: { attribute: 'editor-url' },
    versionUrl: { attribute: 'version-url' },
  };

  declare type: string | null;
  declare templateId: string | null;
  declare editorUrl: string | null;
  declare versionUrl: string | null;

  readonly #confirm = new ConfirmController(this);
  #api: WfTemplatesApi | null = null;
  #listLoad: AbortController | null = null;
  #load: AbortController | null = null;
  /** Was offen ist oder gerade lädt; weichen die Properties ab, hat der Host sie geändert. */
  #type: TemplateType = 'email';
  #id: string | null = null;
  #list: readonly TemplateSummary[] | null = null;
  #edit: Edit | null = null;
  #saving: Edit | null = null;
  /** Eine Rückfrage zum Wechsel ist offen. */
  #switching = false;
  #listError: string | null = null;
  #loadError: string | null = null;
  #notice: { readonly ok: boolean; readonly text: string } | null = null;

  constructor() {
    super();
    this.type = null;
    this.templateId = null;
    this.editorUrl = null;
    this.versionUrl = null;
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES;
  }

  protected override get loaded(): boolean {
    return this.#list !== null;
  }

  /** Gibt es Änderungen, die noch nicht gespeichert sind? */
  get dirty(): boolean {
    return this.#edit !== null && !same(this.#edit.draft, this.#edit.saved);
  }

  /** Holt die Liste neu; die offene Vorlage bleibt, wie sie ist. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#listLoad?.abort();
    const load = (this.#listLoad = new AbortController());
    try {
      const { templates } = await api.templates(this.#type, load.signal);
      if (load.signal.aborted) {
        return;
      }
      this.#list = templates;
      this.#listError = null;
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#listError = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override start(): void {
    this.stop();
    this.#listError = null;
    this.#api = this.connect();
    document.addEventListener('turbo:before-visit', this.#onVisit);
    if (!this.dirty) {
      this.#type = asType(this.type);
      this.#id = this.templateId || null;
      this.#edit = null;
      void this.#loadTemplate();
    } else if (this.#edit !== null && !this.#edit.isNew) {
      // Das Umhängen hat das Laden abgebrochen.
      this.#reloadUsage(this.#edit);
    }
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#listLoad?.abort();
    this.#listLoad = null;
    this.#load?.abort();
    this.#load = null;
    document.removeEventListener('turbo:before-visit', this.#onVisit);
    window.removeEventListener('beforeunload', onUnload);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    // Nur bei Bedarf: Der Empfänger hält die Seite aus dem Zurück-Speicher des Browsers.
    if (this.dirty && this.isConnected) {
      window.addEventListener('beforeunload', onUnload);
    } else {
      window.removeEventListener('beforeunload', onUnload);
    }
    if (
      !this.#switching &&
      (asType(this.type) !== this.#type || (this.templateId || null) !== this.#id)
    ) {
      void this.#go(asType(this.type), this.templateId || null);
    }
  }

  readonly #onVisit = (event: Event): void => {
    if (event.defaultPrevented || !this.dirty) {
      return;
    }
    event.preventDefault();
    const { url } = (event as CustomEvent<{ readonly url: string }>).detail;
    void this.#mayDiscard().then((ok) => {
      if (ok) {
        this.#edit = null;
        const { Turbo } = globalThis as { Turbo?: { visit(url: string): void } };
        if (Turbo) {
          Turbo.visit(url);
        } else {
          location.assign(url);
        }
      }
    });
  };

  // ------------------------------------------------------------ Auswahl

  async #mayDiscard(): Promise<boolean> {
    return (
      !this.dirty ||
      (await this.#confirm.ask({
        title: this.t('dialog.unsaved.title'),
        text: this.t('templates.switch.text'),
        confirm: this.t('dialog.unsaved.discard'),
        cancel: this.t('action.cancel'),
      }))
    );
  }

  /** Öffnet eine Vorlage, eine neue (`isNew`) oder keine; fragt vorher nach offenen Änderungen. */
  async #go(type: TemplateType, id: string | null, isNew = false, byUser = false): Promise<void> {
    this.#switching = true;
    const ok = await this.#mayDiscard();
    this.#switching = false;
    if (!ok) {
      this.#reflect();
      return;
    }
    const typeChanged = type !== this.#type;
    this.#type = type;
    this.#id = id;
    this.#notice = null;
    this.#edit = isNew
      ? {
          type,
          isNew,
          revision: undefined,
          saved: EMPTY,
          draft: EMPTY,
          idError: null,
          usage: [],
          suggestions: NO_SUGGESTIONS,
        }
      : null;
    this.#reflect();
    if (byUser) {
      this.#changed();
    }
    if (typeChanged) {
      this.#list = null;
      void this.refresh();
    }
    await this.#loadTemplate();
    if (byUser && (isNew || id !== null)) {
      this.moveFocus('#template-title');
    }
  }

  /** Führt die Attribute nach, ohne erneut zu laden. */
  #reflect(): void {
    this.type = this.#type;
    this.templateId = this.#id;
    this.requestUpdate();
  }

  #changed(): void {
    this.emit<WfTemplateEventDetail>('wf-template-change', {
      templateId: this.#id,
      type: this.#type,
    });
  }

  async #loadTemplate(): Promise<void> {
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    const api = this.#api;
    const id = this.#id;
    this.#loadError = null;
    this.requestUpdate();
    if (api === null || id === null) {
      return;
    }
    try {
      const { type, revision, ...draft } = await api.loadTemplate(id, load.signal);
      if (load.signal.aborted) {
        return;
      }
      const edit: Edit = {
        type,
        isNew: false,
        revision,
        saved: draft,
        draft,
        idError: null,
        usage: null,
        suggestions: NO_SUGGESTIONS,
      };
      this.#edit = edit;
      if (type !== this.#type) {
        this.#type = type;
        this.#list = null;
        this.#reflect();
        void this.refresh();
      }
      void this.#loadUsage(api, edit, load.signal);
    } catch (error) {
      if (load.signal.aborted) {
        return;
      }
      this.#loadError = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  #reloadUsage(edit: Edit): void {
    const api = this.#api;
    if (api !== null) {
      this.#load?.abort();
      const load = (this.#load = new AbortController());
      edit.usage = null;
      this.requestUpdate();
      void this.#loadUsage(api, edit, load.signal);
    }
  }

  /** Verwendung mit Ablaufnamen; Vorschläge für Platzhalter aus den verwendenden Abläufen (9.14). */
  async #loadUsage(api: WfTemplatesApi, edit: Edit, signal: AbortSignal): Promise<void> {
    try {
      const [{ usage }, { definitions }] = await Promise.all([
        api.templateUsage(edit.saved.id, signal),
        // Ohne die Namen stehen die IDs da.
        api.definitions(signal).catch(() => ({ definitions: [] })),
      ]);
      const byId = new Map(definitions.map((d) => [d.id, d]));
      edit.usage = usage.map((u) => {
        const d = byId.get(u.definitionId);
        return { ...u, name: d?.name ?? u.definitionId, latest: d?.version === u.version };
      });
      if (signal.aborted) {
        return;
      }
      this.requestUpdate();
      const versions = new Map(usage.map((u) => [`${u.version}|${u.definitionId}`, u]));
      const loaded = await Promise.all(
        [...versions.values()].map((u) =>
          // Ohne Definition bleibt die Verwendung sichtbar, nur ohne Vorschläge.
          api.definitionVersion(u.definitionId, u.version, signal).catch(() => null),
        ),
      );
      if (signal.aborted) {
        return;
      }
      edit.suggestions = templateSuggestions(
        loaded.filter((d): d is DefinitionVersion => d !== null),
      );
    } catch {
      if (signal.aborted) {
        return;
      }
      edit.usage ??= 'failed';
    }
    this.requestUpdate();
  }

  // ------------------------------------------------------------ Bearbeiten

  #patch(change: Partial<Draft>): void {
    const edit = this.#edit;
    if (edit !== null) {
      edit.draft = { ...edit.draft, ...change };
      if (change.id !== undefined) {
        edit.idError = null;
      }
      this.#notice = null;
      this.requestUpdate();
    }
  }

  /** Speichert die offene Vorlage; `false`, wenn es nicht geklappt hat. */
  save(): Promise<boolean> {
    return this.#save(false);
  }

  /** `overwrite`: auch wenn jemand die Vorlage inzwischen geändert hat. */
  async #save(overwrite: boolean): Promise<boolean> {
    const api = this.#api;
    const edit = this.#edit;
    if (api === null || edit === null || this.#saving !== null) {
      return false;
    }
    const sent = edit.draft;
    const id = sent.id.trim();
    if (!TEMPLATE_ID_PATTERN.test(id)) {
      this.#rejectId(edit, this.t(id === '' ? 'templates.idMissing' : 'templates.idInvalid'));
      return false;
    }
    this.#saving = edit;
    this.#notice = null;
    this.requestUpdate();
    try {
      const {
        type: _,
        revision,
        ...saved
      } = await api.saveTemplate(id, {
        name: sent.name.trim() || id,
        type: edit.type,
        subject: edit.type === 'email' ? sent.subject : '',
        body: sent.body,
        ...(edit.isNew
          ? { create: true }
          : !overwrite && edit.revision !== undefined
            ? { revision: edit.revision }
            : {}),
      });
      const wasNew = edit.isNew;
      edit.isNew = false;
      edit.revision = revision;
      edit.saved = saved;
      // Was inzwischen dazukam, bleibt stehen und gilt als ungespeichert.
      edit.draft = edit.draft === sent ? saved : { ...edit.draft, id: saved.id };
      if (this.#edit === edit) {
        this.#notice = { ok: true, text: this.t('templates.saved', { id: saved.id }) };
        if (wasNew) {
          this.#id = saved.id;
          this.#reflect();
          this.#changed();
        }
      }
      void this.refresh();
      return true;
    } catch (e) {
      const error = WfApiError.from(e);
      const field = error.fields['id']?.[0];
      if (field !== undefined) {
        this.#rejectId(edit, field);
      } else if (error.code === 'exists') {
        this.#rejectId(edit, this.t('templates.idTaken'));
      } else if (this.#edit === edit) {
        this.#notice = { ok: false, text: this.errorText(error) };
      }
      if (error.code !== 'stale' || this.#edit !== edit) {
        return false;
      }
    } finally {
      this.#saving = null;
      this.requestUpdate();
    }
    const ok = await this.#confirm.ask({
      title: this.t('templates.stale.title'),
      text: this.t('templates.stale.text'),
      confirm: this.t('templates.stale.overwrite'),
      cancel: this.t('action.cancel'),
    });
    return ok && this.#edit === edit && this.#save(true);
  }

  #rejectId(edit: Edit, reason: string): void {
    edit.idError = reason;
    this.requestUpdate();
    if (this.#edit === edit) {
      this.moveFocus('#template-id');
    }
  }

  /** Löschen mit Rückfrage, die die Anzahl Verwendungen nennt (E-43). */
  async #remove(edit: Edit): Promise<void> {
    const api = this.#api;
    const { id } = edit.saved;
    const { usage } = edit;
    const unknown = usage === null || usage === 'failed';
    const ok = await this.#confirm.ask({
      title: this.t('templates.delete.title', { id }),
      text: unknown
        ? this.t('templates.delete.textUnknown')
        : usage.length > 0
          ? this.t('templates.delete.textUsed', { n: usage.length })
          : this.t('templates.delete.text'),
      confirm: this.t('action.delete'),
      cancel: this.t('action.cancel'),
    });
    if (!ok || api === null) {
      return;
    }
    this.#notice = null;
    try {
      await api.deleteTemplate(id);
    } catch (error) {
      if (this.#edit === edit) {
        this.#notice = { ok: false, text: this.errorText(WfApiError.from(error)) };
        this.requestUpdate();
      }
      return;
    }
    if (this.#edit === edit) {
      this.#edit = null;
      this.#id = null;
      this.#notice = { ok: true, text: this.t('templates.deleted', { id }) };
      this.#reflect();
      this.#changed();
      this.moveFocus('h2');
    }
    void this.refresh();
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const list = this.#list;
    return html`
      ${this.renderBanner(this.#listError, () => this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t('templates.label')}</h2>
        <div class="layout" part="layout">
          <div>
            <div class="field" part="field">
              <label class="field-label" part="field-label" for="type"
                >${this.t('templates.type')}</label
              >
              <select
                id="type"
                part="input"
                .value=${live(this.#type)}
                @change=${(e: Event) => {
                  const type = asType((e.target as HTMLSelectElement).value);
                  void this.#go(type, null, false, true);
                }}
              >
                ${(['email', 'page'] as const).map(
                  (t) =>
                    html`<option value=${t} ?selected=${t === this.#type}>
                      ${this.t(`templates.type.${t}`)}
                    </option>`,
                )}
              </select>
            </div>
            ${
              list === null
                ? this.#listError === null
                  ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
                  : nothing
                : list.length === 0
                  ? html`<p class="hint" part="hint">${this.t('templates.empty')}</p>`
                  : html`<ul part="list">
                      ${repeat(
                        list,
                        (t) => t.id,
                        (t) => this.#renderItem(t),
                      )}
                    </ul>`
            }
            <button
              type="button"
              class="add"
              part="button button-new"
              data-new
              @click=${() => void this.#go(this.#type, null, true, true)}
            >
              ${this.t('templates.new')}
            </button>
          </div>
          <div>
            ${this.#renderNotice()}
            ${this.renderBanner(this.#loadError, () => this.#loadTemplate())}
            ${
              this.#edit !== null
                ? this.#renderForm(this.#edit)
                : this.#loadError !== null
                  ? nothing
                  : html`<p class="hint" part="hint">
                      ${this.t(this.#id === null ? 'templates.none' : 'runner.loading')}
                    </p>`
            }
          </div>
        </div>
      </section>
      ${this.#confirm.render()}
    `;
  }

  #renderNotice(): TemplateResult | typeof nothing {
    return this.#notice === null
      ? nothing
      : this.#notice.ok
        ? html`<p part="notice" role="status">${this.#notice.text}</p>`
        : html`<div class="banner" part="banner" role="alert">${this.#notice.text}</div>`;
  }

  #renderItem(t: TemplateSummary): TemplateResult {
    return html`<li part="item">
      <button
        type="button"
        class="link open"
        part="link"
        data-template=${t.id}
        aria-current=${t.id === this.#id ? 'true' : nothing}
        @click=${() => {
          // Nochmals gewählt: zeigt, was inzwischen auf dem Server steht.
          void this.#go(this.#type, t.id, false, true);
          if (t.id === this.#id) {
            void this.refresh();
          }
        }}
      >
        ${t.name}
      </button>
      <span class="hint" part="hint">${t.id}</span>
    </li>`;
  }

  #renderForm(edit: Edit): TemplateResult {
    const { draft, isNew, idError, usage } = edit;
    const saving = this.#saving === edit;
    const email = edit.type === 'email';
    const body = this.t(email ? 'templates.body' : 'templates.bodyPage');
    const sample = (name: string): string => this.t('html.sample', { name });
    return html`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="template-title"
      aria-busy=${saving ? 'true' : nothing}
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        void this.save();
      }}
    >
      <h3 id="template-title" part="subtitle" tabindex="-1">
        ${isNew ? this.t('templates.newTitle') : this.t('templates.formLabel', { id: edit.saved.id })}
      </h3>
      <div class="columns">
        <div class="field" part="field">
          <label class="field-label" part="field-label" for="template-id"
            >${this.t('templates.id')}</label
          >
          <input
            id="template-id"
            part="input"
            autocomplete="off"
            maxlength="64"
            .value=${live(draft.id)}
            ?readonly=${!isNew || saving}
            placeholder=${this.t('templates.id.placeholder')}
            aria-invalid=${idError === null ? nothing : 'true'}
            aria-describedby=${idError !== null ? 'id-error' : isNew ? nothing : 'id-hint'}
            @input=${(e: Event) => this.#patch({ id: (e.target as HTMLInputElement).value })}
          />
          ${
            idError !== null
              ? html`<span id="id-error" class="error" part="error">${idError}</span>`
              : isNew
                ? nothing
                : html`<span id="id-hint" class="hint" part="hint"
                    >${this.t('templates.id.fixed')}</span
                  >`
          }
        </div>
        ${this.#text('name', 'templates.name', draft.name)}
      </div>
      ${email ? this.#text('subject', 'templates.subject', draft.subject) : nothing}
      ${
        email && draft.subject !== ''
          ? html`<p class="hint" part="hint" data-subject-preview>
              ${this.t('templates.previewSubject', {
                subject: previewText(draft.subject, edit.suggestions.samples, sample),
              })}
            </p>`
          : nothing
      }
      <div class="field" part="field">
        <span class="field-label" part="field-label">${body}</span>
        ${keyed(
          edit,
          html`<wf-html-field
            exportparts=${HTML_PARTS}
            .value=${draft.body}
            .label=${body}
            .placeholders=${edit.suggestions.placeholders}
            .samples=${edit.suggestions.samples}
            .uploadImage=${this.settings.uploadImage ?? null}
            .t=${this.t.bind(this)}
            @wf-html-input=${(e: CustomEvent<string>) => this.#patch({ body: e.detail })}
          ></wf-html-field>`,
        )}
        <p class="hint" part="hint">${this.t('templates.hint')}</p>
      </div>
      <div class="usage" part="usage">${this.#renderUsage(edit, usage)}</div>
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${saving ? 'true' : nothing}
        >
          ${this.t('action.save')}
        </button>
        ${
          isNew
            ? nothing
            : html`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                @click=${() => void this.#remove(edit)}
              >
                ${this.t('action.delete')}
              </button>`
        }
        <span role="status" part="hint" class="hint"
          >${this.dirty ? this.t('state.unsaved') : nothing}</span
        >
      </div>
    </form>`;
  }

  #text(key: 'name' | 'subject', label: string, value: string): TemplateResult {
    return html`<div class="field" part="field">
      <label class="field-label" part="field-label" for=${`template-${key}`}
        >${this.t(label)}</label
      >
      <input
        id=${`template-${key}`}
        part="input"
        autocomplete="off"
        maxlength=${key === 'name' ? 255 : 1024}
        .value=${live(value)}
        @input=${(e: Event) => this.#patch({ [key]: (e.target as HTMLInputElement).value })}
      />
    </div>`;
  }

  #renderUsage(edit: Edit, usage: Edit['usage']): TemplateResult {
    if (usage === 'failed') {
      return html`<div class="banner" part="banner" role="alert">
        <span>${this.t('templates.usage.failed')}</span>
        <button
          type="button"
          part="button"
          data-usage-retry
          @click=${() => this.#reloadUsage(edit)}
        >
          ${this.t('runner.retry')}
        </button>
      </div>`;
    }
    if (usage === null || usage.length === 0) {
      return html`<p class="hint" part="hint">
        ${this.t(usage === null ? 'templates.usage.loading' : 'templates.usage.none')}
      </p>`;
    }
    return html`<p part="text">${this.t('templates.usage', { n: usage.length })}</p>
      <ul part="list">
        ${usage.map((u) => {
          const url = u.latest ? this.editorUrl : this.versionUrl;
          return html`<li part="item">
            <span>
              ${
                url
                  ? html`<a part="link" href=${fillUrl(url, u.definitionId, u.version)}
                      >${u.name}</a
                    >`
                  : u.name
              }
              · v${u.version} · ${u.step}
            </span>
          </li>`;
        })}
      </ul>`;
  }
}

function onUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
  // Ältere Browser brauchen einen gesetzten Rückgabewert.
  event.returnValue = '';
}
