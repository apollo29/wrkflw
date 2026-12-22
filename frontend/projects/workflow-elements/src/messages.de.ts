import { MESSAGES_ACTIONS_DE } from '../../workflow-client/src/lib/i18n/messages.actions.de';
import { MESSAGES_OVERVIEW_DE } from '../../workflow-client/src/lib/i18n/messages.overview.de';
import { MESSAGES_RUNNER_DE } from '../../workflow-client/src/lib/i18n/messages.runner.de';
import type { MESSAGES_TEMPLATES } from './templates/messages.de';

/** Deutscher Nachrichtenkatalog der Web Components; ersetzbar über `messages`. */
export const MESSAGES_ELEMENTS_DE = {
  ...MESSAGES_ACTIONS_DE,
  ...MESSAGES_RUNNER_DE,
  ...MESSAGES_OVERVIEW_DE,

  // Übersicht
  'overview.count': '{n} Workflows.',

  // «Meine Freigaben»
  'approvals.title': 'Meine Freigaben',
  'approvals.empty': 'Zurzeit wartet nichts auf eine Freigabe.',
  'approvals.range': '{from}–{to} von {total}',
  'approvals.previous': 'Vorherige',
  'approvals.next': 'Nächste',
  'approvals.pages': 'Seiten',
  'approvals.back': 'Zurück zur Liste',

  // Freigabe
  'approval.outdated': 'Der Stand hat sich inzwischen geändert.',
  'approval.subject': 'Bezug',
  'approval.level': 'Stufe',
  'approval.role': 'Rolle',
  'approval.requested': 'Angefragt',
  'approval.due': 'Frist',
  'approval.overdue': 'Überfällig',
  'approval.state.open': 'Offen',
  'approval.state.approved': 'Freigegeben',
  'approval.state.rejected': 'Abgelehnt',
  'approval.state.skipped': 'Entfallen',
  'approval.fields': 'Eingereichte Angaben',
  'approval.noFields': 'Es liegen keine Angaben vor.',
  'approval.hidden': 'Verborgen',
  'approval.value.file': 'Datei vorhanden',
  'approval.value.fileOpen': 'Datei öffnen',
  'approval.value.complex': 'Nicht darstellbar',
  'approval.previous': 'Frühere Entscheide',
  'approval.decision': 'Entscheid',
  'approval.decidedBy': '{state} von {name}',
  'approval.approve': 'Freigeben',
  'approval.reject': 'Ablehnen',
  'approval.blocked.submitter':
    'Wer Angaben eingereicht hat, kann nicht selbst entscheiden. Eine andere Person ist dafür nötig.',
  'approval.blocked.other_level':
    'Wer schon eine andere Stufe entschieden hat, kann hier nicht entscheiden. Eine andere Person ist dafür nötig.',
  'approval.blocked.role': 'Hier entscheidet nur, wer die Rolle «{role}» hat.',
  'approval.blocked.not_open': 'Diese Freigabe ist nicht mehr offen.',
  'approval.blocked.unknown': 'Hier ist kein Entscheid möglich.',
  'approval.dialog.approve': '«{title}» freigeben?',
  'approval.dialog.reject': '«{title}» ablehnen?',
  'approval.dialog.rejectHint': 'Der Ablauf endet damit.',
  'approval.dialog.comment': 'Kommentar (freiwillig)',
  'approval.dialog.cancel': 'Abbrechen',
  'approval.dialog.sending': 'Wird gespeichert …',

  'error.approval_denied': 'Hier ist kein Entscheid möglich.',
} as const;

export type WfElementMessages = Record<
  keyof typeof MESSAGES_ELEMENTS_DE | keyof typeof MESSAGES_TEMPLATES,
  string
>;
