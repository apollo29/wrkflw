import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import type {
  SourceArea,
  WfSourceEventDetail,
  WfSourceManager,
} from '@apollo29/workflow-elements/admin';
import { WfElementLoading } from '../elements/element-loading';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import type { WfUnsavedChanges } from '../shell/unsaved-changes';

/** In der Adresse heissen die Bereiche deutsch. */
const AREAS: Readonly<Record<string, SourceArea>> = {
  verbindungen: 'connections',
  modelle: 'models',
  endpunkte: 'endpoints',
  trigger: 'triggers',
};

/**
 * Reiter «Datenquellen» (9.16): Verbindungen, Datenmodelle, Endpunkte und Trigger. Bereich und Auswahl
 * stehen in der Adresse (`?bereich=modelle&id=antrag`), damit sie sich verlinken lassen. Die Anzeige ist
 * `<wf-source-manager>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-data-sources',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (state() === 'ready') {
      <wf-source-manager
        #manager
        [config]="config"
        [area]="area()"
        [sourceId]="id()"
        (wf-source-change)="onChange($any($event).detail)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfDataSourcesPage implements WfUnsavedChanges {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly area = computed<SourceArea>(
    () => new Map(Object.entries(AREAS)).get(this.params().get('bereich') ?? '') ?? 'connections',
  );
  protected readonly id = computed(() => this.params().get('id'));

  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements/admin'));
  private readonly element = viewChild<ElementRef<WfSourceManager>>('manager');

  hasUnsavedChanges(): boolean {
    return this.element()?.nativeElement.dirty ?? false;
  }

  async save(): Promise<boolean> {
    return (await this.element()?.nativeElement.save()) ?? false;
  }

  protected onChange({ area, sourceId }: WfSourceEventDetail): void {
    const [bereich] = Object.entries(AREAS).find(([, a]) => a === area)!;
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { bereich, id: sourceId },
      // Ein anderer Bereich ist ein eigener Eintrag im Verlauf: «Zurück» führt vom Modell zur Verbindung.
      replaceUrl: area === this.area(),
    });
  }
}
