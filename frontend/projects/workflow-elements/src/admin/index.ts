/**
 * Eigener Einstieg für die Verwaltung (ADR 19): Seiten für Endpersonen laden ihn nicht. Er enthält
 * kein TipTap. Einstellungen gelten für alle Einstiege.
 */
import { WfInstances } from '../instances/wf-instances';

export { configureWorkflowElements } from '../config';
export type { WfElementsConfig } from '../config';
export { WfApiError } from '../api';
export type { WfInstancesApi } from '../api';
export { WfInstances };
export type { WfInstancesEventDetail } from '../instances/wf-instances';
export { MESSAGES_ADMIN } from './messages.de';

const elements = { 'wf-instances': WfInstances } as const;
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) {
    customElements.define(name, element);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-instances': WfInstances;
  }
}
