/** Web Components der Workflow-Engine (ADR 19). Der Import registriert die Elemente. */
import { WfApproval } from './approvals/wf-approval';
import { WfApprovals } from './approvals/wf-approvals';
import { WfOverview } from './overview/wf-overview';
import { WfRunner } from './runner/wf-runner';

export { ELEMENTS_VERSION } from './version';
export { configureWorkflowElements } from './config';
export type {
  WfElementsConfig,
  WfSubmittedFile,
  WfUploadContext,
  WfUploadFile,
  WfUploadResult,
} from './config';
export { WfApiError } from './api';
export type {
  WfApprovalApi,
  WfElementsApi,
  WfOverviewApi,
  WfRunnerApi,
  WfTemplatesApi,
} from './api';
export { WfApproval, WfApprovals, WfOverview, WfRunner };
export type { WfApprovalEventDetail } from './approvals/wf-approval';
export type { Approval, ApprovalItem, ApprovalList, Decision } from './approvals/model';
export type { WfDefinitionDeletedDetail } from './delete-workflow';
export type { WfStepEventDetail } from './runner/wf-runner';
export type { CurrentStep } from '../../workflow-client/src/lib/api/models';
export { MESSAGES_ELEMENTS_DE } from './messages.de';
export type { WfElementMessages } from './messages.de';

// Zweimal geladen (zwei Skript-Tags, Turbo) darf nicht stören.
const elements = {
  'wf-runner': WfRunner,
  'wf-approval': WfApproval,
  'wf-approvals': WfApprovals,
  'wf-overview': WfOverview,
} as const;
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) {
    customElements.define(name, element);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-runner': WfRunner;
    'wf-approval': WfApproval;
    'wf-approvals': WfApprovals;
    'wf-overview': WfOverview;
  }
}
