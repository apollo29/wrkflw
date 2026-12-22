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
  WfPublicationEventDetail,
  WfPublicationManager,
} from '@apollo29/workflow-elements/admin';
import { WfElementLoading } from '../elements/element-loading';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import type { WfUnsavedChanges } from '../shell/unsaved-changes';

/**
 * Reiter «Veröffentlichungen»: öffentliche Adressen, über die Unbekannte einen Workflow starten. Die
 * Anzeige ist `<wf-publication-manager>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-publications',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (state() === 'ready') {
      <wf-publication-manager
        #manager
        [config]="config"
        [publication]="publication()"
        (wf-publication-change)="onChange($any($event).detail)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfPublicationsPage implements WfUnsavedChanges {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Die Auswahl steht in der Adresse (`?name=anmeldung`), damit sie sich verlinken lässt. */
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly publication = computed(() => this.params().get('name'));

  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements/admin'));
  private readonly element = viewChild<ElementRef<WfPublicationManager>>('manager');

  hasUnsavedChanges(): boolean {
    return this.element()?.nativeElement.dirty ?? false;
  }

  async save(): Promise<boolean> {
    return (await this.element()?.nativeElement.save()) ?? false;
  }

  protected onChange({ publication }: WfPublicationEventDetail): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { name: publication },
      replaceUrl: true,
    });
  }
}
