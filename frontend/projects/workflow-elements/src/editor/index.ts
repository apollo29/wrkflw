/**
 * Eigener Einstieg für `<wf-editor>` (ADR 19). Den HTML-Editor für Felder einer Aktion lädt er bei
 * Bedarf aus `wf-templates.js` nach. Einstellungen gelten für alle Einstiege.
 */
import { WfEditor } from './wf-editor';

export { configureWorkflowElements } from '../config';
export type { WfElementsConfig } from '../config';
export { WfApiError } from '../api';
export type { WfEditorApi } from '../api';
export { WfEditor };
export type { WfDefinitionDeletedDetail } from '../delete-workflow';
export type { WfDefinitionDiscardedDetail, WfDefinitionEventDetail } from './wf-editor';
export { MESSAGES_EDITOR } from './messages.de';

if (!customElements.get('wf-editor')) {
  customElements.define('wf-editor', WfEditor);
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-editor': WfEditor;
  }
}
