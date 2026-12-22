/**
 * Eigener Einstieg für die Verwaltung (ADR 19): Seiten für Endpersonen laden ihn nicht. Er enthält
 * kein TipTap. Einstellungen gelten für alle Einstiege.
 */
import { WfInstances } from '../instances/wf-instances';
import { WfAdminNav } from '../nav/wf-admin-nav';
import { WfSourceManager } from '../sources/wf-source-manager';
import { WfPublicationManager } from '../publications/wf-publication-manager';

export { configureWorkflowElements } from '../config';
export type { WfElementsConfig } from '../config';
export { WfApiError } from '../api';
export type { WfDataSourcesApi, WfInstancesApi, WfPublicationsApi } from '../api';
export { WfAdminNav, WfInstances, WfPublicationManager, WfSourceManager };
export type { WfAdminPage } from '../nav/wf-admin-nav';
export type { WfInstancesEventDetail } from '../instances/wf-instances';
export type { WfPublicationEventDetail } from '../publications/wf-publication-manager';
export type { SourceArea } from '../sources/source-form';
export type { WfSourceEventDetail } from '../sources/wf-source-manager';
export { MESSAGES_ADMIN } from './messages.de';

const elements = {
  'wf-admin-nav': WfAdminNav,
  'wf-instances': WfInstances,
  'wf-publication-manager': WfPublicationManager,
  'wf-source-manager': WfSourceManager,
} as const;
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) {
    customElements.define(name, element);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-admin-nav': WfAdminNav;
    'wf-instances': WfInstances;
    'wf-publication-manager': WfPublicationManager;
    'wf-source-manager': WfSourceManager;
  }
}
