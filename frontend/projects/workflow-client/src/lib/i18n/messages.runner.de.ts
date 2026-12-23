/**
 * Texte, die der Runner braucht: Teil von `MESSAGES_DE` und Katalog der Web Components
 * (`@apollo29/workflow-elements`, ADR 19). So stehen sie nur einmal da.
 */
export const MESSAGES_RUNNER_DE = {
  // Status eines Durchlaufs (aus 2.x workflow.status.ts)
  'status.instance.running': 'Läuft',
  'status.instance.waiting_event': 'Wartet auf eine Rückmeldung',
  'status.instance.waiting_timer': 'Wartet auf den nächsten Termin',
  'status.instance.completed': 'Abgeschlossen',
  'status.instance.failed': 'Fehlgeschlagen',
  'status.instance.cancelled': 'Abgebrochen',
  'status.instance.rejected': 'Abgelehnt',
  'status.instance.waitingText.running': 'Läuft im Hintergrund …',
  'status.instance.waitingText.cancelled': 'Der Ablauf wurde abgebrochen.',
  'status.instance.waitingText.waiting_event':
    'Wartet auf eine Rückmeldung von aussen – hier ist gerade nichts zu tun.',
  'status.instance.waitingText.waiting_timer':
    'Wartet auf den nächsten Termin – es geht automatisch weiter.',
  'status.instance.finishedText.completed': 'Der Ablauf ist abgeschlossen.',
  'status.instance.finishedText.failed': 'Der Ablauf ist abgebrochen.',
  'status.instance.finishedText.cancelled': 'Der Ablauf wurde abgebrochen.',
  'status.instance.finishedText.rejected': 'Die Freigabe wurde abgelehnt.',

  // Runner (F-50 bis F-56)
  'runner.label': 'Schritt',
  'runner.loading': 'Wird geladen …',
  'runner.interactive': 'Bitte ausfüllen',
  'runner.waitingSub': 'Wartet auf einen Unter-Ablauf – es geht automatisch weiter.',
  'runner.waitingTasks': 'Wartet auf Aufgaben – sind alle erledigt, geht es automatisch weiter.',
  'runner.waitingApproval': 'Wartet auf eine Freigabe – es geht danach automatisch weiter.',
  'runner.refresh': 'Aktualisieren',
  'runner.retry': 'Erneut versuchen',
  'runner.back': 'Ein Schritt zurück',
  'runner.error': 'Das hat nicht geklappt: {message}',
  'runner.sending': 'Wird gesendet …',
  'runner.stillRunning': 'Das dauert länger als erwartet. Später nochmals nachsehen.',
  'runner.sent.title': 'Gespeichert',
  'runner.sent.text': 'Hier gibt es nichts mehr zu tun.',
  'runner.yes': 'Ja',
  'runner.no': 'Nein',
  'runner.empty': '—',
  'runner.select.none': '— Bitte wählen —',
  'runner.date.format': 'JJJJ-MM-TT',
  'runner.file.choose': 'Datei wählen',
  'runner.file.checking': 'Wird geprüft …',
  'runner.file.done': 'Hochgeladen: {name}',
  'runner.file.stored': 'Bereits hochgeladen.',
  'runner.file.unavailable': 'Datei-Upload nur über die Seite der Anwendung.',
  'runner.file.failed': 'Der Upload hat nicht geklappt. Bitte nochmals versuchen.',

  // Fehler der API
  'error.network': 'Der Server ist nicht erreichbar. Bitte die Verbindung prüfen.',
  'error.unauthorized': 'Bitte anmelden.',
  'error.forbidden': 'Dafür fehlt das Recht.',
  'error.session_expired':
    'Die Sitzung ist abgelaufen. Bitte die Seite neu laden und es nochmals versuchen.',
  'error.not_found': 'Nicht gefunden.',
  'error.internal_error': 'Auf dem Server ist ein Fehler aufgetreten.',
  'error.unknown': 'Etwas hat nicht geklappt.',
  'error.fieldsTitle': 'Bitte die markierten Angaben prüfen.',
} as const;

export type WfRunnerMessageKey = keyof typeof MESSAGES_RUNNER_DE;

export type WfRunnerMessages = Record<WfRunnerMessageKey, string>;
