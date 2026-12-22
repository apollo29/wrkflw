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
import { elementsConfig } from '../elements/elements-api';
import { loadElement } from '../elements/load-element';

/**
 * Eine Freigabe mit den eingereichten Angaben und dem Entscheid (ADR 18). Die Anzeige ist
 * `<wf-approval>` aus `@apollo29/workflow-elements` (ADR 19). Wer entscheiden darf, prüft der Server.
 */
@Component({
  selector: 'wf-approval-detail',
  imports: [WfElementLoading],
  changeDetection: ChangeDetectionStrategy.OnPush,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: `
    @if (state() === 'ready') {
      <wf-approval
        [config]="config"
        [approvalId]="id()"
        (wf-approval-decided)="decided.emit($any($event).detail)"
      />
    } @else {
      <wf-element-loading [failed]="state() === 'failed'" />
    }
  `,
})
export class WfApprovalDetail {
  readonly approvalId = input.required<number | string>();
  /** Entschieden, ohne Kommentar und Angaben. */
  readonly decided = output<WfApprovalEventDetail>();

  protected readonly id = computed(() => String(this.approvalId()));
  protected readonly config = elementsConfig();
  protected readonly state = loadElement(() => import('@apollo29/workflow-elements'));
}
