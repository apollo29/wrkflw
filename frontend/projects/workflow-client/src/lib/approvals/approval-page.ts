import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { WfTranslatePipe } from '../i18n/i18n';
import { WfButton } from '../ui/button';
import { WfApprovalDetail } from './approval-detail';

/** Seite `:id` aus `workflowApprovalRoutes`: eine Freigabe mit eigener Adresse. */
@Component({
  selector: 'wf-approval-page',
  imports: [RouterLink, WfApprovalDetail, WfButton, WfTranslatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: { class: 'wf-run-page' },
  template: `
    <div class="wf-ed-row">
      <a wfButton variant="text" routerLink="..">{{ 'approvals.back' | wfT }}</a>
    </div>
    <wf-approval-detail [approvalId]="id()" />
  `,
})
export class WfApprovalPage {
  readonly id = input.required<string>();
}
