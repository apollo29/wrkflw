import { ChangeDetectionStrategy, Component, computed, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import type { Connection, RestEndpoint } from '../api/models';
import { WfTranslatePipe } from '../i18n/i18n';
import { WfBanner } from '../ui/banner';
import { WfButton } from '../ui/button';
import { WfField } from '../ui/field';
import { WfPill } from '../ui/pill';
import {
  BODY_METHODS,
  ENDPOINT_METHODS,
  EndpointDraft,
  endpointDraft,
  toRestEndpoint,
  validateEndpoint,
} from './data-source-forms';
import { SourceListItem, WfDsAudit, WfDsList, WfSourceEditorBase } from './source-parts';

/**
 * Bereich «Endpunkte» (ADR 14): ein Aufruf einer Verbindung mit Methode, Pfad, JSON Schema
 * des Payloads und den Feldern der Antwort, die der Schritt «API-Aufruf» übernimmt.
 */
@Component({
  selector: 'wf-endpoint-editor',
  imports: [WfBanner, WfButton, WfDsAudit, WfDsList, WfField, WfPill, WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-g12 wf-ds' },
  template: `
    <wf-ds-list
      area="endpunkte"
      [label]="'sources.area.endpoints' | wfT"
      [items]="items()"
      [selected]="isNew() ? null : selectedId()"
      [empty]="'sources.endpoint.empty' | wfT"
      [newLabel]="'sources.endpoint.new' | wfT"
      [hint]="'sources.endpoint.listHint' | wfT"
      (open)="open($event)"
      (create)="startNew()"
      [switchTo]="switchAreaFn"
    />
    <section
      class="wf-zone wf-c-9 wf-c-md-8 wf-c-sm-12 wf-ds__form"
      [attr.aria-label]="'sources.endpoint.label' | wfT: { id: draft().name }"
    >
      @if (message(); as m) {
        <wf-banner [tone]="m.tone" data-testid="ds-message">{{ m.text }}</wf-banner>
      }
      @if (!editing()) {
        <p class="wf-muted">{{ 'sources.none' | wfT }}</p>
      } @else {
        @if (dirty()) {
          <wf-pill kind="timer" [dot]="true" data-testid="ds-dirty">{{
            'state.unsaved' | wfT
          }}</wf-pill>
        }
        <div class="wf-g12">
          <wf-field
            class="wf-c-4 wf-c-sm-12"
            [label]="'sources.name' | wfT"
            [hint]="'sources.id.fixed' | wfT"
            [error]="err('name')"
          >
            <input
              class="wf-inp wf-mono"
              [value]="draft().name"
              [readonly]="!isNew()"
              (input)="patch({ name: $any($event.target).value })"
              data-testid="endpoint-name"
            />
          </wf-field>
          <wf-field
            class="wf-c-4 wf-c-sm-12"
            [label]="'sources.endpoint.title' | wfT"
            [error]="err('label')"
          >
            <input
              class="wf-inp"
              [value]="draft().label"
              (input)="patch({ label: $any($event.target).value })"
              data-testid="endpoint-label"
            />
          </wf-field>
          <wf-field
            class="wf-c-4 wf-c-sm-12"
            [label]="'sources.model.connectionLabel' | wfT"
            [error]="err('connection')"
          >
            <select
              class="wf-inp"
              (change)="patch({ connection: $any($event.target).value })"
              data-testid="endpoint-connection"
            >
              <option value="" [selected]="draft().connection === ''">
                {{ 'sources.model.connectionChoose' | wfT }}
              </option>
              @for (c of connections(); track c.id) {
                <option [value]="c.id" [selected]="c.id === draft().connection">
                  {{ c.name }} ({{ c.id }})
                </option>
              }
            </select>
          </wf-field>
          <wf-field
            class="wf-c-2 wf-c-sm-4"
            [label]="'sources.endpoint.method' | wfT"
            [error]="err('method')"
          >
            <select
              class="wf-inp wf-mono"
              (change)="patch({ method: $any($event.target).value })"
              data-testid="endpoint-method"
            >
              @for (m of methods; track m) {
                <option [value]="m" [selected]="m === draft().method">{{ m }}</option>
              }
            </select>
          </wf-field>
          <wf-field
            class="wf-c-10 wf-c-sm-8"
            [label]="'sources.endpoint.path' | wfT"
            [hint]="pathHint()"
            [error]="err('path')"
          >
            <input
              class="wf-inp wf-mono"
              [value]="draft().path"
              placeholder="/kunden/{kundeId}/kontakte"
              (input)="patch({ path: $any($event.target).value })"
              data-testid="endpoint-path"
            />
          </wf-field>
        </div>

        @if (hasBody()) {
          <wf-field
            [label]="'sources.endpoint.schema' | wfT"
            [hint]="'sources.endpoint.schema.hint' | wfT"
            [error]="err('requestSchema')"
          >
            <textarea
              class="wf-inp wf-mono wf-ds__schema"
              rows="14"
              spellcheck="false"
              [value]="draft().schema"
              (input)="patch({ schema: $any($event.target).value })"
              data-testid="endpoint-schema"
            ></textarea>
          </wf-field>
        } @else {
          <p class="wf-hint">{{ 'sources.endpoint.noBody' | wfT }}</p>
        }

        <div class="wf-ds__block">
          <div class="wf-ds__head">
            <h2 class="wf-lbl">{{ 'sources.endpoint.response' | wfT }}</h2>
            <button
              type="button"
              wfButton
              variant="text"
              size="sm"
              (click)="addResponse()"
              data-testid="endpoint-response-add"
            >
              {{ 'sources.endpoint.responseAdd' | wfT }}
            </button>
          </div>
          @if (draft().responseFields.length > 0) {
            <div class="wf-ds__box" data-testid="endpoint-response">
              <div class="wf-g12 wf-ds__brow wf-ds__brow--head wf-hide-sm">
                <span class="wf-lbl wf-c-5">{{ 'sources.name' | wfT }}</span>
                <span class="wf-lbl wf-c-6">{{ 'sources.model.fieldPath' | wfT }}</span>
              </div>
              @for (f of draft().responseFields; track $index; let i = $index) {
                <div class="wf-g12 wf-ds__brow" [attr.data-response]="i">
                  <input
                    class="wf-inp wf-mono wf-c-5 wf-c-sm-5"
                    [attr.aria-label]="'sources.name' | wfT"
                    [value]="f.name"
                    (input)="setResponse(i, { name: $any($event.target).value })"
                  />
                  <input
                    class="wf-inp wf-mono wf-c-6 wf-c-sm-5"
                    [attr.aria-label]="'sources.model.fieldPath' | wfT"
                    placeholder="data.id"
                    [value]="f.path"
                    (input)="setResponse(i, { path: $any($event.target).value })"
                  />
                  <button
                    type="button"
                    wfButton
                    variant="icon"
                    class="wf-c-1 wf-c-sm-2"
                    [attr.aria-label]="'sources.endpoint.responseRemove' | wfT: { name: f.name }"
                    (click)="removeResponse(i)"
                  >
                    ×
                  </button>
                  @if (err('responseFields.' + i); as e) {
                    <span class="wf-c-12 wf-ds__error" role="alert">{{ e }}</span>
                  }
                </div>
              }
            </div>
          }
          @if (err('responseFields'); as e) {
            <span class="wf-ds__error" role="alert">{{ e }}</span>
          }
          <p class="wf-hint">{{ 'sources.endpoint.response.hint' | wfT }}</p>
        </div>

        <div class="wf-ds__foot">
          <span class="wf-ed-spacer"></span>
          @if (!isNew()) {
            <button
              type="button"
              wfButton
              variant="danger"
              (click)="remove()"
              data-testid="ds-delete"
            >
              {{ 'action.delete' | wfT }}
            </button>
          }
          <button
            type="button"
            wfButton
            variant="primary"
            [busy]="busy()"
            (click)="save()"
            data-testid="ds-save"
          >
            {{ 'action.save' | wfT }}
          </button>
        </div>
        @if (!isNew()) {
          <wf-ds-audit type="endpoint" [objectId]="draft().name" [reload]="auditReload()" />
        }
      }
    </section>
  `,
})
export class WfEndpointEditor extends WfSourceEditorBase<EndpointDraft> {
  readonly area = 'endpunkte' as const;
  protected readonly methods = ENDPOINT_METHODS;
  private readonly endpoints = signal<readonly RestEndpoint[]>([]);
  protected readonly connections = signal<readonly Connection[]>([]);
  protected readonly items = computed<SourceListItem[]>(() =>
    this.endpoints().map((e) => ({
      id: e.name,
      title: e.label,
      sub: `${e.method} ${e.path} · ${e.connection}`,
    })),
  );
  protected readonly hasBody = computed(() => BODY_METHODS.includes(this.draft().method));
  protected readonly pathHint = computed(() => {
    const params = [...this.draft().path.matchAll(/\{([A-Za-z_]\w*)\}/g)].map((m) => m[1]);
    return params.length > 0
      ? this.i18n.t('sources.endpoint.pathParams', { params: params.join(', ') })
      : this.i18n.t('sources.endpoint.path.hint');
  });

  constructor() {
    super();
    void this.loadLists();
  }

  protected empty(): EndpointDraft {
    return endpointDraft(null);
  }

  protected idOf(d: EndpointDraft): string {
    return d.name;
  }

  private async loadLists(): Promise<void> {
    try {
      const [endpoints, connections] = await Promise.all([
        firstValueFrom(this.api.dataSources.endpoints()),
        firstValueFrom(this.api.dataSources.connections()),
      ]);
      this.endpoints.set(endpoints.endpoints);
      this.connections.set(connections.connections);
    } catch (error) {
      this.showError(error);
    }
  }

  protected async fetch(name: string): Promise<void> {
    this.markSaved(endpointDraft(await firstValueFrom(this.api.dataSources.endpoint(name))));
  }

  private update(fn: (d: EndpointDraft) => void): void {
    this.message.set(null);
    this.draft.update((d) => {
      const copy: EndpointDraft = structuredClone(d);
      fn(copy);
      return copy;
    });
  }

  protected addResponse(): void {
    this.update((d) => d.responseFields.push({ name: '', path: '' }));
  }

  protected setResponse(i: number, change: Partial<{ name: string; path: string }>): void {
    this.update((d) => (d.responseFields[i] = { ...d.responseFields[i]!, ...change }));
  }

  protected removeResponse(i: number): void {
    this.update((d) => d.responseFields.splice(i, 1));
  }

  /** `responseFields.id` der Engine → Zeile des Felds. */
  private fieldKey = (field: string): string => {
    const m = /^responseFields\.(.+)$/.exec(field);
    if (!m || /^\d+$/.test(m[1]!)) {
      return field;
    }
    const i = this.draft().responseFields.findIndex((f) => f.name.trim() === m[1]);
    return i >= 0 ? `responseFields.${i}` : 'responseFields';
  };

  async save(): Promise<boolean> {
    const d = this.draft();
    if (!this.check(validateEndpoint(d))) {
      return false;
    }
    this.busy.set(true);
    try {
      const body = toRestEndpoint(d);
      const wasNew = this.isNew();
      const saved = wasNew
        ? await firstValueFrom(this.api.dataSources.createEndpoint(body))
        : await firstValueFrom(this.api.dataSources.updateEndpoint(d.name, body));
      this.isNew.set(false);
      this.markSaved(endpointDraft(saved));
      this.errors.set({});
      await this.loadLists();
      this.message.set({ tone: 'ok', text: this.i18n.t('sources.saved', { id: saved.name }) });
      this.auditReload.update((n) => n + 1);
      if (wasNew) {
        this.navigate(saved.name);
      }
      return true;
    } catch (error) {
      this.showError(error, this.fieldKey, ['endpoint']);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected async remove(): Promise<void> {
    const name = this.draft().name;
    if (!(await this.confirmDelete(name))) {
      return;
    }
    try {
      await firstValueFrom(this.api.dataSources.deleteEndpoint(name));
      this.editing.set(false);
      await this.loadLists();
      this.navigate(null);
      this.message.set({ tone: 'ok', text: this.i18n.t('sources.deleted', { id: name }) });
    } catch (error) {
      this.showError(error, this.fieldKey, ['endpoint']);
    }
  }
}
