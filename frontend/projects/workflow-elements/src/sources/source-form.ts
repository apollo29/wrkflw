import { html, nothing, type TemplateResult } from 'lit';
import type {
  AuditEntry,
  Connection,
  DefinitionSummary,
  ModelInfo,
} from '../../../workflow-client/src/lib/api/models';
import { auditText } from '../../../workflow-client/src/lib/data-sources/audit-text';
import type { FormErrors } from '../../../workflow-client/src/lib/data-sources/data-source-forms';
import { WfApiError, type WfDataSourcesApi } from '../api';
import type { Fields, Html, Translate } from '../form/fields';

/** Bereiche, wie sie `area` und das Ereignis nennen. */
export type SourceArea = 'connections' | 'models' | 'endpoints' | 'triggers';

/** Was die Auswahlfelder anbieten; je Bereich nur, was er braucht. */
export interface SourceLists {
  readonly connections?: readonly Connection[];
  /** Alle Datenmodelle, auch die der Host-App. */
  readonly models?: readonly ModelInfo[];
  readonly workflows?: readonly DefinitionSummary[];
}

/** Was ein Formular vom Element braucht. */
export interface SourceHost {
  /** `null`, solange das Element nicht auf der Seite steht. */
  readonly api: WfDataSourcesApi | null;
  readonly t: Translate;
  readonly fields: Fields;
  readonly lists: SourceLists;
  /** Die Listen liessen sich nicht laden; die Meldung dazu zeigt das Element. */
  readonly listsFailed: boolean;
  update(): void;
  /** Zeigt etwas an, solange dieses Formular offen ist. */
  notify(form: SourceForm, notice: { readonly ok: boolean; readonly text: string } | null): void;
  /** Speichert den offenen Eintrag. */
  save(): void;
  /** Ein Wechsel wartet, bis das fertig ist. */
  track(work: Promise<unknown>): void;
  saved(form: SourceForm, wasNew: boolean): void;
  errorText(error: WfApiError): string;
  dateTime(iso: string): string;
  banner(error: string | null, retry: () => unknown): Html;
  /** Öffnet einen Eintrag eines anderen Bereichs; `null`, wenn es den Bereich hier nicht gibt. */
  link(area: string, id: string): (() => void) | null;
}

/** Einträge, die diesen verwenden, z. B. «Verwendet von 2 Endpunkt(en):». */
export interface UsageGroup {
  readonly label: string;
  readonly area: string;
  readonly ids: readonly string[];
}

const AUDIT_LIMIT = 5;

/**
 * Ein offener Eintrag mit allem, was dazugehört. Späte Antworten landen bei ihm, nicht beim inzwischen
 * offenen: Jeder Eintrag bekommt ein eigenes Formular.
 */
export abstract class SourceForm<D extends object = object, R = unknown> {
  abstract readonly area: SourceArea;
  /** So heisst die Art im Protokoll. */
  protected abstract readonly auditType: string;
  /** Feld mit dem festen Namen des Eintrags. */
  protected abstract readonly idField: 'id' | 'name';

  saving = false;
  protected errors: Readonly<Record<string, string>> = {};
  /** `null`, solange die Verwendung nicht bekannt ist. */
  protected usage: readonly UsageGroup[] | null = null;
  #savedKey: string;
  #audit: readonly AuditEntry[] | null = null;
  #auditError: string | null = null;
  #load = new AbortController();

  constructor(
    protected readonly host: SourceHost,
    protected draft: D,
    /** Name des gespeicherten Eintrags; `null`, solange er neu ist. */
    public id: string | null,
  ) {
    this.#savedKey = this.key(draft);
  }

  protected abstract draftOf(saved: R): D;
  /** Prüfungen im Browser: Feld → Schlüssel des Textes. */
  protected abstract validate(draft: D): FormErrors;
  protected abstract send(api: WfDataSourcesApi, draft: D): Promise<R>;
  abstract remove(api: WfDataSourcesApi, id: string): Promise<unknown>;
  protected abstract renderFields(): TemplateResult;
  /** Ist der Platz für die Meldung zu diesem Feld sichtbar? */
  protected abstract shows(field: string): boolean;
  abstract title(): string;

  /** Was als Änderung zählt. */
  protected key(draft: D): string {
    return JSON.stringify(draft);
  }

  /** Feld der API → Feld des Formulars. */
  protected fieldOf(field: string): string {
    return field;
  }

  protected loadUsage(
    _api: WfDataSourcesApi,
    _id: string,
    _signal: AbortSignal,
  ): Promise<readonly UsageGroup[] | null> {
    return Promise.resolve(null);
  }

  /** Die Listen oder der Entwurf haben sich geändert; holt nach, was davon abhängt. */
  follow(): void {}

  /** Vergisst eingegebene Zugangsdaten. */
  protected forgetSecrets(): void {}

  get dirty(): boolean {
    return this.key(this.draft) !== this.#savedKey;
  }

  /** Auch, was {@link dirty} nicht mitzählt: neue Zugangsdaten vor «Übernehmen». */
  get entered(): boolean {
    return this.dirty;
  }

  get locked(): boolean {
    return this.usage?.some((g) => g.ids.length > 0) ?? false;
  }

  /** Das Element verlässt die Seite, oder ein anderer Eintrag geht auf. */
  close(): void {
    this.#load.abort();
    this.forgetSecrets();
  }

  /** Holt Verwendung und Protokoll. */
  loadDetails(): void {
    this.#load.abort();
    const { signal } = (this.#load = new AbortController());
    const { api } = this.host;
    const { id } = this;
    if (api === null || id === null) {
      return;
    }
    this.#auditError = null;
    void (async () => this.loadUsage(api, id, signal))().then(
      (usage) => {
        if (!signal.aborted) {
          this.usage = usage;
          this.host.update();
        }
      },
      () => undefined, // Ohne Verwendung bleibt Löschen offen; die Engine prüft ohnehin.
    );
    void (async () => api.sourceAudit(this.auditType, id, AUDIT_LIMIT, signal))()
      .then(
        ({ entries }) =>
          () =>
            (this.#audit = entries),
        (error: unknown) => () => (this.#auditError = this.host.errorText(WfApiError.from(error))),
      )
      .then((apply) => {
        if (!signal.aborted) {
          apply();
          this.host.update();
        }
      });
  }

  patch(change: Partial<D>): void {
    this.draft = { ...this.draft, ...change };
    this.host.notify(this, null);
    this.follow();
  }

  /** `false`, wenn es nicht geklappt hat. */
  async save(): Promise<boolean> {
    const { api } = this.host;
    if (api === null || this.saving) {
      return false;
    }
    const errors = Object.entries(this.validate(this.draft));
    if (errors.length > 0) {
      this.reject(Object.fromEntries(errors.map(([field, key]) => [field, this.host.t(key)])));
      return false;
    }
    const sent = this.draft;
    const wasNew = this.id === null;
    this.errors = {};
    this.saving = true;
    this.host.notify(this, null);
    try {
      this.accept(await this.send(api, sent), sent);
      this.host.saved(this, wasNew);
      return true;
    } catch (error) {
      this.fail(error);
      return false;
    } finally {
      this.saving = false;
      this.host.update();
    }
  }

  /** Übernimmt den gespeicherten Stand. */
  protected accept(saved: R, sent: D): void {
    const fresh = this.draftOf(saved);
    const id = (fresh as Record<string, unknown>)[this.idField] as string;
    this.id = id;
    // Was inzwischen dazukam, bleibt stehen und gilt als ungespeichert.
    this.draft = this.draft === sent ? fresh : { ...this.draft, [this.idField]: id };
    this.#savedKey = this.key(fresh);
  }

  /** Meldung der API: an die Felder, sonst oben. */
  protected fail(e: unknown): void {
    const error = WfApiError.from(e);
    const fields = Object.entries(error.fields);
    if (error.code === 'exists') {
      this.reject({ [this.idField]: this.host.t(`sources.${this.idField}.taken`) });
    } else if (fields.length > 0) {
      this.reject(
        Object.fromEntries(fields.map(([field, texts]) => [this.fieldOf(field), texts.join(' ')])),
      );
    } else {
      this.host.notify(this, { ok: false, text: this.host.errorText(error) });
    }
  }

  protected reject(errors: Readonly<Record<string, string>>): void {
    this.errors = errors;
    const entries = Object.entries(errors);
    const other = entries.filter(([field]) => !this.shows(field)).map(([, text]) => text);
    const marked = other.length < entries.length ? [this.host.t('error.fieldsTitle')] : [];
    this.host.notify(this, { ok: false, text: [...marked, ...other].join(' ') });
    this.host.fields.focus('[aria-invalid="true"]');
  }

  render(onDelete: () => void): TemplateResult {
    const { t } = this.host;
    return html`<form
      class="form"
      part="form"
      novalidate
      aria-labelledby="source-title"
      aria-busy=${this.saving ? 'true' : nothing}
      @submit=${(e: SubmitEvent) => {
        e.preventDefault();
        this.host.save();
      }}
    >
      <h3 id="source-title" part="subtitle" tabindex="-1">${this.title()}</h3>
      ${this.renderFields()} ${this.#renderUsage()}
      <div class="actions" part="actions">
        <button
          type="submit"
          class="primary"
          part="button button-primary"
          data-save
          aria-disabled=${this.saving ? 'true' : nothing}
        >
          ${t('action.save')}
        </button>
        ${
          this.id === null
            ? nothing
            : html`<button
                type="button"
                class="danger"
                part="button button-danger"
                data-delete
                ?data-locked=${this.locked}
                aria-disabled=${this.locked ? 'true' : nothing}
                aria-describedby=${this.locked ? 'source-locked' : nothing}
                @click=${() => {
                  if (!this.locked) {
                    onDelete();
                  }
                }}
              >
                ${t('action.delete')}
              </button>`
        }
        <span role="status" part="hint" class="hint"
          >${this.dirty ? t('state.unsaved') : nothing}</span
        >
      </div>
      ${
        this.locked
          ? html`<p id="source-locked" class="hint" part="hint">${t('sources.deleteLocked')}</p>`
          : nothing
      }
      ${this.id === null ? nothing : this.#renderAudit()}
    </form>`;
  }

  /** Text, wenn nichts den Eintrag verwendet; `null`, wenn es dazu keine Auskunft gibt. */
  protected get unused(): string | null {
    return null;
  }

  #renderUsage(): Html {
    if (this.usage === null) {
      return nothing;
    }
    const used = this.usage.filter((g) => g.ids.length > 0);
    return html`<div data-usage>
      ${
        used.length === 0 && this.unused !== null
          ? html`<p class="hint" part="hint">${this.unused}</p>`
          : used.map(
              (g) =>
                html`<p class="inline" part="text">
                  <strong>${g.label}</strong>
                  ${g.ids.map((id) => {
                    const open = this.host.link(g.area, id);
                    return open === null
                      ? html`<span class="mono">${id}</span>`
                      : html`<button type="button" class="link mono" part="link" @click=${open}>
                          ${id}
                        </button>`;
                  })}
                </p>`,
            )
      }
    </div>`;
  }

  #renderAudit(): TemplateResult {
    const { t, dateTime } = this.host;
    return html`<details part="audit" data-audit>
      <summary part="audit-title">${t('sources.audit')}</summary>
      ${
        this.#auditError !== null
          ? this.host.banner(this.#auditError, () => this.loadDetails())
          : this.#audit === null
            ? html`<p class="hint" part="hint">${t('runner.loading')}</p>`
            : this.#audit.length === 0
              ? html`<p class="hint" part="hint">${t('sources.audit.none')}</p>`
              : html`<ul part="list">
                  ${this.#audit.map(
                    (e) =>
                      html`<li part="item">
                        <span part="text">${auditText(t, e)}</span>
                        <span class="hint" part="hint">${dateTime(e.at)}</span>
                      </li>`,
                  )}
                </ul>`
      }
    </details>`;
  }
}
