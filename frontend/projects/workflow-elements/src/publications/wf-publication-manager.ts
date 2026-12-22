import { html, nothing, type PropertyValues, type TemplateResult } from 'lit';
import { repeat } from 'lit/directives/repeat.js';
import { activeVersionOf } from '../../../workflow-client/src/lib/api/active-version';
import type { DefinitionSummary, Publication } from '../../../workflow-client/src/lib/api/models';
import {
  draftKey,
  exampleUrl,
  localDate,
  type PublicationDraft,
  publicationDraft,
  type PublicationFacts,
  publicationFacts,
  publicationStatus,
  setFixedValue,
  setFromUrl,
  type StartInput,
  toPublicationInput,
  validatePublication,
} from '../../../workflow-client/src/lib/publications/publication-forms';
import { MESSAGES_ADMIN } from '../admin/messages.de';
import { adminStyles } from '../admin/styles';
import { WfApiError, type WfPublicationsApi } from '../api';
import { ConfirmController } from '../confirm';
import { WfElement } from '../element';
import { Fields, syncSelects } from '../form/fields';
import { formStyles } from '../form/styles';
import { MESSAGES_ELEMENTS_DE } from '../messages.de';
import { baseStyles, listStyles } from '../styles';
import { UnsavedController } from '../unsaved';

const MESSAGES = { ...MESSAGES_ELEMENTS_DE, ...MESSAGES_ADMIN };

/** Nutzlast von `wf-publication-change`, z. B. um die Adresse der Seite anzupassen. */
export interface WfPublicationEventDetail {
  /** Name; `null`, wenn keine oder eine noch nicht gespeicherte Veröffentlichung offen ist. */
  readonly publication: string | null;
}

/** Eine offene Veröffentlichung. Späte Antworten gehören zu ihr, nicht zur inzwischen offenen. */
interface Edit {
  /** Der gespeicherte Stand mit der fertigen Adresse; `null`, solange sie neu ist. */
  saved: Publication | null;
  savedKey: string;
  draft: PublicationDraft;
  /** Startangaben des gewählten Workflows; `null`, solange sie fehlen. */
  facts: PublicationFacts | null;
  factsError: string | null;
  errors: Readonly<Record<string, string>>;
}

/** Felder, deren Meldung immer einen Platz hat. */
const FIELDS = ['name', 'definitionId', 'title', 'description', 'validUntil'];
/** Meldungen zu den Startangaben als Ganzes. */
const INPUT_FIELDS = ['inputs', 'fixedInputs', 'urlInputs'];

/**
 * `<wf-publication-manager api-base="/api/wrkflw">`: öffentliche Adressen, über die Unbekannte einen
 * Workflow starten. Die API verlangt das Admin-Recht. Den Start selbst, mit Captcha und
 * Ratenbegrenzung, bietet die Host-App an.
 *
 * `publication` nennt, was offen ist; das Element führt es nach. Offene Änderungen schützt es bei einem
 * Wechsel, beim Schliessen der Seite und bei einer Turbo-Navigation; andere Router fragen
 * {@link dirty}.
 *
 * @fires wf-publication-change - andere Veröffentlichung offen, oder ein Wechsel des Hosts wurde
 * abgelehnt; {@link WfPublicationEventDetail} nennt, was offen ist
 */
export class WfPublicationManager extends WfElement {
  static override readonly styles = [baseStyles, listStyles, formStyles, adminStyles];

  static override readonly properties = {
    publication: { reflect: true },
  };

  declare publication: string | null;

  readonly #confirm = new ConfirmController(this);
  readonly #unsaved = new UnsavedController(this, {
    ask: () =>
      this.#confirm.ask({
        title: this.t('dialog.unsaved.title'),
        text: this.t('publications.switch.text'),
        confirm: this.t('dialog.unsaved.discard'),
        cancel: this.t('action.cancel'),
      }),
    discard: () => (this.#edit = null),
  });
  readonly #fields = new Fields(
    (key, params) => this.t(key, params),
    (...to) => this.moveFocus(...to),
  );
  #api: WfPublicationsApi | null = null;
  #listLoad: AbortController | null = null;
  #load: AbortController | null = null;
  #factsLoad: AbortController | null = null;
  /** Hat die Host-App öffentliche Adressen eingerichtet? `null`, solange das offen ist. */
  #available: boolean | null = null;
  /** Was offen ist oder gerade lädt; weicht `publication` ab, hat der Host es geändert. */
  #name: string | null = null;
  #list: readonly Publication[] | null = null;
  #workflows: readonly DefinitionSummary[] = [];
  #edit: Edit | null = null;
  #saving: Edit | null = null;
  /** Eine Rückfrage zum Wechsel ist offen. */
  #switching: 'host' | 'user' | null = null;
  #listError: string | null = null;
  #loadError: string | null = null;
  #notice: { readonly ok: boolean; readonly text: string } | null = null;

  constructor() {
    super();
    this.publication = null;
  }

  protected override get catalog(): Readonly<Record<string, string>> {
    return MESSAGES;
  }

  protected override get loaded(): boolean {
    return this.#list !== null;
  }

  /** Gibt es Änderungen, die noch nicht gespeichert sind? */
  override get dirty(): boolean {
    return this.#edit !== null && draftKey(this.#edit.draft) !== this.#edit.savedKey;
  }

  /** Holt Liste und Workflows neu; die offene Veröffentlichung bleibt, wie sie ist. */
  async refresh(): Promise<void> {
    const api = this.#api;
    if (api === null) {
      return;
    }
    this.#listLoad?.abort();
    const { signal } = (this.#listLoad = new AbortController());
    try {
      const { publications: available = false } = await api.capabilities(signal);
      if (signal.aborted) {
        return;
      }
      this.#listError = null;
      this.#available = available;
      this.requestUpdate();
      if (!available) {
        return;
      }
      if (this.#edit === null && this.#load === null) {
        void this.#loadPublication();
      }
      const [{ publications }, { definitions }] = await Promise.all([
        api.publications(signal),
        api.definitions(signal),
      ]);
      if (signal.aborted) {
        return;
      }
      this.#list = publications;
      this.#workflows = definitions;
      if (this.#edit !== null) {
        this.#loadFacts(this.#edit);
      }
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
    this.#edit = null;
    this.#available = null;
    this.#list = null;
    this.#workflows = [];
    this.#notice = null;
  }

  protected override start(): void {
    this.stop();
    this.#listError = null;
    this.#api = this.connect();
    if (!this.dirty) {
      this.#name = this.publication || null;
      this.#edit = null;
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
    this.#factsLoad?.abort();
    this.#factsLoad = null;
  }

  protected override updated(changed: PropertyValues): void {
    super.updated(changed);
    syncSelects(this.renderRoot);
    if ((this.publication || null) !== this.#name) {
      if (this.#switching === null) {
        void this.#go(this.publication || null);
      }
    } else if (this.#switching === 'host' && this.#unsaved.asking) {
      // Der Host ist zurück beim offenen Eintrag; die Rückfrage hat keinen Anlass mehr.
      this.#confirm.close();
    }
  }

  // ------------------------------------------------------------ Auswahl

  /** Öffnet eine Veröffentlichung, eine neue (`isNew`) oder keine; fragt vorher nach offenen Änderungen. */
  async #go(name: string | null, isNew = false, byUser = false): Promise<void> {
    const before = this.#name;
    this.#switching = byUser ? 'user' : 'host';
    const ok = await this.#unsaved.mayDiscard();
    this.#switching = null;
    if (!ok) {
      this.#reflect();
      if (!byUser || this.#name !== before) {
        this.#changed(); // Der Host hatte gewechselt, z. B. über «Zurück»; seine Adresse stimmt nicht.
      }
      return;
    }
    if (!byUser) {
      // Während der Rückfrage kann der Host weitergewechselt haben, z. B. über «Vorwärts».
      name = this.publication || null;
    }
    this.#name = name;
    this.#notice = null;
    this.#edit = isNew ? editOf(null) : null;
    this.#reflect();
    if (byUser) {
      this.#changed();
    }
    await this.#loadPublication();
    if (byUser && (isNew || name !== null)) {
      this.moveFocus('#publication-title');
    }
  }

  /** Führt das Attribut nach, ohne erneut zu laden. */
  #reflect(): void {
    this.publication = this.#name;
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
    this.emit<WfPublicationEventDetail>('wf-publication-change', { publication: this.#name });
  }

  async #loadPublication(): Promise<void> {
    this.#load?.abort();
    this.#load = null;
    this.#loadError = null;
    this.requestUpdate();
    const api = this.#api;
    const name = this.#name;
    if (api === null || name === null || this.#available !== true) {
      return;
    }
    const { signal } = (this.#load = new AbortController());
    try {
      const publication = await api.publication(name, signal);
      if (signal.aborted) {
        return;
      }
      this.#edit = editOf(publication);
      this.#loadFacts(this.#edit);
    } catch (error) {
      if (signal.aborted) {
        return;
      }
      this.#loadError = this.errorText(WfApiError.from(error));
    }
    this.requestUpdate();
  }

  /** Startangaben aus der aktiven Version des Workflows, ohne eine solche aus der neuesten. */
  #loadFacts(edit: Edit): void {
    this.#factsLoad?.abort();
    const api = this.#api;
    const id = edit.draft.definitionId;
    const workflow = this.#workflows.find((w) => w.id === id);
    const version = workflow && (activeVersionOf(workflow) ?? workflow.version);
    edit.factsError = null;
    this.requestUpdate();
    if (api === null || version === undefined) {
      return; // Ohne Startangaben prüft die Engine beim Speichern.
    }
    const { signal } = (this.#factsLoad = new AbortController());
    const done = (change: Partial<Edit>): void => {
      if (!signal.aborted) {
        Object.assign(edit, change);
        this.requestUpdate();
      }
    };
    void (async () => api.definitionVersion(id, version, signal))().then(
      (definition) => done({ facts: publicationFacts(definition) }),
      (error: unknown) => done({ factsError: this.errorText(WfApiError.from(error)) }),
    );
  }

  // ------------------------------------------------------------ Bearbeiten

  #patch(edit: Edit, draft: PublicationDraft): void {
    const chosen = draft.definitionId !== edit.draft.definitionId;
    edit.draft = draft;
    this.#notice = null;
    if (chosen) {
      edit.facts = null;
      this.#loadFacts(edit);
    }
    this.requestUpdate();
  }

  /** Speichert die offene Veröffentlichung; `false`, wenn es nicht geklappt hat. */
  save(): Promise<boolean> {
    return this.#unsaved.save(() => this.#save());
  }

  async #save(): Promise<boolean> {
    const api = this.#api;
    const edit = this.#edit;
    if (api === null || edit === null || this.#saving !== null) {
      return false;
    }
    const sent = edit.draft;
    const inputs = edit.facts?.inputs ?? null;
    const errors: Record<string, string> = {};
    for (const [field, key] of Object.entries(validatePublication(sent, inputs))) {
      errors[field] = this.t(key);
    }
    // Ein angefangenes Datum meldet der Browser als leer; gespeichert hiesse das «unbefristet».
    const date = this.renderRoot.querySelector<HTMLInputElement>('#publication-valid-until');
    if (date?.validity.badInput) {
      errors['validUntil'] = this.t('publications.validUntil.invalid');
    }
    if (Object.keys(errors).length > 0) {
      this.#reject(edit, errors);
      return false;
    }
    edit.errors = {};
    this.#saving = edit;
    this.#notice = null;
    this.requestUpdate();
    const body = toPublicationInput(sent, inputs?.map((i) => i.name) ?? null);
    try {
      const saved = await (edit.saved === null
        ? api.createPublication(body)
        : api.updatePublication(edit.saved.name, body));
      const wasNew = edit.saved === null;
      const draft = publicationDraft(saved);
      // Was inzwischen dazukam, bleibt stehen und gilt als ungespeichert.
      edit.draft = edit.draft === sent ? draft : { ...edit.draft, name: saved.name };
      edit.savedKey = draftKey(draft);
      edit.saved = saved;
      if (this.#edit === edit) {
        this.#notice = { ok: true, text: this.t('publications.saved', { name: saved.name }) };
        if (wasNew) {
          this.#name = saved.name;
          this.#keep();
        }
      }
      void this.refresh();
      return true;
    } catch (e) {
      const error = WfApiError.from(e);
      const fields = Object.entries(error.fields).map(([f, texts]) => [f, texts.join(' ')]);
      if (error.code === 'exists') {
        this.#reject(edit, { name: this.t('publications.name.taken') });
      } else if (fields.length > 0) {
        this.#reject(edit, Object.fromEntries(fields) as Record<string, string>);
      } else if (this.#edit === edit) {
        this.#notice = { ok: false, text: this.errorText(error) };
      }
      return false;
    } finally {
      this.#saving = null;
      this.requestUpdate();
    }
  }

  /** Meldungen an die Felder; was zu keinem sichtbaren gehört, steht oben. */
  #reject(edit: Edit, errors: Readonly<Record<string, string>>): void {
    edit.errors = errors;
    if (this.#edit === edit) {
      const shown = (field: string): boolean =>
        FIELDS.includes(field) ||
        (edit.facts !== null &&
          (INPUT_FIELDS.includes(field) ||
            edit.facts.inputs.some((i) => field === `inputs.${i.name}`)));
      const other = Object.entries(errors).filter(([field]) => !shown(field));
      this.#notice = {
        ok: false,
        text: [this.t('error.fieldsTitle'), ...other.map(([, text]) => text)].join(' '),
      };
      this.requestUpdate();
      this.moveFocus('[aria-invalid="true"]');
    }
  }

  async #remove(edit: Edit, { name }: Publication): Promise<void> {
    const api = this.#api;
    const ok = await this.#confirm.ask({
      title: this.t('publications.delete.title', { name }),
      text: this.t('publications.delete.text'),
      confirm: this.t('action.delete'),
      cancel: this.t('action.cancel'),
    });
    if (!ok || api === null) {
      return;
    }
    this.#notice = null;
    try {
      await api.deletePublication(name);
    } catch (error) {
      if (this.#edit === edit) {
        this.#notice = { ok: false, text: this.errorText(WfApiError.from(error)) };
        this.requestUpdate();
      }
      return;
    }
    if (this.#edit === edit) {
      this.#edit = null;
      this.#name = null;
      this.#notice = { ok: true, text: this.t('publications.deleted', { name }) };
      this.#reflect();
      this.#changed();
      this.moveFocus('h2');
    }
    void this.refresh();
  }

  async #copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.#notice = { ok: true, text: this.t('publications.url.copied') };
      this.requestUpdate();
    } catch {
      // Ohne Zugriff auf die Zwischenablage: markiert, zum Kopieren per Tastatur.
      this.renderRoot.querySelector<HTMLInputElement>('#publication-url')?.select();
    }
  }

  // ------------------------------------------------------------ Anzeige

  protected override render(): TemplateResult {
    return html`
      ${this.renderDiscarded()} ${this.renderBanner(this.#listError, () => this.refresh())}
      <section class="card" part="card" aria-labelledby="title">
        <h2 id="title" part="title" tabindex="-1">${this.t('publications.label')}</h2>
        ${
          this.#available === true
            ? this.#renderLayout()
            : this.#available === null && this.#listError === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : html`<p part="text" data-unavailable>${this.t('publications.unavailable')}</p>
                  ${
                    this.#available === false
                      ? html`<p class="hint" part="hint">
                          ${this.t('publications.unavailable.hint')}
                        </p>`
                      : nothing
                  }`
        }
      </section>
      ${this.#confirm.render()}
    `;
  }

  #renderLayout(): TemplateResult {
    const list = this.#list;
    return html`<div class="layout" part="layout">
      <div>
        ${
          list === null
            ? this.#listError === null
              ? html`<p class="hint" part="hint">${this.t('runner.loading')}</p>`
              : nothing
            : list.length === 0
              ? html`<p class="hint" part="hint">${this.t('publications.empty')}</p>`
              : html`<ul part="list">
                  ${repeat(
                    list,
                    (p) => p.name,
                    (p) => this.#renderItem(p),
                  )}
                </ul>`
        }
        <button
          type="button"
          class="add"
          part="button button-new"
          data-new
          @click=${() => void this.#go(null, true, true)}
        >
          ${this.t('publications.new')}
        </button>
      </div>
      <div>
        ${this.#renderNotice()} ${this.renderBanner(this.#loadError, () => this.#loadPublication())}
        ${
          this.#edit !== null
            ? this.#renderForm(this.#edit)
            : this.#loadError !== null
              ? nothing
              : html`<p class="hint" part="hint">
                  ${this.t(this.#name === null ? 'publications.none' : 'runner.loading')}
                </p>`
        }
      </div>
    </div>`;
  }

  #renderNotice(): TemplateResult | typeof nothing {
    return this.#notice === null
      ? nothing
      : this.#notice.ok
        ? html`<p part="notice" role="status">${this.#notice.text}</p>`
        : html`<div class="banner" part="banner" role="alert">${this.#notice.text}</div>`;
  }

  #renderItem(p: Publication): TemplateResult {
    const status = publicationStatus(p, localDate(new Date()));
    return html`<li part="item">
      <button
        type="button"
        class="link open"
        part="link"
        data-publication=${p.name}
        aria-current=${p.name === this.#name ? 'true' : nothing}
        @click=${() => void this.#go(p.name, false, true)}
      >
        ${p.name}
      </button>
      <span class="hint" part="hint">${this.#workflowName(p.definitionId)}</span>
      <span class="hint" part="hint">
        <span class="pill" part="pill" data-state=${status}
          >${this.t(`publications.status.${status}`)}</span
        >
        ${this.t('publications.starts', { n: p.starts })}
      </span>
    </li>`;
  }

  #workflowName(id: string): string {
    return this.#workflows.find((w) => w.id === id)?.name || id;
  }

  #renderForm(edit: Edit): TemplateResult {
    const { draft, saved, errors } = edit;
    const f = this.#fields;
    const saving = this.#saving === edit;
    const patch = (change: Partial<PublicationDraft>): void =>
      this.#patch(edit, { ...edit.draft, ...change });
    return html`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="publication-title"
      aria-busy=${saving ? 'true' : nothing}
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        void this.save();
      }}
    >
      <h3 id="publication-title" part="subtitle" tabindex="-1">
        ${
          saved === null
            ? this.t('publications.newTitle')
            : this.t('publications.form', { name: saved.name })
        }
      </h3>
      <div class="columns">
        ${f.text({
          id: 'publication-name',
          label: this.t('publications.name'),
          hint: this.t('publications.name.hint'),
          error: errors['name'],
          value: draft.name,
          mono: true,
          readOnly: saved !== null || saving,
          set: (name) => patch({ name }),
        })}
        ${f.select({
          id: 'publication-workflow',
          label: this.t('publications.workflow'),
          error: errors['definitionId'],
          value: draft.definitionId,
          none: this.t('publications.workflow.choose'),
          // Zur Wahl stehen aktive Workflows, dazu der gewählte, auch wenn er gerade nicht aktiv ist.
          options: this.#workflows
            .filter((w) => activeVersionOf(w) !== null || w.id === draft.definitionId)
            .map((w) => ({ value: w.id, label: w.name || w.id })),
          set: (definitionId) => patch({ definitionId }),
        })}
        ${f.text({
          id: 'publication-heading',
          label: this.t('publications.title'),
          hint: this.t('publications.title.hint'),
          error: errors['title'],
          value: draft.title,
          wide: true,
          set: (title) => patch({ title }),
        })}
        ${f.area({
          id: 'publication-description',
          label: this.t('publications.description'),
          error: errors['description'],
          value: draft.description,
          wide: true,
          set: (description) => patch({ description }),
        })}
        ${f.check({
          id: 'publication-active',
          label: this.t('publications.active'),
          role: 'switch',
          checked: draft.active,
          set: (active) => patch({ active }),
        })}
        ${f.text({
          id: 'publication-valid-until',
          label: this.t('publications.validUntil'),
          hint: this.t('publications.validUntil.hint'),
          error: errors['validUntil'],
          type: 'date',
          value: draft.validUntil,
          set: (validUntil) => patch({ validUntil }),
        })}
      </div>
      ${this.#renderFacts(edit)}
      <div class="field" part="field">${this.#renderUrl(edit)}</div>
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
          saved === null
            ? nothing
            : html`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                @click=${() => void this.#remove(edit, saved)}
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

  #renderFacts(edit: Edit): TemplateResult | typeof nothing {
    const { facts, errors } = edit;
    if (facts === null) {
      return this.renderBanner(edit.factsError, () => this.#loadFacts(edit));
    }
    const error = INPUT_FIELDS.flatMap((field) => errors[field] ?? []).join(' ');
    return html`<div class="inputs" part="inputs" role="group" aria-labelledby="inputs-title">
        <h4 id="inputs-title" part="subtitle">${this.t('publications.inputs')}</h4>
        ${
          facts.inputs.length === 0
            ? html`<p class="hint" part="hint">${this.t('publications.inputs.none')}</p>`
            : facts.inputs.map((input, index) => this.#renderInput(edit, input, index))
        }
        ${error === '' ? nothing : html`<p class="error" part="error">${error}</p>`}
      </div>
      ${
        facts.writeSteps.length === 0
          ? nothing
          : html`<p class="note" part="note" data-writes>
              ${this.t('publications.writes', { steps: facts.writeSteps.join(', ') })}
            </p>`
      }`;
  }

  #renderInput(edit: Edit, input: StartInput, index: number): TemplateResult {
    const f = this.#fields;
    return html`<fieldset class="columns" part="group" data-input=${input.name}>
      <legend part="field-label">
        ${input.label} <span class="hint mono" part="hint">${input.name}</span>
        ${
          input.required
            ? html`<span class="pill" part="pill">${this.t('publications.inputs.required')}</span>`
            : nothing
        }
      </legend>
      ${f.text({
        id: `input-${index}-fixed`,
        label: this.t('publications.inputs.fixed'),
        error: edit.errors[`inputs.${input.name}`],
        value: edit.draft.fixedInputs[input.name] ?? '',
        placeholder: input.example,
        set: (value) => this.#patch(edit, setFixedValue(edit.draft, input.name, value)),
      })}
      ${f.check({
        id: `input-${index}-url`,
        label: this.t('publications.inputs.fromUrl'),
        checked: edit.draft.urlInputs.includes(input.name),
        set: (on) => this.#patch(edit, setFromUrl(edit.draft, input.name, on)),
      })}
    </fieldset>`;
  }

  #renderUrl({ saved, draft }: Edit): TemplateResult {
    if (saved === null) {
      return html`<span class="field-label" part="field-label">${this.t('publications.url')}</span>
        <p class="hint" part="hint">${this.t('publications.url.pending')}</p>`;
    }
    const example = exampleUrl(saved.url, draft.urlInputs);
    return html`<label class="field-label" part="field-label" for="publication-url"
        >${this.t('publications.url')}</label
      >
      <div class="copy">
        <input id="publication-url" class="mono" part="input" readonly .value=${saved.url} />
        <button type="button" part="button" data-copy @click=${() => void this.#copy(saved.url)}>
          ${this.t('publications.url.copy')}
        </button>
      </div>
      ${
        example === null
          ? nothing
          : html`<p class="hint" part="hint" data-example>
              ${this.t('publications.url.example', { url: example })}
            </p>`
      }`;
  }
}

function editOf(saved: Publication | null): Edit {
  const draft = publicationDraft(saved);
  return { saved, savedKey: draftKey(draft), draft, facts: null, factsError: null, errors: {} };
}
