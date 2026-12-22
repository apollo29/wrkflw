import { MESSAGES_TEMPLATES_DE } from '../../../workflow-client/src/lib/i18n/messages.templates.de';

/** Texte von `<wf-templates>`; sie stecken nur im Einstieg `wf-templates.js`. */
export const MESSAGES_TEMPLATES = {
  ...MESSAGES_TEMPLATES_DE,
  'templates.none': 'Wähle eine Vorlage oder lege mit «+ Vorlage» eine neue an.',
  'templates.newTitle': 'Neue Vorlage',
  'templates.idTaken': 'Diese ID gibt es schon.',
} as const;
