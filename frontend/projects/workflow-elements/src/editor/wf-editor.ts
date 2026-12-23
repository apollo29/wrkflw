import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { keyed } from 'lit/directives/keyed.js';
import { live } from 'lit/directives/live.js';
import type {
  DefinitionStatus,
  DefinitionVersion,
} from '../../../workflow-client/src/lib/api/models';
import { ADDABLE_KINDS } from '../../../workflow-client/src/lib/ui/step-kinds';
import { WfApiError, type WfEditorApi } from '../api';
import { ConfirmController } from '../confirm';
import { deleteQuestion, type WfDefinitionDeletedDetail } from '../delete-workflow';
import { WfElement } from '../element';
import { MESSAGES_ELEMENTS_DE } from '../messages.de';
import { formStyles } from '../form/styles';
import { baseStyles, listStyles } from '../styles';
import { UnsavedController } from '../unsaved';
import { renderFlow } from './flow';
import { Form, type Html, syncSelects } from './form';
import { kindIcon } from './icons';
import { MESSAGES_EDITOR } from './messages.de';
import { renderSide } from './side';
import { renderStep, type StepDraft } from './step';
import {
  type EditorCatalogs,
  type EditorKind,
  EditorStore,
  EMPTY_CATALOGS,
  loadCatalogs,
  type Translate,
} from './store';
import { editorStyles } from './styles';

const MESSAGES = { ...MESSAGES_ELEMENTS_DE, ...MESSAGES_EDITOR };
const CARDS: readonly EditorKind[] = [...ADDABLE_KINDS, 'approval', 'tasks'];
const COLLAPSE_KEY = 'wf.editor.flowCollapsed';

/** Teile des HTML-Editors, die auch über `wf-editor::part(…)` erreichbar sind. */
const HTML_PARTS =
  'editor, toolbar, content, source, bar, preview, button, button-primary, input, label, error';

/** Nutzlast von `wf-definition-saved`. */
export interface WfDefinitionEventDetail {
  readonly definitionId: string;
  readonly version: number;
  readonly status: DefinitionStatus;
  /** Der Workflow ist neu; die Seite kann jetzt seine Adresse zeigen. */
  readonly created: boolean;
}

/** Nutzlast von `wf-definition-discarded`: die Fassung, die danach die neueste ist. */
export type WfDefinitionDiscardedDetail = Omit<WfDefinitionEventDetail, 'created'>;

/**
 * `<wf-editor api-base="/api/wrkflw" definition-id="antrag">`: einen Workflow bearbeiten (9.3 bis
 * 9.10). Der Zugang braucht das Admin-Recht der Engine-API.
 *
 * Ohne `definition-id` beginnt ein neuer. `version` zeigt eine ältere Fassung, schreibgeschützt.
 * `overview-url` verlinkt die Übersicht, `hide-delete` blendet «Workflow löschen» aus. Mit `readonly`
 * lässt sich nichts ändern, auch nicht an der neuesten Version; mit `drafts-only` speichert der Editor
 * nur Entwürfe, und der Status fehlt. Durchsetzen muss beides der Server. Offene Änderungen schützt das Element wie
 * `<wf-templates>`; andere Router fragen {@link dirty}.
 *
 * @fires wf-definition-saved - gespeichert, {@link WfDefinitionEventDetail}
 * @fires wf-definition-discarded - Entwurf verworfen, {@link WfDefinitionDiscardedDetail}
 * @fires wf-definition-deleted - Workflow gelöscht, {@link WfDefinitionDeletedDetail}
 */
export class WfEditor extends WfElement {
  static override readonly styles = [baseStyles, listStyles, formStyles, editorStyles];

  static override readonly properties = {
    definitionId: { attribute: 'definition-id', reflect: true },
    version: { reflect: true },
    overviewUrl: { attribute: 'overview-url' },
    hideDelete: { type: Boolean, attribute: 'hide-delete' },
    readOnly: { type: Boolean, attribute: 'readonly' },
    draftsOnly: { type: Boolean, attribute: 'drafts-only' },
  };

  declare definitionId: string | null;
  declare version: string | null;
  declare overviewUrl: string | null;
  /** Blendet «Workflow löschen» aus. */
  declare hideDelete: boolean;
  /** Zeigt jeden Workflow nur zum Lesen. */
  declare readOnly: boolean;
  /** Speichert nur Entwürfe; das Veröffentlichen übernimmt die Host-App. */
  declare draftsOnly: boolean;

  readonly #confirm = new ConfirmController(this);
  readonly #unsaved = new UnsavedController(this, {
    ask: () =>
      this.#confirm.ask({
        title: this.t('dialog.unsaved.title'),
        text: this.t('dialog.unsaved.text'),
        confirm: this.t('dialog.unsaved.discard'),
        cancel: this.t('action.cancel'),
      }),
    discard: () => this.#open(null),
  });
  #api: WfEditorApi | null = null;
  #load: AbortController | null = null;
  #listLoad: AbortController | null = null;
  /** Was offen ist oder gerade lädt; weichen die Properties ab, hat der Host sie geändert. */
  #id: string | null = null;
  #version: string | null = null;
  #switching: 'host' | 'user' | null = null;
  #store: EditorStore | null = null;
  #catalogs: EditorCatalogs = EMPTY_CATALOGS;
  #listsFailed = false;
  #loadError: string | null = null;
  /** Name des eben gelöschten Workflows; bis der Host einen anderen wählt, steht nur das da. */
  #deleted: string | null = null;
  #draft: StepDraft = { step: '' };
  #collapsed = readCollapsed();
  #html: 'idle' | 'loading' | 'ready' | 'failed' = 'idle';

  constructor() {
    super();
    this.definitionId = null;
    this.version = null;
    this.overviewUrl = null;
    this.hideDelete = false;
    this.readOnly = false;
    this.draftsOnly = false;
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES;
  }

  protected override get loaded(): boolean {
    return this.#store !== null;
  }

  /** Gibt es Änderungen, die noch nicht gespeichert sind? */
  override get dirty(): boolean {
    return this.#store?.dirty ?? false;
  }

  /** Speichert, was offen ist; `false`, wenn es nicht geklappt hat. */
  save(): Promise<boolean> {
    return this.#unsaved.save(() => this.#save());
  }

  async #save(): Promise<boolean> {
    const store = this.#store;
    if (store === null) {
      return false;
    }
    const before = store.savedId;
    let saved = await store.save();
    if (saved === 'stale' && this.#store === store) {
      const overwrite = await this.#confirm.ask({
        title: this.t('editor.stale.title'),
        text: this.t('editor.stale.text'),
        confirm: this.t('editor.stale.overwrite'),
        cancel: this.t('action.cancel'),
      });
      saved = overwrite && this.#store === store ? await store.save(true) : null;
    }
    if (saved === null || saved === 'stale') {
      return false;
    }
    if (this.#store === store) {
      this.#id = saved.id;
      if (this.#switching === null) {
        this.#reflect(); // Sonst wartet schon ein Wechsel des Hosts.
      }
    }
    this.emit<WfDefinitionEventDetail>('wf-definition-saved', {
      definitionId: saved.id,
      version: saved.version,
      status: saved.status,
      created: saved.id !== before,
    });
    return true;
  }

  /** Verwirft den Entwurf nach Rückfrage und öffnet die Fassung darunter. */
  async #discard(store: EditorStore): Promise<void> {
    const { version, activeVersion } = store;
    const ok = await this.#confirm.ask({
      title: this.t('editor.discard.title', { version: version ?? '' }),
      text:
        activeVersion == null
          ? this.t('editor.discard.text.off')
          : this.t('editor.discard.text.active', { active: activeVersion }),
      confirm: this.t('editor.discard'),
      cancel: this.t('action.cancel'),
    });
    const discarded = ok && this.#store === store ? await store.discard() : null;
    if (discarded === null) {
      return;
    }
    const { below, gone } = discarded;
    if (this.#store === store) {
      const next = this.#create(below);
      this.#open(next);
      await this.updateComplete; // Vorgelesen wird nur, was in einen bestehenden Bereich kommt.
      next.message = {
        ok: true,
        text: this.t(gone ? 'editor.discard.gone' : 'editor.discard.done', {
          version: version ?? '',
          current: below.version,
        }),
      };
      this.requestUpdate();
      this.moveFocus('h2');
    }
    this.emit<WfDefinitionDiscardedDetail>('wf-definition-discarded', {
      definitionId: below.id,
      version: below.version,
      status: below.status,
    });
  }

  /** Löscht den Workflow nach Rückfrage; danach führt nur noch der Weg zur Übersicht weiter. */
  async #delete(store: EditorStore): Promise<void> {
    const id = store.savedId ?? '';
    const name = store.savedName.trim() || id;
    const ok = await this.#confirm.ask(deleteQuestion(this.#translate, name, store.totalInstances));
    if (!ok || this.#store !== store || !(await store.delete())) {
      return;
    }
    if (this.#store === store) {
      this.#open(null);
      this.#deleted = name;
      this.requestUpdate();
      this.moveFocus('h2');
    }
    this.emit<WfDefinitionDeletedDetail>('wf-definition-deleted', { definitionId: id, name });
  }

  /** Holt die Auswahllisten neu, etwa nach einer neuen Vorlage; der Workflow bleibt, wie er ist. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#listLoad?.abort();
    const load = (this.#listLoad = new AbortController());
    const apply = (catalogs: EditorCatalogs): void => {
      this.#catalogs = catalogs;
      if (this.#store !== null) {
        this.#store.catalogs = catalogs;
      }
      this.requestUpdate();
    };
    const catalogs = await loadCatalogs(api, load.signal, (part) => {
      if (!load.signal.aborted) {
        apply({ ...this.#catalogs, ...part });
      }
    });
    if (!load.signal.aborted) {
      this.#listsFailed = !catalogs.complete;
      apply(catalogs);
    }
  }

  // ------------------------------------------------------------ Lebenszyklus

  protected override forget(): void {
    this.#confirm.close();
    this.#open(null);
    this.#catalogs = EMPTY_CATALOGS;
    this.#listsFailed = false;
  }

  protected override start(): void {
    this.stop();
    this.#api = this.connect();
    if (this.dirty) {
      this.#store?.connect(this.#api);
    } else {
      this.#id = this.definitionId || null;
      this.#version = this.version || null;
      void this.#loadDefinition();
    }
    void this.refresh();
  }

  protected override stop(): void {
    this.#api = null;
    this.#load?.abort();
    this.#load = null;
    this.#listLoad?.abort();
    this.#listLoad = null;
    this.#store?.connect(null);
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    syncSelects(this.renderRoot);
    if ((this.definitionId || null) !== this.#id || (this.version || null) !== this.#version) {
      if (this.#switching === null) {
        void this.#go();
      }
    } else if (this.#switching === 'host' && this.#unsaved.asking) {
      // Der Host ist zurück beim offenen Eintrag; die Rückfrage hat keinen Anlass mehr.
      this.#confirm.close();
    }
  }

  // ------------------------------------------------------------ Öffnen

  /** Der Host hat einen anderen Workflow gewählt. */
  async #go(): Promise<void> {
    this.#switching = 'host';
    const ok = await this.#unsaved.mayDiscard();
    this.#switching = null;
    if (ok) {
      // Erst jetzt gelesen: Während der Rückfrage kann der Host weitergewechselt haben.
      this.#id = this.definitionId || null;
      this.#version = this.version || null;
      void this.#loadDefinition();
    }
    this.#reflect();
  }

  /** Führt die Attribute nach, ohne erneut zu laden. */
  #reflect(): void {
    this.definitionId = this.#id;
    this.version = this.#version;
    this.requestUpdate();
  }

  #open(store: EditorStore | null): void {
    this.#store?.connect(null);
    this.#store = store;
    this.#deleted = null;
    this.#draft = { step: '' };
    if (store !== null) {
      this.#applyLimits(store);
      store.catalogs = this.#catalogs;
      store.connect(this.#api);
    }
    this.requestUpdate();
  }

  /** Was Attribute und Einstellungen der Host-App vorgeben. */
  #applyLimits(store: EditorStore): void {
    store.locked = this.readOnly || this.settings.editorReadOnly === true;
    store.onlyDrafts = this.draftsOnly || this.settings.draftsOnly === true;
  }

  readonly #translate: Translate = (key, params) => this.t(key, params);

  #create(loaded: DefinitionVersion | null): EditorStore {
    return new EditorStore(
      loaded,
      this.#translate,
      (error) => this.errorText(error),
      () => this.requestUpdate(),
    );
  }

  async #loadDefinition(): Promise<void> {
    this.#load?.abort();
    const load = (this.#load = new AbortController());
    const api = this.#api;
    this.#loadError = null;
    this.#open(null);
    if (api === null) {
      return;
    }
    if (this.#id === null) {
      this.#open(this.#create(null));
      return;
    }
    try {
      const loaded = await (this.#version === null
        ? api.definition(this.#id, load.signal)
        : api.definitionVersion(this.#id, Number(this.#version), load.signal));
      if (!load.signal.aborted) {
        this.#open(this.#create(loaded));
      }
    } catch (error) {
      if (!load.signal.aborted) {
        this.#loadError = this.errorText(WfApiError.from(error));
        this.requestUpdate();
      }
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    const store = this.#store;
    if (store !== null) {
      this.#applyLimits(store);
    }
    return html`${this.renderDiscarded()}
      ${this.renderBanner(this.#loadError, () => this.#loadDefinition())}
      ${
        this.#listsFailed
          ? html`<div class="banner" part="banner" role="alert">
              <span>${this.t('editor.catalogs.failed')}</span>
              <button type="button" part="button" @click=${() => void this.refresh()}>
                ${this.t('runner.retry')}
              </button>
            </div>`
          : nothing
      }
      <section class="card" part="card" aria-labelledby="title">
        ${
          this.overviewUrl
            ? html`<a class="open" part="link" href=${this.overviewUrl}
                >${this.t('nav.backToWorkflows')}</a
              >`
            : nothing
        }
        ${
          store === null
            ? this.#deleted !== null
              ? html`<h2 id="title" part="title" tabindex="-1">
                  ${this.t('workflow.delete.done', { name: this.#deleted })}
                </h2>`
              : html`<h2 id="title" part="title">${this.#id ?? this.t('editor.newTitle')}</h2>
                  ${
                    this.#loadError === null
                      ? html`<p class="hint" part="hint">${this.t('editor.loading')}</p>`
                      : nothing
                  }`
            : keyed(
                store,
                this.#renderStore(
                  new Form(store, this.#translate, (...to) => this.moveFocus(...to)),
                ),
              )
        }
      </section>
      ${this.#confirm.render()}`;
  }

  #renderStore(f: Form): TemplateResult {
    const { store } = f;
    return html`${this.#renderHead(f)} ${this.#renderMessage(f)}
    ${store.view === 'json' ? this.#renderJson(f) : this.#renderVisual(f)}`;
  }

  #renderHead(f: Form): TemplateResult {
    const { store, t } = f;
    const { model } = store;
    const view = (name: 'visual' | 'json'): TemplateResult =>
      html`<button
        type="button"
        part="button"
        data-view=${name}
        aria-pressed=${String(store.view === name)}
        @click=${() => store.setView(name)}
      >
        ${t(`editor.view.${name}`)}
      </button>`;
    return html`<header part="head">
      <h2 id="title" part="title" tabindex="-1">
        ${model.name.trim() || model.id.trim() || t('editor.newTitle')}
        <span class="pill" part="pill" title=${t('editor.version.title')}
          >${store.version === null ? t('editor.version.new') : `v${store.version}`}</span
        >
      </h2>
      ${
        store.savedStatus === null
          ? store.readOnly
            ? html`<p class="state" part="text" data-state>${t('editor.readOnly.host')}</p>`
            : nothing
          : html`<p class="state" part="text" data-state>
              <span class="pill ${store.savedStatus}" part="pill"
                >${t(`status.definition.${store.savedStatus}`)}</span
              >
              ${this.#stateText(store)}
            </p>`
      }
      <div class="columns">
        ${
          store.view === 'json' || store.readOnly
            ? nothing
            : html`${
                store.isNew
                  ? f.text({
                      id: 'definition-id',
                      label: t('editor.id'),
                      mono: true,
                      placeholder: t('editor.id.placeholder'),
                      value: model.id,
                      set: (id) => store.update((m) => ({ ...m, id })),
                    })
                  : nothing
              }
              ${f.text({
                id: 'definition-name',
                label: t('editor.name'),
                value: model.name,
                set: (name) => store.update((m) => ({ ...m, name })),
              })}`
        }
        ${
          store.readOnly
            ? nothing
            : store.draftsOnly
              ? f.hint(t('editor.draftsOnly'))
              : f.select({
                  id: 'definition-status',
                  label: t('editor.status.label'),
                  hint: this.#statusHint(store),
                  value: store.status,
                  options: (['active', 'draft', 'inactive'] as const).map((s) => ({
                    value: s,
                    label: t(`status.definition.${s}`),
                  })),
                  set: (status) => store.setStatus(status as DefinitionStatus),
                })
        }
      </div>
      <div class="actions" part="actions">
        ${
          store.readOnly
            ? nothing
            : html`<button
                type="button"
                class="primary"
                part="button button-primary"
                data-save
                aria-disabled=${store.saving ? 'true' : nothing}
                @click=${() => void this.save()}
              >
                ${t('action.save')}
              </button>`
        }
        ${
          store.discardable
            ? html`<button
                type="button"
                part="button"
                data-discard
                aria-disabled=${store.saving ? 'true' : nothing}
                @click=${() => void this.#discard(store)}
              >
                ${t('editor.discard')}
              </button>`
            : nothing
        }
        ${
          store.deletable && !this.hideDelete && this.settings.hideDelete !== true
            ? html`<button
                type="button"
                part="button button-delete"
                data-delete
                aria-disabled=${store.saving ? 'true' : nothing}
                @click=${() => void this.#delete(store)}
              >
                ${t('workflow.delete')}
              </button>`
            : nothing
        }
        <div class="views" role="group" aria-label=${t('editor.view.label')}>
          ${view('visual')} ${view('json')}
        </div>
        <span role="status" part="hint" class="hint"
          >${store.dirty ? t('state.unsaved') : nothing}</span
        >
      </div>
    </header>`;
  }

  #statusHint({ status, version, activeVersion }: EditorStore): string {
    // Neben einem Entwurf ersetzt «Inaktiv» die aktive Fassung nicht nur im Status, auch im Inhalt.
    return status === 'inactive' && activeVersion != null && activeVersion !== version
      ? this.t('editor.status.inactive.hint.draft', { version: activeVersion })
      : this.t(`editor.status.${status}.hint`);
  }

  /** Was die gezeigte Fassung bedeutet und womit neue Durchläufe starten. */
  #stateText({ archived: readOnly, locked, version, activeVersion }: EditorStore): string {
    if (activeVersion === undefined) {
      return this.t('editor.readOnly');
    }
    const prefix = locked && !readOnly ? `${this.t('editor.readOnly.host')} ` : '';
    if (activeVersion !== null && activeVersion === version) {
      return prefix + this.t(readOnly ? 'editor.state.readOnlyActive' : 'editor.state.active');
    }
    const state =
      activeVersion === null
        ? this.t('editor.state.off')
        : this.t('editor.state.activeIs', { version: activeVersion });
    return readOnly ? `${this.t('editor.readOnly')} ${state}` : prefix + state;
  }

  #renderMessage({ store, t }: Form): TemplateResult {
    const { message } = store;
    // Der Bereich steht schon da, bevor etwas darin steht; nur so wird es vorgelesen.
    return html`<div class="message">
      <div role="status">${message?.ok ? html`<p part="notice">${message.text}</p>` : nothing}</div>
      ${
        message?.undo
          ? html`<button
              type="button"
              part="button"
              data-undo
              @click=${() => {
                message.undo?.();
                this.#draft = { step: '' };
                this.moveFocus('.step .open[aria-current]', 'h2');
              }}
            >
              ${t('action.undo')}
            </button>`
          : nothing
      }
      ${
        message && !message.ok
          ? html`<div class="banner" part="banner" role="alert">${message.text}</div>`
          : nothing
      }
    </div>`;
  }

  #renderJson({ store, t }: Form): TemplateResult {
    return html`<div class="field" part="field">
      <label class="field-label" part="field-label" for="json">${t('editor.json.label')}</label>
      <textarea
        id="json"
        class="mono json"
        part="input source"
        spellcheck="false"
        ?readonly=${store.readOnly}
        aria-describedby="json-hint"
        .value=${live(store.jsonText)}
        @input=${(e: Event) => store.setJson((e.target as HTMLTextAreaElement).value)}
      ></textarea>
      ${
        store.readOnly
          ? nothing
          : html`<span id="json-hint" class="hint" part="hint">${t('editor.json.hint')}</span>`
      }
    </div>`;
  }

  #renderVisual(f: Form): TemplateResult {
    const { store, t } = f;
    const general = store.errors.filter((e) => e.step === null);
    const steps = new Set(store.errors.flatMap((e) => e.step ?? [])).size;
    const { step } = store;
    if (step !== null && this.#draft.step !== step.name) {
      this.#draft = { step: step.name };
    }
    return html`${
        store.errors.length === 0 || store.readOnly
          ? nothing
          : html`<div class="issues" part="issues" data-issues>
              ${
                steps === 0
                  ? nothing
                  : html`<p class="error" part="error">
                      ${t(steps === 1 ? 'editor.issues.titleOne' : 'editor.issues.title', { n: steps })}
                    </p>`
              }
              ${general.map((e) => html`<p class="error" part="error">${e.message}</p>`)}
              ${
                store.target === 'active'
                  ? html`<p class="hint" part="hint">${t('editor.issues.activeBlocked')}</p>`
                  : nothing
              }
            </div>`
      }
      ${renderFlow(f, this.#collapsed, () => this.#toggleFlow())}
      <div class="layout" part="layout" @focusout=${() => this.requestUpdate()}>
        <div>${renderSide(f)}</div>
        <div class="detail" part="detail" role="region" aria-labelledby="step-title">
          ${
            step === null
              ? html`<h3 id="step-title" part="subtitle">${t('editor.detail.empty.title')}</h3>
                  ${f.hint(t('editor.detail.empty.text'))}`
              : keyed(
                  store.selection,
                  renderStep(f, step, {
                    draft: this.#draft,
                    setDraft: (change) => {
                      this.#draft = { ...change, step: store.selected ?? '' };
                      this.requestUpdate();
                    },
                    htmlField: (key, label, value, set) =>
                      this.#renderHtmlField(f, key, label, value, set),
                  }),
                )
          }
        </div>
      </div>
      ${store.readOnly ? nothing : this.#renderCards(f)}`;
  }

  #renderCards({ store, t }: Form): TemplateResult {
    return html`<section class="block" aria-labelledby="add-title">
      <h3 id="add-title" part="subtitle">${t('editor.add.title')}</h3>
      <div class="cards">
        ${CARDS.filter((kind) => store.offers(kind)).map(
          (kind) =>
            html`<button
              type="button"
              class="add-step"
              part="button button-step"
              data-kind=${kind}
              @click=${() => {
                store.add(kind);
                this.moveFocus('#step-name');
                void this.updateComplete.then(() =>
                  this.renderRoot
                    .querySelector('#step-title')
                    ?.scrollIntoView?.({ block: 'nearest' }),
                );
              }}
            >
              <span class="kind"
                >${kindIcon(kind)}
                ${t(kind === 'otp-request' ? 'editor.add.otp' : `step.kind.${kind}`)}</span
              >
              <span class="hint" part="hint">${t(`step.kind.${kind}.description`)}</span>
            </button>`,
        )}
      </div>
    </section>`;
  }

  // ------------------------------------------------------------ HTML-Editor

  #renderHtmlField(
    f: Form,
    key: string,
    label: string,
    value: string,
    set: (value: string) => void,
  ): Html {
    if (this.#html === 'idle') {
      void this.#loadHtmlEditor();
    }
    if (this.#html !== 'ready') {
      return f.area({
        id: 'html-source',
        label,
        hint: this.#html === 'failed' ? this.t('editor.html.failed') : null,
        mono: true,
        wide: true,
        value,
        set,
      });
    }
    return html`<div class="field wide" part="field">
      <span class="field-label" part="field-label">${label}</span>
      ${keyed(
        `${f.store.selection}|${key}`,
        html`<wf-html-field
          exportparts=${HTML_PARTS}
          .value=${value}
          .label=${label}
          .readOnly=${f.readOnly}
          .placeholders=${f.store.variables.map((v) => v.name)}
          .uploadImage=${this.settings.uploadImage ?? null}
          .t=${this.#translate}
          @wf-html-input=${(e: CustomEvent<string>) => set(e.detail)}
        ></wf-html-field>`,
      )}
    </div>`;
  }

  /** TipTap ist gross; es kommt erst, wenn ein Feld es braucht, aus `wf-templates.js`. */
  async #loadHtmlEditor(): Promise<void> {
    if (customElements.get('wf-html-field')) {
      this.#html = 'ready';
      return;
    }
    this.#html = 'loading';
    try {
      // Im Bundle ein eigener Einstieg daneben (build.mjs).
      await import('../templates');
      this.#html = 'ready';
    } catch (error) {
      console.error(error);
      this.#html = 'failed';
    }
    this.requestUpdate();
  }

  #toggleFlow(): void {
    this.#collapsed = !this.#collapsed;
    try {
      localStorage.setItem(COLLAPSE_KEY, this.#collapsed ? '1' : '0');
    } catch {
      // Ohne Speicher gilt die Wahl nur bis zum Neuladen (E-19).
    }
    this.requestUpdate();
  }
}

function readCollapsed(): boolean {
  try {
    return localStorage.getItem(COLLAPSE_KEY) === '1';
  } catch {
    return false;
  }
}
