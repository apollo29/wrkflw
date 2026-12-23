import { stepKindOf, StepKind } from '../../ui/step-kinds';
import {
  EditorModel,
  EditorStep,
  EditorTransition,
  emptyCondition,
  emptyStep,
} from './definition-mapping';

/** Aktion je Art; `null` = Art ohne feste Aktion. */
const KIND_ACTION: Record<StepKind, string | null> = {
  automatic: null,
  interactive: null,
  timer: null,
  workflow: 'start_workflow',
  'data-check': 'check_data',
  'data-write': 'write_data',
  'api-call': 'api_call',
  'otp-request': 'otp_request',
  'otp-verify': 'otp_verify',
};

/** Aktionen mit eigener Karte; im Aktionsfeld «Automatisch» erscheinen sie nicht (9.14). */
export const KIND_ACTIONS: readonly string[] = [
  'start_workflow',
  'check_data',
  'write_data',
  'api_call',
  'otp_request',
  'otp_verify',
];

/** Aktionen, ohne die sich eine Art nicht anbieten lässt; «Code anfordern» legt beide Schritte an. */
export function requiredActions(kind: StepKind): readonly string[] {
  const action = KIND_ACTION[kind];
  return kind === 'otp-request' ? ['otp_request', 'otp_verify'] : action === null ? [] : [action];
}

/** Feste Eingabefelder und Ereignisse des Bestätigungscodes (ADR 13, Engine-Konstanten). */
export const OTP = {
  identifierField: 'otpIdentifier',
  codeField: 'otpCode',
  sendEvent: 'senden',
  confirmEvent: 'bestaetigen',
  renewEvent: 'neu',
} as const;

/** Vorgabetexte der neuen Code-Schritte; sie kommen aus dem Nachrichtenkatalog. */
export interface OtpTexts {
  readonly requestTitle: string;
  readonly requestDescription: string;
  readonly identifierLabel: string;
  readonly sendLabel: string;
  readonly verifyTitle: string;
  readonly verifyDescription: string;
  readonly codeLabel: string;
  readonly confirmLabel: string;
  readonly renewLabel: string;
}

export function stepKind(step: Pick<EditorStep, 'type' | 'action'>): StepKind {
  return stepKindOf(step);
}

export type NameError = 'empty' | 'invalid' | 'duplicate';

/** Schrittnamen sind Schlüssel im JSON und in Ausdrücken: Buchstaben, Ziffern, _ und -. */
const NAME_PATTERN = /^[A-Za-z0-9_][A-Za-z0-9_-]*$/;

export function nameError(model: EditorModel, current: string, next: string): NameError | null {
  const name = next.trim();
  if (name === '') {
    return 'empty';
  }
  if (!NAME_PATTERN.test(name)) {
    return 'invalid';
  }
  if (name !== current && model.steps.some((s) => s.name === name)) {
    return 'duplicate';
  }
  return null;
}

/** Freier Name `schritt_N` (E-30). */
export function nextStepName(model: EditorModel): string {
  const taken = new Set(model.steps.map((s) => s.name));
  let n = 1;
  while (taken.has(`schritt_${n}`)) {
    n++;
  }
  return `schritt_${n}`;
}

function newStep(name: string, kind: StepKind): EditorStep {
  const type =
    kind === 'interactive' || kind === 'timer' || kind === 'otp-request' || kind === 'otp-verify'
      ? kind === 'timer'
        ? 'timer'
        : 'interactive'
      : 'automatic';
  return { ...emptyStep(name, type), action: KIND_ACTION[kind] };
}

function button(to: string, event: string, label: string): EditorTransition {
  return { to, event, label, mode: 'else', condition: emptyCondition(), raw: 'true' };
}

/**
 * «Code anfordern» und «Code prüfen» als verbundenes Paar (ADR 13): Anfordern führt zum
 * Prüfen, Prüfen zurück zum Anfordern; den Ausgang «Bestätigen» verbindet der Autor.
 */
function otpPair(request: string, verify: string, texts: OtpTexts): EditorStep[] {
  return [
    {
      ...newStep(request, 'otp-request'),
      title: texts.requestTitle,
      description: texts.requestDescription,
      fields: [{ name: OTP.identifierField, label: texts.identifierLabel, type: 'text' }],
      actionOn: [OTP.sendEvent],
      transitions: [button(verify, OTP.sendEvent, texts.sendLabel)],
    },
    {
      ...newStep(verify, 'otp-verify'),
      title: texts.verifyTitle,
      description: texts.verifyDescription,
      fields: [{ name: OTP.codeField, label: texts.codeLabel, type: 'text' }],
      actionOn: [OTP.confirmEvent],
      transitions: [
        button('', OTP.confirmEvent, texts.confirmLabel),
        button(request, OTP.renewEvent, texts.renewLabel),
      ],
    },
  ];
}

/**
 * Neuer Schritt am Ende; der erste wird Start-Schritt (E-30, E-31). «Code anfordern»
 * legt «Code prüfen» gleich mit an; gewählt ist dann der erste der beiden.
 */
export function addStep(
  model: EditorModel,
  kind: StepKind,
  otpTexts?: OtpTexts,
): { model: EditorModel; name: string } {
  const name = nextStepName(model);
  let added: EditorStep[];
  if (kind === 'otp-request' || kind === 'otp-verify') {
    if (otpTexts === undefined) {
      throw new Error('Für den Bestätigungscode fehlen die Vorgabetexte.');
    }
    const second = nextStepName({
      ...model,
      steps: [...model.steps, emptyStep(name, 'interactive')],
    });
    added = otpPair(name, second, otpTexts);
  } else {
    added = [newStep(name, kind)];
  }
  return {
    name,
    model: {
      ...model,
      steps: [...model.steps, ...added],
      startStep:
        model.startStep === '' || !model.steps.some((s) => s.name === model.startStep)
          ? name
          : model.startStep,
    },
  };
}

/**
 * Umbenennen zieht Übergänge und Start-Schritt mit (9.14). Ein ungültiger Name ändert
 * nichts; die Oberfläche zeigt {@link nameError} am Feld.
 */
export function renameStep(model: EditorModel, from: string, to: string): EditorModel {
  const name = to.trim();
  if (name === from || nameError(model, from, name) !== null) {
    return model;
  }
  return {
    ...model,
    startStep: model.startStep === from ? name : model.startStep,
    steps: model.steps.map((step) => ({
      ...step,
      name: step.name === from ? name : step.name,
      transitions: step.transitions.map((t) => (t.to === from ? { ...t, to: name } : t)),
    })),
  };
}

/** Art wechseln; Übergänge bleiben (E-34). */
export function setKind(model: EditorModel, name: string, kind: StepKind): EditorModel {
  return updateStep(model, name, (step) => {
    if (stepKind(step) === kind) {
      return step;
    }
    const fresh = newStep(step.name, kind);
    // Rolle und Frist gehören zur Freigabe (ADR 18), `until` zum Timer: sie gehen nicht mit.
    const { role: _role, dueDays: _dueDays, until: _until, keepUi, ...rest } = step;
    return {
      ...rest,
      // Aus einem Formular wird kein Hintergrundschritt mit unsichtbaren Feldern.
      ...(keepUi === true && fresh.type !== 'interactive' ? { keepUi } : {}),
      type: fresh.type,
      action: fresh.action,
      config: {},
      actionOn: null,
      title: step.title || fresh.title,
      delaySeconds: fresh.type === 'timer' ? (step.delaySeconds ?? fresh.delaySeconds) : null,
    };
  });
}

/**
 * Dauer eines Timers setzen. `until` fällt dabei weg: Die Engine nimmt `delaySeconds` zuerst,
 * der Ausdruck bliebe als wirkungslose Angabe zurück, die der Editor nicht zeigt.
 */
export function setDelay(step: EditorStep, delaySeconds: number): EditorStep {
  const { until: _until, ...rest } = step;
  return { ...rest, delaySeconds };
}

export function updateStep(
  model: EditorModel,
  name: string,
  change: (step: EditorStep) => EditorStep,
): EditorModel {
  return { ...model, steps: model.steps.map((s) => (s.name === name ? change(s) : s)) };
}
