import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  inject,
} from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router } from '@angular/router';
import type { WfInstancesEventDetail } from '@apollo29/workflow-elements/admin';
import { WfElementLoading } from '../elements/element-loading';
import { elementLinks } from '../elements/element-links';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';
import { asInstanceStatus } from './instance-rules';

export { INSTANCE_PAGE_SIZE } from './instance-rules';

/**
 * Reiter «Instanzen»: Durchläufe mit Status, Verlauf und Abbrechen. Die Anzeige ist
 * `<wf-instances>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-instance-list',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  host: { class: 'wf-in' },
  template: `
    @if (state() === 'ready') {
      <wf-instances
        [config]="config"
        [status]="status()"
        [instanceUrl]="instanceUrl()"
        (wf-instances-change)="onChange($any($event).detail)"
        (click)="links.follow($event)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfInstanceList {
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  /** Filter aus der Adresse (`?status=failed`), damit die Ansicht verlinkbar ist. */
  private readonly params = toSignal(this.route.queryParamMap, { requireSync: true });
  protected readonly status = computed(() => asInstanceStatus(this.params().get('status')));

  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements/admin'));
  protected readonly links = elementLinks();
  /** Der Filter steht auch beim Durchlauf in der Adresse, für den Weg zurück. */
  protected readonly instanceUrl = this.links.urlWithQuery('{id}');

  protected onChange({ status }: WfInstancesEventDetail): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { status },
      replaceUrl: true,
    });
  }
}
