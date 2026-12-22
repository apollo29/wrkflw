/** Web Components der Workflow-Engine (ADR 19). Der Import registriert die Elemente. */
import { WfRunner } from './runner/wf-runner';

export { ELEMENTS_VERSION } from './version';
export { configureWorkflowElements } from './config';
export type { WfElementsConfig, WfUploadContext, WfUploadFile, WfUploadResult } from './config';
export { WfApiError } from './api';
export type { WfRunnerApi } from './api';
export { WfRunner };
export type { WfStepEventDetail } from './runner/wf-runner';
export type { CurrentStep } from '../../workflow-client/src/lib/api/models';
export { MESSAGES_RUNNER_DE } from '../../workflow-client/src/lib/i18n/messages.runner.de';

// Zweimal geladen (zwei Skript-Tags, Turbo) darf nicht stören.
if (!customElements.get('wf-runner')) {
  customElements.define('wf-runner', WfRunner);
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-runner': WfRunner;
  }
}
