import { MESSAGES_ACTIONS_DE } from './messages.actions.de';
import { MESSAGES_APPROVALS_DE } from './messages.approvals.de';
import { MESSAGES_EDITOR_DE } from './messages.editor.de';
import { MESSAGES_INSTANCES_DE } from './messages.instances.de';
import { MESSAGES_OVERVIEW_DE } from './messages.overview.de';
import { MESSAGES_PUBLICATIONS_DE } from './messages.publications.de';
import { MESSAGES_RUNNER_DE } from './messages.runner.de';
import { MESSAGES_SOURCES_DE } from './messages.sources.de';
import { MESSAGES_TEMPLATES_DE } from './messages.templates.de';

/**
 * Deutscher Nachrichtenkatalog. Jeder sichtbare Text der Library steht hier; Templates
 * verwenden nur Schlüssel. Platzhalter in geschweiften Klammern: `{n}`, `{id}` …
 *
 * Die Host-App ersetzt Texte über `provideWorkflowAdmin({ messages: { … } })`.
 */
export const MESSAGES_DE = {
  ...MESSAGES_ACTIONS_DE,
  ...MESSAGES_RUNNER_DE,
  ...MESSAGES_OVERVIEW_DE,
  ...MESSAGES_TEMPLATES_DE,
  ...MESSAGES_EDITOR_DE,
  ...MESSAGES_APPROVALS_DE,
  ...MESSAGES_INSTANCES_DE,
  ...MESSAGES_PUBLICATIONS_DE,
  ...MESSAGES_SOURCES_DE,

  // Navigation und Shell
  'elements.loadFailed':
    'Dieser Teil der Oberfläche liess sich nicht laden. Bitte die Seite neu laden.',
  'app.title': 'Workflows',
  'nav.label': 'Bereiche',
  'nav.workflows': 'Workflows',
  'nav.instances': 'Instanzen',
  'nav.templates': 'Vorlagen',
  'nav.dataSources': 'Datenquellen',
  'nav.publications': 'Veröffentlichungen',
  'nav.backToWorkflows': '← Alle Workflows',
  'page.placeholder': 'Dieser Bereich folgt in Phase {phase}.',

  'runner.page.back': '← Alle Durchläufe',
  'runner.page.subject': 'Subjekt: {subject}',

  // Meldungen
  'toast.region': 'Meldungen',
  'theme.light': 'Hell',
  'theme.dark': 'Dunkel',
  'theme.label': 'Darstellung',
} as const;

export type WfMessageKey = keyof typeof MESSAGES_DE;

/** Ein vollständiger Katalog: dieselben Schlüssel, beliebige Texte. */
export type WfMessages = Record<WfMessageKey, string>;
