import { MESSAGES_EDITOR_DE } from '../../../workflow-client/src/lib/i18n/messages.editor.de';
import { MESSAGES_TEMPLATES } from '../templates/messages.de';

/** Texte von `<wf-editor>`; sie stecken nur im Einstieg `wf-editor.js`. */
export const MESSAGES_EDITOR = {
  ...MESSAGES_TEMPLATES,
  ...MESSAGES_EDITOR_DE,
  'nav.backToWorkflows': '← Alle Workflows',
} as const;
