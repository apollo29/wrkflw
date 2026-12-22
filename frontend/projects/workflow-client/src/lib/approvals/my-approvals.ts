import {
  ChangeDetectionStrategy,
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  input,
  output,
} from '@angular/core';
import type { WfApprovalEventDetail } from '@apollo29/workflow-elements';
import { WfElementLoading } from '../elements/element-loading';
import { elementLinks } from '../elements/element-links';
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';

/**
 * «Meine Freigaben»: die offenen Freigaben der eigenen Rollen (ADR 18). Die Anzeige ist
 * `<wf-approvals>` aus `@apollo29/workflow-elements` (ADR 19).
 */
@Component({
  selector: 'wf-my-approvals',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (state() === 'ready') {
      <wf-approvals
        [config]="config"
        [detailUrl]="url()"
        (click)="links.follow($event)"
        (wf-approval-decided)="decided.emit($any($event).detail)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfMyApprovals {
  /**
   * Adresse einer Freigabe mit `{id}`, z. B. `/freigaben/{id}`. Ohne Angabe die Unterseite `{id}` der
   * eigenen Route (`workflowApprovalRoutes`); `null` öffnet die Freigabe an Ort und Stelle.
   */
  readonly detailUrl = input<string | null>();
  /** Hier entschieden; nur, wenn die Freigabe an Ort und Stelle offen ist. */
  readonly decided = output<WfApprovalEventDetail>();

  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements'));
  protected readonly links = elementLinks();
  private readonly childUrl = this.links.url('{id}');
  protected readonly url = computed(() => {
    const url = this.detailUrl();
    return url === undefined ? this.childUrl() : url;
  });
}
