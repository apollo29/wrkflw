import type { WfMessageKey } from '../i18n/messages.de';
import type { WfIconName } from './icon';

/**
 * Die Schritt-Arten des Editors (9.4). Der Bestätigungscode (ADR 13) besteht aus zwei
 * interaktiven Schritten mit Aktion: «Code anfordern» und «Code prüfen».
 */
export const STEP_KINDS = [
  'automatic',
  'interactive',
  'timer',
  'workflow',
  'data-check',
  'data-write',
  'api-call',
  'otp-request',
  'otp-verify',
] as const;
export type StepKind = (typeof STEP_KINDS)[number];

/** Arten, die immer paarweise entstehen: kein Wechsel per Auswahl, eine gemeinsame Karte. */
export const PAIRED_KINDS: readonly StepKind[] = ['otp-request', 'otp-verify'];

/** Karten in «Schritt hinzufügen»: «Code anfordern» legt beide Code-Schritte an. */
export const ADDABLE_KINDS: readonly StepKind[] = STEP_KINDS.filter((k) => k !== 'otp-verify');

/** Arten im Auswahlfeld «Art» eines bestehenden Schritts. */
export const SWITCHABLE_KINDS: readonly StepKind[] = STEP_KINDS.filter(
  (k) => !PAIRED_KINDS.includes(k),
);

export interface StepKindInfo {
  readonly kind: StepKind;
  readonly icon: WfIconName;
  /** CSS-Klasse mit den Farben der Art (`tokens.css`). */
  readonly colorClass: string;
  readonly label: WfMessageKey;
  readonly description: WfMessageKey;
}

export function stepKindInfo(kind: StepKind): StepKindInfo {
  return {
    kind,
    icon: kind,
    colorClass: `wf-k-${kind}`,
    label: `step.kind.${kind}`,
    description: `step.kind.${kind}.description`,
  };
}

/**
 * Art eines gespeicherten Schritts: Workflow, Datencheck, Daten schreiben und API-Aufruf sind
 * automatische Schritte mit einer bestimmten Aktion.
 */
export function stepKindOf(step: {
  readonly type?: string;
  readonly action?: string | null;
}): StepKind {
  switch (step.type) {
    case 'interactive':
      switch (step.action) {
        case 'otp_request':
          return 'otp-request';
        case 'otp_verify':
          return 'otp-verify';
        default:
          return 'interactive';
      }
    case 'timer':
      return 'timer';
  }
  switch (step.action) {
    case 'start_workflow':
      return 'workflow';
    case 'check_data':
      return 'data-check';
    case 'write_data':
      return 'data-write';
    case 'api_call':
      return 'api-call';
    default:
      return 'automatic';
  }
}
