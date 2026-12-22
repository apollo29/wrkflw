import { MESSAGES_INSTANCES_DE } from '../../../workflow-client/src/lib/i18n/messages.instances.de';
import { MESSAGES_NAV_DE } from '../../../workflow-client/src/lib/i18n/messages.nav.de';
import { MESSAGES_PUBLICATIONS_DE } from '../../../workflow-client/src/lib/i18n/messages.publications.de';
import { MESSAGES_SOURCES_DE } from '../../../workflow-client/src/lib/i18n/messages.sources.de';
import { MESSAGES_UNSAVED_DE } from '../../../workflow-client/src/lib/i18n/messages.unsaved.de';

/** Texte der Verwaltung; sie stecken nur im Einstieg `wf-admin.js`. */
export const MESSAGES_ADMIN = {
  ...MESSAGES_UNSAVED_DE,
  ...MESSAGES_NAV_DE,
  ...MESSAGES_INSTANCES_DE,
  ...MESSAGES_PUBLICATIONS_DE,
  ...MESSAGES_SOURCES_DE,
  'publications.none':
    'Wähle eine Veröffentlichung oder lege mit «+ Veröffentlichung» eine neue an.',
  'sources.none': 'Wähle einen Eintrag oder lege einen neuen an.',
} as const;
