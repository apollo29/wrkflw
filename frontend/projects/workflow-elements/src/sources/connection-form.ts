import { html, nothing, type TemplateResult } from 'lit';
import type {
  AuthType,
  Connection,
  ConnectionTest,
} from '../../../workflow-client/src/lib/api/models';
import {
  AUTH_TYPES,
  type ConnectionDraft,
  connectionDraft,
  enteredSecret,
  type FormErrors,
  toConnectionInput,
  validateConnection,
} from '../../../workflow-client/src/lib/data-sources/data-source-forms';
import type { WfDataSourcesApi } from '../api';
import type { Html } from '../form/fields';
import { SourceForm, type SourceHost, type UsageGroup } from './source-form';

const NO_SECRET = { secret: '', user: '', password: '' } as const;

/**
 * Eine Verbindung (F-133 bis F-139). Zugangsdaten kommen nie vom Server, er nennt nur, ob welche
 * hinterlegt sind. Eingegebene stehen nur im Entwurf und im Feld; sie gehen einmal an die API und sind
 * danach weg, ebenso beim Abbrechen, beim Wechsel der Anmeldung und wenn das Element verschwindet.
 */
export class ConnectionForm extends SourceForm<ConnectionDraft, Connection> {
  readonly area = 'connections';
  protected readonly auditType = 'connection';
  protected readonly idField = 'id';

  #stored: boolean;
  /** Bei einer gespeicherten Verbindung ist «Ersetzen» offen. */
  #replacing = false;
  #busy: 'replace' | 'test' | null = null;
  #test: ConnectionTest | null = null;

  constructor(host: SourceHost, connection: Connection | null) {
    super(host, connectionDraft(connection), connection?.id ?? null);
    this.#stored = connection?.secretStored ?? false;
  }

  title(): string {
    const { t } = this.host;
    return this.id === null
      ? t('sources.connection.newTitle')
      : t('sources.connection.label', { id: this.id });
  }

  /** Beim Ersetzen zählen Zugangsdaten nicht als Änderung; «Übernehmen» speichert sie sofort. */
  protected override key(d: ConnectionDraft): string {
    return JSON.stringify(d.id !== '' && d.id === this.id ? { ...d, ...NO_SECRET } : d);
  }

  override get entered(): boolean {
    return this.dirty || enteredSecret(this.draft) !== '';
  }

  protected draftOf(saved: Connection): ConnectionDraft {
    return connectionDraft(saved);
  }

  protected validate(d: ConnectionDraft): FormErrors {
    const pending = this.id !== null && this.#replacing && enteredSecret(d) !== '';
    return {
      ...validateConnection(d),
      // Sonst sähe es so aus, als wären sie mitgespeichert.
      ...(pending ? { secret: 'sources.connection.secretPending' } : {}),
    };
  }

  protected send(api: WfDataSourcesApi, d: ConnectionDraft): Promise<Connection> {
    if (this.id === null) {
      return api.createConnection(toConnectionInput(d));
    }
    // Ändern schickt nie Zugangsdaten; Ersetzen ist ein eigener Aufruf und steht im Protokoll.
    return api.updateConnection(this.id, toConnectionInput({ ...d, ...NO_SECRET }));
  }

  protected override accept(saved: Connection, sent: ConnectionDraft): void {
    super.accept(saved, sent);
    this.#stored = saved.secretStored;
    this.#test = null;
    this.forgetSecrets();
  }

  remove(api: WfDataSourcesApi, id: string): Promise<unknown> {
    return api.deleteConnection(id);
  }

  protected override forgetSecrets(): void {
    this.#replacing = false;
    if (enteredSecret({ ...this.draft, authType: 'basic' }) !== '' || this.draft.secret !== '') {
      this.draft = { ...this.draft, ...NO_SECRET };
    }
    this.host.update();
  }

  protected override async loadUsage(
    api: WfDataSourcesApi,
    id: string,
    signal: AbortSignal,
  ): Promise<readonly UsageGroup[]> {
    const { models, endpoints = [] } = await api.connectionUsage(id, signal);
    const { t } = this.host;
    return [
      {
        label: t('sources.connection.usage', { n: models.length }),
        area: 'models',
        ids: models,
      },
      {
        label: t('sources.connection.usageEndpoints', { n: endpoints.length }),
        area: 'endpoints',
        ids: endpoints,
      },
    ];
  }

  protected override get unused(): string {
    return this.host.t('sources.connection.usage.none');
  }

  protected shows(field: string): boolean {
    return (
      ['id', 'name', 'baseUrl', 'authType'].includes(field) ||
      (field === 'authHeader' && this.draft.authType === 'api_key') ||
      (field === 'secret' &&
        this.draft.authType !== 'none' &&
        (this.id === null || this.#replacing))
    );
  }

  override patch(change: Partial<ConnectionDraft>): void {
    this.#test = null; // Das Ergebnis galt für den gespeicherten Stand.
    super.patch(change);
  }

  async #replace(): Promise<void> {
    const { api, t } = this.host;
    const secret = enteredSecret(this.draft);
    if (api === null || this.id === null || this.#busy !== null) {
      return;
    }
    if (secret === '') {
      this.reject({ secret: t('sources.connection.secretMissing') });
      return;
    }
    this.errors = {};
    this.#busy = 'replace';
    this.host.notify(this, null);
    try {
      this.#stored = (await api.replaceSecret(this.id, secret)).secretStored;
      this.#test = null;
      this.forgetSecrets();
      this.host.notify(this, { ok: true, text: t('sources.connection.replaced') });
      this.host.fields.focus('[data-replace]');
      this.loadDetails();
    } catch (error) {
      this.fail(error);
    } finally {
      this.#busy = null;
      this.host.update();
    }
  }

  #cancelReplace(): void {
    this.errors = {};
    this.forgetSecrets();
    this.host.notify(this, null);
    this.host.fields.focus('[data-replace]');
  }

  async #runTest(): Promise<void> {
    const { api } = this.host;
    if (api === null || this.id === null || this.#busy !== null) {
      return;
    }
    this.#busy = 'test';
    this.#test = null;
    this.host.notify(this, null);
    try {
      this.#test = await api.testConnection(this.id);
    } catch (error) {
      this.fail(error);
    } finally {
      this.#busy = null;
      this.host.update();
    }
  }

  protected renderFields(): TemplateResult {
    const { t, fields: f } = this.host;
    const { draft, errors } = this;
    return html`<div class="columns">
        ${f.text({
          id: 'connection-id',
          label: t('sources.id'),
          hint: t('sources.id.fixed'),
          error: errors['id'],
          value: draft.id,
          mono: true,
          readOnly: this.id !== null || this.saving,
          set: (id) => this.patch({ id }),
        })}
        ${f.text({
          id: 'connection-name',
          label: t('sources.name'),
          error: errors['name'],
          value: draft.name,
          set: (name) => this.patch({ name }),
        })}
        ${f.text({
          id: 'connection-url',
          label: t('sources.connection.baseUrl'),
          hint: t('sources.connection.baseUrl.hint'),
          error: errors['baseUrl'],
          value: draft.baseUrl,
          mono: true,
          inputMode: 'url',
          wide: true,
          set: (baseUrl) => this.patch({ baseUrl }),
        })}
        ${f.select({
          id: 'connection-auth',
          label: t('sources.connection.auth'),
          error: errors['authType'],
          value: draft.authType,
          options: AUTH_TYPES.map((a) => ({ value: a, label: t(`sources.connection.auth.${a}`) })),
          set: (authType) => this.patch({ authType: authType as AuthType, ...NO_SECRET }),
        })}
        ${
          draft.authType === 'api_key'
            ? f.text({
                id: 'connection-header',
                label: t('sources.connection.headerName'),
                error: errors['authHeader'],
                value: draft.authHeader,
                mono: true,
                placeholder: 'X-Api-Key',
                set: (authHeader) => this.patch({ authHeader }),
              })
            : nothing
        }
      </div>
      ${draft.authType === 'none' ? nothing : this.#renderSecret()}
      ${this.id === null ? nothing : this.#renderTest()}`;
  }

  #renderSecret(): TemplateResult {
    const { t } = this.host;
    const entering = this.id === null || this.#replacing;
    return html`<fieldset part="group" data-secret>
      <legend part="field-label" class="field-label">
        ${t(`sources.connection.secret.${this.draft.authType}`)}
      </legend>
      ${
        entering
          ? this.#renderInputs()
          : html`<div class="inline">
              <span class="pill" part="pill" data-stored data-state=${this.#stored ? 'ok' : nothing}
                >${t(`sources.connection.${this.#stored ? 'stored' : 'notStored'}`)}</span
              >
              <button
                type="button"
                part="button"
                data-replace
                @click=${() => {
                  this.#replacing = true;
                  this.host.notify(this, null);
                  this.host.fields.focus('[data-secret] input');
                }}
              >
                ${t('sources.connection.replace')}
              </button>
            </div>`
      }
      <p class="hint" part="hint">${t('sources.connection.secretHint')}</p>
    </fieldset>`;
  }

  #renderInputs(): Html {
    const { t, fields: f } = this.host;
    const { draft, errors } = this;
    const replacing = this.id !== null;
    return html`<div
        class="columns"
        @keydown=${(e: KeyboardEvent) => {
          // Die Eingabetaste gälte sonst dem ganzen Formular.
          if (replacing && e.key === 'Enter') {
            e.preventDefault();
            this.host.track(this.#replace());
          }
        }}
      >
        ${
          draft.authType === 'basic'
            ? html`${f.text({
                id: 'connection-user',
                label: t('sources.connection.user'),
                error: errors['secret'],
                value: draft.user,
                set: (user) => this.patch({ user }),
              })}
              ${f.text({
                id: 'connection-password',
                label: t('sources.connection.password'),
                type: 'password',
                value: draft.password,
                set: (password) => this.patch({ password }),
              })}`
            : f.text({
                id: 'connection-secret',
                label: t(`sources.connection.secret.${draft.authType}`),
                error: errors['secret'],
                type: 'password',
                wide: true,
                value: draft.secret,
                set: (secret) => this.patch({ secret }),
              })
        }
      </div>
      ${
        replacing
          ? html`<div class="actions" part="actions">
              <button
                type="button"
                part="button"
                data-replace-apply
                aria-disabled=${this.#busy === 'replace' ? 'true' : nothing}
                @click=${() => this.host.track(this.#replace())}
              >
                ${t('sources.connection.replaceApply')}
              </button>
              <button
                type="button"
                part="button"
                data-replace-cancel
                @click=${() => this.#cancelReplace()}
              >
                ${t('action.cancel')}
              </button>
            </div>`
          : nothing
      }`;
  }

  #renderTest(): TemplateResult {
    const { t } = this.host;
    const test = this.#test;
    return html`<div class="inline">
        <button
          type="button"
          part="button"
          data-test
          aria-describedby="connection-test-hint"
          aria-disabled=${this.#busy === 'test' ? 'true' : nothing}
          @click=${() => void this.#runTest()}
        >
          ${t('sources.connection.test')}
        </button>
        <span role="status" class="inline"
          >${
            test === null
              ? nothing
              : html`<span
                    class="pill"
                    part="pill"
                    data-test-result
                    data-state=${test.ok ? 'ok' : 'error'}
                    >${
                      test.status === null
                        ? t('sources.connection.testFailed', { ms: test.durationMs })
                        : t('sources.connection.testResult', {
                            status: test.status,
                            ms: test.durationMs,
                          })
                    }</span
                  >
                  ${!test.ok && test.message ? html`<span part="text">${test.message}</span>` : nothing}`
          }</span
        >
      </div>
      <p id="connection-test-hint" class="hint" part="hint">
        ${t('sources.connection.testHint')}
      </p>`;
  }
}
