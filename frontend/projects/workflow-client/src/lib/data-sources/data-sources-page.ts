import { ChangeDetectionStrategy, Component, computed, inject, viewChild } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute } from '@angular/router';
import { map } from 'rxjs';
import { WfCapabilities } from '../api/capabilities';
import { WfI18n, WfTranslatePipe } from '../i18n/i18n';
import { wfBeforeUnload, WfUnsavedChanges } from '../shell/unsaved-changes';
import { WfBanner } from '../ui/banner';
import { WfConnectionEditor } from './connection-editor';
import { WfEndpointEditor } from './endpoint-editor';
import { WfModelEditor } from './model-editor';
import { WfTriggerEditor } from './trigger-editor';
import { SOURCE_AREAS, SourceArea } from './source-parts';

/**
 * Reiter «Datenquellen» (9.16): Verbindungen, Datenmodelle, Endpunkte und Trigger. Bereich und Auswahl
 * stehen in der Adresse (`?bereich=modelle&id=antrag`), damit sie sich verlinken lassen.
 *
 * Hat die Host-App die Datenquellen nicht eingeschaltet, fehlen ihre Routen. Die Shell
 * blendet den Reiter dann aus; wer die Adresse trotzdem aufruft, liest hier, was fehlt.
 */
@Component({
  selector: 'wf-data-sources',
  imports: [
    WfConnectionEditor,
    WfModelEditor,
    WfEndpointEditor,
    WfTriggerEditor,
    WfBanner,
    WfTranslatePipe,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (capabilities.dataSources()) {
      @switch (area()) {
        @case ('modelle') {
          <wf-model-editor [selectedId]="id()" />
        }
        @case ('endpunkte') {
          <wf-endpoint-editor [selectedId]="id()" />
        }
        @case ('trigger') {
          <wf-trigger-editor [selectedId]="id()" />
        }
        @default {
          <wf-connection-editor [selectedId]="id()" />
        }
      }
    } @else if (error(); as text) {
      <wf-banner tone="error" data-testid="sources-error">{{ text }}</wf-banner>
    } @else if (capabilities.settled()) {
      <wf-banner
        tone="info"
        [heading]="'sources.unavailable' | wfT"
        data-testid="sources-unavailable"
        >{{ 'sources.unavailable.hint' | wfT }}</wf-banner
      >
    }
  `,
})
export class WfDataSourcesPage implements WfUnsavedChanges {
  protected readonly capabilities = inject(WfCapabilities);
  private readonly i18n = inject(WfI18n);
  private readonly route = inject(ActivatedRoute);
  private readonly params = toSignal(
    this.route.queryParamMap.pipe(map((p) => ({ area: p.get('bereich'), id: p.get('id') }))),
    { initialValue: { area: null, id: null } },
  );
  /** Ohne Auskunft, etwa ohne Admin-Recht, ist offen, ob der Host etwas eingerichtet hat. */
  protected readonly error = computed(() => {
    const error = this.capabilities.error();
    const key = `error.${error?.code}`;
    const text = this.i18n.tDynamic(key);
    return error === null ? null : text === key ? this.i18n.t('error.unknown') : text;
  });
  protected readonly area = computed<SourceArea>(() => {
    const area = this.params().area as SourceArea | null;
    return area && SOURCE_AREAS.includes(area) ? area : 'verbindungen';
  });
  protected readonly id = computed(() => this.params().id);

  private readonly connection = viewChild(WfConnectionEditor);
  private readonly model = viewChild(WfModelEditor);
  private readonly endpoint = viewChild(WfEndpointEditor);
  private readonly trigger = viewChild(WfTriggerEditor);
  private readonly editor = computed(
    () => this.connection() ?? this.model() ?? this.endpoint() ?? this.trigger() ?? null,
  );

  constructor() {
    wfBeforeUnload(() => this.hasUnsavedChanges());
  }

  hasUnsavedChanges(): boolean {
    return this.editor()?.hasUnsavedChanges() ?? false;
  }

  save(): Promise<boolean> {
    return this.editor()?.save() ?? Promise.resolve(true);
  }
}
