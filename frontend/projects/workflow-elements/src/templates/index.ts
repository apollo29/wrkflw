/**
 * Eigener Einstieg für `<wf-templates>` (ADR 19): Der HTML-Editor (TipTap) ist gross, wer nur
 * die übrigen Elemente braucht, lädt ihn nicht. Einstellungen gelten für beide Einstiege.
 */
import { WfHtmlField } from './wf-html-field';
import { WfTemplates } from './wf-templates';

export { configureWorkflowElements } from '../config';
export type { WfElementsConfig } from '../config';
export { WfApiError } from '../api';
export type { WfTemplatesApi } from '../api';
export { WfTemplates };
export type { WfTemplateEventDetail } from './wf-templates';
export { MESSAGES_TEMPLATES } from './messages.de';

const elements = { 'wf-html-field': WfHtmlField, 'wf-templates': WfTemplates } as const;
for (const [name, element] of Object.entries(elements)) {
  if (!customElements.get(name)) {
    customElements.define(name, element);
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'wf-html-field': WfHtmlField;
    'wf-templates': WfTemplates;
  }
}
