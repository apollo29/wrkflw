import { MESSAGES_EDITOR_DE } from '../../../workflow-client/src/lib/i18n/messages.editor.de';
import { MESSAGES_TEMPLATES } from '../templates/messages.de';

/** Texte von `<wf-editor>`; sie stecken nur im Einstieg `wf-editor.js`. */
export const MESSAGES_EDITOR = {
  ...MESSAGES_TEMPLATES,
  ...MESSAGES_EDITOR_DE,
  'nav.backToWorkflows': '← Alle Workflows',
  'editor.newTitle': 'Neuer Workflow',
  'editor.message.idTaken': 'Die ID «{id}» ist schon vergeben.',
  'editor.message.stale':
    'Nicht gespeichert: Jemand hat den Workflow inzwischen geändert. Seine Fassung zeigt die Seite nach dem Neuladen.',
  'editor.stale.title': 'Workflow inzwischen geändert',
  'editor.stale.text':
    'Jemand hat diesen Workflow geändert, seit du ihn geöffnet hast. Speicherst du trotzdem, gilt deine Fassung statt der anderen. Brichst du ab, bleibt deine hier offen.',
  'editor.stale.overwrite': 'Trotzdem speichern',
  'editor.catalogs.failed':
    'Einige Auswahllisten liessen sich nicht laden. Gespeicherte Angaben bleiben erhalten.',

  'step.kind.approval': 'Freigabe',
  'step.kind.approval.description': 'Wartet, bis eine Person mit der Rolle entscheidet.',
  'editor.approval.role': 'Rolle',
  'editor.approval.role.hint':
    'Wer sie hat, entscheidet. Ein Formular muss vorangehen; Ablehnen beendet den Ablauf.',
  'editor.approval.dueDays': 'Frist in Tagen (optional)',
  'editor.approval.dueDays.hint': 'Ab der Anfrage, 0 bis 365. Sie sortiert die Liste.',

  'editor.order.up': '{name} nach oben',
  'editor.order.down': '{name} nach unten',
  'editor.order.field': 'Feld {name}',
  'editor.order.transition': 'Übergang {n}',

  'editor.fields.sensitive': 'Heikles Feld',
  'editor.fields.sensitive.hint': 'Die API gibt den Wert nicht aus.',
  'editor.fields.options': 'Beschriftungen: {list}',
  'editor.fields.options.hint':
    'Sie benennen gespeicherte Werte und ergeben keine Auswahlliste. Ändern in der JSON-Ansicht.',
  'editor.fields.options.position':
    'Ein einfacher Text beschriftet die Zahl seiner Position, der erste die 0. Für andere Werte braucht es «value» und «label».',
  'editor.timer.until': 'Wartet bis «{until}». Eine Wartezeit ersetzt diesen Ausdruck.',
  'editor.html.failed':
    'Der HTML-Editor liess sich nicht laden (wf-templates.js). Der Quelltext lässt sich trotzdem bearbeiten.',
} as const;
