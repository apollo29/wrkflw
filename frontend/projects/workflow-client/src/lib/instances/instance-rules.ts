import type { InstanceStatus, InstanceSummary } from '../api/models';

/** Durchläufe je Seite; «Weitere laden» holt die nächsten. */
export const INSTANCE_PAGE_SIZE = 50;

/** Reihenfolge im Filter. */
export const INSTANCE_STATUSES: readonly InstanceStatus[] = [
  'running',
  'waiting_event',
  'waiting_timer',
  'completed',
  'failed',
  'cancelled',
  'rejected',
];

/** Status aus einer Adresse oder einem Attribut; alles Unbekannte heisst «alle». */
export function asInstanceStatus(value: string | null | undefined): InstanceStatus | null {
  return INSTANCE_STATUSES.find((s) => s === value) ?? null;
}

/** Beendet: Abbrechen geht nicht mehr. */
export function isFinished({ status }: InstanceSummary): boolean {
  return !['running', 'waiting_event', 'waiting_timer'].includes(status);
}

/** Fehlgeschlagene lassen sich fortsetzen oder endgültig abbrechen, solange ihr Inhalt da ist. */
export function canResume(i: InstanceSummary): boolean {
  return i.status === 'failed' && i.resumable === true;
}

/** Schritt-Arten der Kurzform (`structure`) auf die Farben der Oberfläche. */
const STEP_COLORS: Readonly<Record<string, string>> = {
  interactive: 'interactive',
  timer: 'timer',
  automatic: 'automatic',
  workflow: 'workflow',
  check: 'data-check',
  write: 'data-write',
  api: 'api-call',
  'otp-request': 'otp-request',
  'otp-verify': 'otp-verify',
};

export function stepColor(kind: string): string {
  return STEP_COLORS[kind] ?? 'automatic';
}
