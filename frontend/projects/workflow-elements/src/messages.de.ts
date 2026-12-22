import { MESSAGES_ACTIONS_DE } from '../../workflow-client/src/lib/i18n/messages.actions.de';
import { MESSAGES_APPROVALS_DE } from '../../workflow-client/src/lib/i18n/messages.approvals.de';
import { MESSAGES_OVERVIEW_DE } from '../../workflow-client/src/lib/i18n/messages.overview.de';
import { MESSAGES_RUNNER_DE } from '../../workflow-client/src/lib/i18n/messages.runner.de';
import type { MESSAGES_ADMIN } from './admin/messages.de';
import type { MESSAGES_EDITOR } from './editor/messages.de';

/** Deutscher Nachrichtenkatalog der Web Components; ersetzbar über `messages`. */
export const MESSAGES_ELEMENTS_DE = {
  ...MESSAGES_ACTIONS_DE,
  ...MESSAGES_RUNNER_DE,
  ...MESSAGES_OVERVIEW_DE,
  ...MESSAGES_APPROVALS_DE,

  'state.discarded':
    'Der Zugang zur API hat gewechselt. Die ungespeicherten Änderungen gehörten zum vorigen und sind verworfen.',

  // Übersicht
  'overview.count': '{n} Workflows.',
} as const;

export type WfElementMessages = Record<
  keyof typeof MESSAGES_ELEMENTS_DE | keyof typeof MESSAGES_EDITOR | keyof typeof MESSAGES_ADMIN,
  string
>;
