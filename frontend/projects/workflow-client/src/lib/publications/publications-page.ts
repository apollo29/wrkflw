import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  signal,
  untracked,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import { firstValueFrom, map } from 'rxjs';
import { WfApiError } from '../api/api-error';
import { WfCapabilities } from '../api/capabilities';
import type { DefinitionSummary, Publication } from '../api/models';
import { WorkflowApi } from '../api/workflow-api';
import type { FormErrors } from '../data-sources/data-source-forms';
import { WfI18n, WfTranslatePipe } from '../i18n/i18n';
import type { WfMessageKey } from '../i18n/messages.de';
import { wfBeforeUnload, wfConfirmDiscard, WfUnsavedChanges } from '../shell/unsaved-changes';
import { WfBanner } from '../ui/banner';
import { WfButton } from '../ui/button';
import { WfDialogService } from '../ui/dialog';
import { WfField } from '../ui/field';
import { WfPill, WfPillKind } from '../ui/pill';
import { WfToastService } from '../ui/toast';
import {
  draftKey,
  exampleUrl,
  localDate,
  PublicationDraft,
  publicationDraft,
  PublicationFacts,
  publicationFacts,
  PublicationStatus,
  publicationStatus,
  setFixedValue,
  setFromUrl,
  toPublicationInput,
  validatePublication,
} from './publication-forms';

const STATUS_PILL: Readonly<Record<PublicationStatus, WfPillKind>> = {
  active: 'ok',
  off: 'neutral',
  expired: 'error',
};

const STATUS_LABEL: Readonly<Record<PublicationStatus, WfMessageKey>> = {
  active: 'publications.status.active',
  off: 'publications.status.off',
  expired: 'publications.status.expired',
};

/**
 * Reiter «Veröffentlichungen»: öffentliche Adressen, über die Unbekannte einen Workflow
 * starten. Den Start selbst, mit Captcha und Ratenbegrenzung, bietet die Host-App an.
 * Die Auswahl steht in der Adresse (`?name=anmeldung`), damit sie sich verlinken lässt.
 */
@Component({
  selector: 'wf-publications',
  imports: [WfBanner, WfButton, WfField, WfPill, WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-g12 wf-ds' },
  template: `
    @if (capabilities.publications()) {
      <aside
        class="wf-zone wf-zone--soft wf-c-3 wf-c-md-4 wf-c-sm-12 wf-ds__list"
        [attr.aria-label]="'publications.label' | wfT"
      >
        @for (p of publications(); track p.name) {
          <button
            type="button"
            class="wf-ds__item"
            [class.wf-ds__item--on]="p.name === activeName()"
            [attr.aria-current]="p.name === activeName() ? 'true' : null"
            [attr.data-item]="p.name"
            (click)="open(p.name)"
          >
            <span class="wf-ds__title wf-mono">{{ p.name }}</span>
            <span class="wf-muted">{{ workflowName(p.definitionId) }}</span>
            <span class="wf-muted">
              <wf-pill [kind]="pillKind(p)">{{ statusLabel(p) }}</wf-pill>
              {{ 'publications.starts' | wfT: { n: p.starts } }}
            </span>
          </button>
        } @empty {
          <p class="wf-hint">{{ 'publications.empty' | wfT }}</p>
        }
        <button
          type="button"
          wfButton
          variant="text"
          size="sm"
          (click)="startNew()"
          data-testid="pub-new"
        >
          {{ 'publications.new' | wfT }}
        </button>
      </aside>

      <section
        class="wf-zone wf-c-9 wf-c-md-8 wf-c-sm-12 wf-ds__form"
        [attr.aria-label]="'publications.form' | wfT: { name: draft().name }"
      >
        @if (message(); as m) {
          <wf-banner [tone]="m.tone" data-testid="pub-message">{{ m.text }}</wf-banner>
        }
        @if (!editing()) {
          <p class="wf-muted">{{ 'publications.none' | wfT }}</p>
        } @else {
          @if (dirty()) {
            <wf-pill kind="timer" [dot]="true" data-testid="pub-dirty">{{
              'state.unsaved' | wfT
            }}</wf-pill>
          }
          <div class="wf-g12">
            <wf-field
              class="wf-c-6 wf-c-sm-12"
              [label]="'publications.name' | wfT"
              [hint]="'publications.name.hint' | wfT"
              [error]="err('name')"
            >
              <input
                class="wf-inp wf-mono"
                [value]="draft().name"
                [readonly]="!isNew()"
                (input)="patch({ name: $any($event.target).value })"
                data-testid="pub-name"
              />
            </wf-field>
            <wf-field
              class="wf-c-6 wf-c-sm-12"
              [label]="'publications.workflow' | wfT"
              [error]="err('definitionId')"
            >
              <select
                class="wf-inp"
                (change)="chooseWorkflow($any($event.target).value)"
                data-testid="pub-workflow"
              >
                <option value="" [selected]="draft().definitionId === ''">
                  {{ 'publications.workflow.choose' | wfT }}
                </option>
                @for (w of workflowOptions(); track w.id) {
                  <option [value]="w.id" [selected]="w.id === draft().definitionId">
                    {{ w.name || w.id }}
                  </option>
                }
              </select>
            </wf-field>
            <wf-field
              class="wf-c-12"
              [label]="'publications.title' | wfT"
              [hint]="'publications.title.hint' | wfT"
              [error]="err('title')"
            >
              <input
                class="wf-inp"
                [value]="draft().title"
                (input)="patch({ title: $any($event.target).value })"
                data-testid="pub-title"
              />
            </wf-field>
            <wf-field
              class="wf-c-12"
              [label]="'publications.description' | wfT"
              [error]="err('description')"
            >
              <textarea
                class="wf-inp"
                rows="3"
                [value]="draft().description"
                (input)="patch({ description: $any($event.target).value })"
                data-testid="pub-description"
              ></textarea>
            </wf-field>
            <div class="wf-c-6 wf-c-sm-12 wf-ds__secret">
              <span class="wf-field-label">{{ 'publications.active' | wfT }}</span>
              <label class="wf-ds__switch">
                <input
                  type="checkbox"
                  role="switch"
                  [checked]="draft().active"
                  (change)="patch({ active: $any($event.target).checked })"
                  data-testid="pub-active"
                />
                {{ 'publications.active' | wfT }}
              </label>
            </div>
            <wf-field
              class="wf-c-6 wf-c-sm-12"
              [label]="'publications.validUntil' | wfT"
              [hint]="'publications.validUntil.hint' | wfT"
              [error]="err('validUntil')"
            >
              <input
                class="wf-inp"
                type="date"
                [value]="draft().validUntil"
                (input)="patch({ validUntil: $any($event.target).value })"
                data-testid="pub-valid-until"
              />
            </wf-field>
          </div>

          @if (facts(); as f) {
            <div class="wf-ds__block" data-testid="pub-inputs">
              <span class="wf-field-label">{{ 'publications.inputs' | wfT }}</span>
              @if (f.inputs.length === 0) {
                <p class="wf-hint">{{ 'publications.inputs.none' | wfT }}</p>
              } @else {
                <div class="wf-g12 wf-ds__brow wf-muted">
                  <span class="wf-c-4 wf-c-sm-12">{{ 'publications.inputs.input' | wfT }}</span>
                  <span class="wf-c-5 wf-c-sm-8">{{ 'publications.inputs.fixed' | wfT }}</span>
                  <span class="wf-c-3 wf-c-sm-4">{{ 'publications.inputs.fromUrl' | wfT }}</span>
                </div>
                @for (input of f.inputs; track input.name) {
                  <div class="wf-g12 wf-ds__brow" [attr.data-input]="input.name">
                    <span class="wf-c-4 wf-c-sm-12">
                      {{ input.label }}
                      <span class="wf-mono wf-muted">{{ input.name }}</span>
                      @if (input.required) {
                        <wf-pill kind="plain">{{ 'publications.inputs.required' | wfT }}</wf-pill>
                      }
                    </span>
                    <input
                      type="text"
                      class="wf-inp wf-c-5 wf-c-sm-8"
                      [attr.aria-label]="'publications.inputs.fixed' | wfT"
                      [placeholder]="input.example"
                      [value]="draft().fixedInputs[input.name] ?? ''"
                      (input)="setFixed(input.name, $any($event.target).value)"
                    />
                    <span class="wf-c-3 wf-c-sm-4 wf-ds__check">
                      <input
                        type="checkbox"
                        [attr.aria-label]="'publications.inputs.fromUrl' | wfT"
                        [checked]="draft().urlInputs.includes(input.name)"
                        (change)="setUrl(input.name, $any($event.target).checked)"
                      />
                    </span>
                    @if (err('inputs.' + input.name); as e) {
                      <span class="wf-c-12 wf-ds__error" role="alert">{{ e }}</span>
                    }
                  </div>
                }
              }
              @if (err('inputs'); as e) {
                <span class="wf-ds__error" role="alert" data-testid="pub-inputs-error">{{
                  e
                }}</span>
              }
            </div>
            @if (f.writeSteps.length > 0) {
              <wf-banner tone="info" data-testid="pub-writes">{{
                'publications.writes' | wfT: { steps: f.writeSteps.join(', ') }
              }}</wf-banner>
            }
          }

          <div class="wf-ds__block">
            <span class="wf-field-label">{{ 'publications.url' | wfT }}</span>
            @if (!isNew() && current(); as c) {
              <div class="wf-g12">
                <input
                  class="wf-inp wf-mono wf-c-9 wf-c-sm-12"
                  readonly
                  [attr.aria-label]="'publications.url' | wfT"
                  [value]="c.url"
                  data-testid="pub-url"
                />
                <button
                  type="button"
                  wfButton
                  class="wf-c-3 wf-c-sm-12"
                  (click)="copy(c.url)"
                  data-testid="pub-copy"
                >
                  {{ 'publications.url.copy' | wfT }}
                </button>
              </div>
              @if (example(); as e) {
                <p class="wf-hint wf-mono" data-testid="pub-example">
                  {{ 'publications.url.example' | wfT: { url: e } }}
                </p>
              }
            } @else {
              <p class="wf-hint">{{ 'publications.url.pending' | wfT }}</p>
            }
          </div>

          <div class="wf-ds__foot">
            @if (!isNew()) {
              <button
                type="button"
                wfButton
                variant="danger"
                (click)="remove()"
                data-testid="pub-delete"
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
              data-testid="pub-save"
            >
              {{ 'action.save' | wfT }}
            </button>
          </div>
        }
      </section>
    } @else if (capabilities.settled()) {
      <wf-banner
        class="wf-c-12"
        tone="info"
        [heading]="'publications.unavailable' | wfT"
        data-testid="pub-unavailable"
        >{{ 'publications.unavailable.hint' | wfT }}</wf-banner
      >
    }
  `,
})
export class WfPublicationsPage implements WfUnsavedChanges {
  protected readonly capabilities = inject(WfCapabilities);
  private readonly api = inject(WorkflowApi);
  private readonly i18n = inject(WfI18n);
  private readonly dialogs = inject(WfDialogService);
  private readonly toasts = inject(WfToastService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Gewählter Name aus der Adresse. */
  private readonly selected = toSignal(this.route.queryParamMap.pipe(map((p) => p.get('name'))), {
    initialValue: null,
  });

  protected readonly publications = signal<readonly Publication[]>([]);
  private readonly workflows = signal<readonly DefinitionSummary[]>([]);
  /** Zuletzt gespeicherter Stand; liefert die fertige Adresse. */
  protected readonly current = signal<Publication | null>(null);
  protected readonly draft = signal<PublicationDraft>(publicationDraft(null));
  private readonly savedKey = signal(draftKey(publicationDraft(null)));
  protected readonly facts = signal<PublicationFacts | null>(null);
  protected readonly editing = signal(false);
  protected readonly isNew = signal(false);
  protected readonly busy = signal(false);
  protected readonly message = signal<{ tone: 'ok' | 'error'; text: string } | null>(null);
  private readonly errors = signal<Readonly<Record<string, string>>>({});

  protected readonly dirty = computed(
    () => this.editing() && draftKey(this.draft()) !== this.savedKey(),
  );
  protected readonly activeName = computed(() => (this.isNew() ? null : this.selected()));
  protected readonly example = computed(() => {
    const c = this.current();
    return c ? exampleUrl(c.url, this.draft().urlInputs) : null;
  });

  /** Zur Wahl stehen aktive Workflows, dazu der gewählte, auch wenn er gerade nicht aktiv ist. */
  protected readonly workflowOptions = computed(() =>
    this.workflows().filter((w) => w.status === 'active' || w.id === this.draft().definitionId),
  );

  constructor() {
    effect(() => {
      if (this.capabilities.publications()) {
        untracked(() => void this.loadLists());
      }
    });
    effect(() => {
      const on = this.capabilities.publications();
      const name = this.selected();
      untracked(() => {
        if (on) {
          void this.select(name);
        }
      });
    });
    wfBeforeUnload(() => this.hasUnsavedChanges());
  }

  hasUnsavedChanges(): boolean {
    return this.dirty();
  }

  async save(): Promise<boolean> {
    const inputs = this.facts()?.inputs ?? null;
    if (!this.check(validatePublication(this.draft(), inputs))) {
      return false;
    }
    const body = toPublicationInput(this.draft(), inputs ? inputs.map((i) => i.name) : null);
    this.busy.set(true);
    try {
      const saved = await firstValueFrom(
        this.isNew()
          ? this.api.publications.create(body)
          : this.api.publications.update(this.current()?.name ?? body.name, body),
      );
      this.markSaved(saved);
      this.isNew.set(false);
      this.message.set({
        tone: 'ok',
        text: this.i18n.t('publications.saved', { name: saved.name }),
      });
      await this.loadList();
      this.navigate(saved.name);
      return true;
    } catch (error) {
      this.showError(error);
      return false;
    } finally {
      this.busy.set(false);
    }
  }

  protected workflowName(id: string): string {
    return this.workflows().find((w) => w.id === id)?.name || id;
  }

  protected pillKind(p: Publication): WfPillKind {
    return STATUS_PILL[publicationStatus(p, localDate(new Date()))];
  }

  protected statusLabel(p: Publication): string {
    return this.i18n.t(STATUS_LABEL[publicationStatus(p, localDate(new Date()))]);
  }

  protected err(key: string): string | null {
    return this.errors()[key] ?? null;
  }

  protected patch(change: Partial<PublicationDraft>): void {
    this.message.set(null);
    this.draft.update((d) => ({ ...d, ...change }));
  }

  protected setFixed(input: string, value: string): void {
    this.message.set(null);
    this.draft.update((d) => setFixedValue(d, input, value));
  }

  protected setUrl(input: string, on: boolean): void {
    this.message.set(null);
    this.draft.update((d) => setFromUrl(d, input, on));
  }

  protected chooseWorkflow(id: string): void {
    this.patch({ definitionId: id });
    void this.loadFacts(id);
  }

  protected async open(name: string): Promise<void> {
    if ((name !== this.selected() || this.isNew()) && (await this.confirmLeave())) {
      this.isNew.set(false);
      this.navigate(name);
    }
  }

  protected async startNew(): Promise<void> {
    if (!(await this.confirmLeave())) {
      return;
    }
    this.markSaved(null);
    this.isNew.set(true);
    this.message.set(null);
    this.errors.set({});
    this.facts.set(null);
    if (this.selected() !== null) {
      this.navigate(null);
    }
  }

  protected async copy(url: string): Promise<void> {
    try {
      await navigator.clipboard.writeText(url);
      this.toasts.show({ message: this.i18n.t('publications.url.copied') });
    } catch {
      // Ohne Zugriff auf die Zwischenablage bleibt die Adresse zum Markieren stehen.
    }
  }

  protected async remove(): Promise<void> {
    const name = this.draft().name;
    const ok = await this.dialogs.confirm({
      title: this.i18n.t('publications.delete.title', { name }),
      text: this.i18n.t('publications.delete.text'),
      cancelValue: false,
      actions: [
        { value: true, label: this.i18n.t('action.delete'), variant: 'danger' },
        { value: false, label: this.i18n.t('action.cancel') },
      ],
    });
    if (!ok) {
      return;
    }
    try {
      await firstValueFrom(this.api.publications.delete(name));
      this.editing.set(false);
      this.current.set(null);
      await this.loadList();
      this.navigate(null);
      this.message.set({ tone: 'ok', text: this.i18n.t('publications.deleted', { name }) });
    } catch (error) {
      this.showError(error);
    }
  }

  private async loadLists(): Promise<void> {
    try {
      const [, workflows] = await Promise.all([
        this.loadList(),
        firstValueFrom(this.api.definitions.list()),
      ]);
      this.workflows.set(workflows.definitions);
    } catch (error) {
      this.showError(error);
    }
  }

  private async loadList(): Promise<void> {
    this.publications.set((await firstValueFrom(this.api.publications.list())).publications);
  }

  private async select(name: string | null): Promise<void> {
    this.errors.set({});
    if (!name) {
      if (!this.isNew()) {
        this.editing.set(false);
      }
      return;
    }
    if (name !== this.draft().name) {
      this.message.set(null);
    }
    try {
      const publication = await firstValueFrom(this.api.publications.get(name));
      this.markSaved(publication);
      this.isNew.set(false);
      await this.loadFacts(publication.definitionId);
    } catch (error) {
      this.showError(error);
    }
  }

  /** Startangaben des Workflows; eine überholte Antwort gilt nicht mehr. */
  private async loadFacts(id: string): Promise<void> {
    this.facts.set(null);
    if (id === '') {
      return;
    }
    try {
      const facts = publicationFacts(await firstValueFrom(this.api.definitions.get(id)));
      if (this.draft().definitionId === id) {
        this.facts.set(facts);
      }
    } catch {
      // Ohne Startangaben prüft die Engine beim Speichern.
    }
  }

  private markSaved(p: Publication | null): void {
    const draft = publicationDraft(p);
    this.current.set(p);
    this.draft.set(draft);
    this.savedKey.set(draftKey(draft));
    this.editing.set(true);
  }

  private async confirmLeave(): Promise<boolean> {
    return (
      !this.dirty() ||
      wfConfirmDiscard(this.dialogs, this.i18n, this.i18n.t('publications.switch.text'))
    );
  }

  private navigate(name: string | null): void {
    void this.router.navigate([], {
      queryParams: { name },
      queryParamsHandling: 'replace',
      replaceUrl: true,
      relativeTo: this.route,
    });
  }

  /** Prüfungen im Client: Schlüssel → Text; `true`, wenn alles stimmt. */
  private check(errors: FormErrors): boolean {
    const texts: Record<string, string> = {};
    for (const [field, key] of Object.entries(errors)) {
      texts[field] = this.i18n.tDynamic(key);
    }
    this.errors.set(texts);
    if (Object.keys(texts).length > 0) {
      this.message.set({ tone: 'error', text: this.i18n.t('error.fieldsTitle') });
      return false;
    }
    return true;
  }

  /** Feldfehler der Engine ans Feld, ein vergebener Name an den Namen, sonst ein Banner. */
  private showError(error: unknown): void {
    const e = WfApiError.from(error);
    if (e.code === 'exists') {
      this.errors.set({ name: this.i18n.t('publications.name.taken') });
      this.message.set({ tone: 'error', text: this.i18n.t('error.fieldsTitle') });
      return;
    }
    const texts: Record<string, string> = {};
    for (const [field, messages] of Object.entries(e.fieldErrors())) {
      texts[field] = messages.join(' ');
    }
    this.errors.set(texts);
    if (Object.keys(texts).length > 0) {
      this.message.set({ tone: 'error', text: this.i18n.t('error.fieldsTitle') });
      return;
    }
    const key = `error.${e.code}`;
    const known = this.i18n.tDynamic(key);
    this.message.set({
      tone: 'error',
      text: e.message || (known !== key ? known : this.i18n.t('error.unknown')),
    });
  }
}
