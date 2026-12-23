import { optionProblem, optionRows } from './field-options';
import type { ActionInfo, ApiEndpointInfo, StructureInput } from '../../api/models';
import { contextVariables } from './context-vars';
import { EditorModel } from './definition-mapping';
import { parseSchema, schemaTree, unknownMapped, unmappedRequired } from './payload-schema';
import { stepKind } from './operations';
import { taskRows, taskText } from './tasks';

export type CheckCode =
  | 'id_missing'
  | 'start_step_missing'
  | 'target_unknown'
  | 'interactive_without_event'
  | 'action_missing'
  | 'otp_table_missing'
  | 'otp_field_missing'
  | 'otp_request_missing'
  | 'workflow_input_missing'
  | 'api_endpoint_missing'
  | 'api_param_missing'
  | 'api_required_unmapped'
  | 'api_unknown_field'
  | 'action_unknown'
  | 'choice_unknown'
  | 'role_unknown'
  | 'file_without_handler'
  | 'options_missing'
  | 'option_empty'
  | 'option_duplicate';

export interface LocalCheck {
  readonly code: CheckCode;
  readonly step: string | null;
  readonly transition?: number;
  readonly field?: number;
  /** `hint` hindert das Speichern nicht. */
  readonly severity: 'error' | 'hint';
}

export interface CheckContext {
  /** Kennt der Katalog diese Aktion? */
  hasAction(key: string): boolean;
  /** Einstellungen einer Aktion; ohne sie bleiben Auswahlen darin ungeprüft. */
  actionFields?(key: string): ActionInfo['fields'];
  /** Fehlt ohne Rollenliste der Host-App; dann bleibt die Rolle ungeprüft. */
  hasRole?(role: string): boolean;
  /** Startkontext eines anderen Ablaufs (für den Schritt «Workflow», F-39). */
  startInputs?(workflowId: string): readonly StructureInput[];
  /** Endpunkt für «API-Aufruf» (ADR 14); fehlt, prüft der Editor das nicht. */
  endpoint?(name: string): ApiEndpointInfo | undefined;
}

function record(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Steht der gespeicherte Wert nicht mehr zur Auswahl? Leer ist keine Wahl. */
export function choiceUnknown(
  options: readonly { readonly value: string }[] | undefined,
  value: unknown,
): boolean {
  return (
    value !== undefined &&
    value !== null &&
    value !== '' &&
    !(options ?? []).some((o) => o.value === String(value))
  );
}

/** Prüfungen des Schritts «API-Aufruf», wie `ApiCallStepRule` der Engine. */
function apiCallChecks(
  step: string,
  config: Record<string, unknown>,
  ctx: CheckContext,
): LocalCheck[] {
  if (!ctx.endpoint) {
    return [];
  }
  const name = asText(config['endpoint']);
  const endpoint = name === '' ? undefined : ctx.endpoint(name);
  if (!endpoint) {
    return [{ code: 'api_endpoint_missing', step, severity: 'error' }];
  }
  const out: LocalCheck[] = [];
  const params = record(config['params']);
  if ((endpoint.pathParams ?? []).some((p) => asText(params[p]) === '')) {
    out.push({ code: 'api_param_missing', step, severity: 'error' });
  }
  const schema = parseSchema(endpoint.requestSchema);
  if (schema) {
    const tree = schemaTree(schema);
    const payload = record(config['payload']);
    if (unmappedRequired(tree, payload).length > 0) {
      out.push({ code: 'api_required_unmapped', step, severity: 'error' });
    }
    if (unknownMapped(tree, payload).length > 0) {
      out.push({ code: 'api_unknown_field', step, severity: 'hint' });
    }
  }
  return out;
}

/** Zugeordnete Startwerte eines Workflow-Schritts (`config.inputs`). */
export function workflowInputs(config: Record<string, unknown>): Record<string, string> {
  const raw = config['inputs'];
  const out: Record<string, string> = {};
  if (raw !== null && typeof raw === 'object' && !Array.isArray(raw)) {
    for (const [name, value] of Object.entries(raw as Record<string, unknown>)) {
      if (typeof value === 'string' && value.trim() !== '') {
        out[name] = value;
      }
    }
  }
  return out;
}

/**
 * Sofortige Prüfungen im Browser, ergänzend zur Prüfung der Engine (`/workflows/validate`).
 * Sie decken ab, was ohne Server sofort am Schritt sichtbar sein soll (9.14).
 */
export function localChecks(model: EditorModel, ctx: CheckContext): LocalCheck[] {
  const out: LocalCheck[] = [];
  const names = new Set(model.steps.map((s) => s.name));
  let variables: Set<string> | null = null;
  const variableNames = (): Set<string> =>
    (variables ??= new Set(contextVariables(model).map((v) => v.name)));

  if (model.id.trim() === '') {
    out.push({ code: 'id_missing', step: null, severity: 'error' });
  }
  if (model.steps.length > 0 && !names.has(model.startStep)) {
    out.push({ code: 'start_step_missing', step: null, severity: 'error' });
  }

  for (const step of model.steps) {
    step.transitions.forEach((t, index) => {
      if (!names.has(t.to)) {
        out.push({ code: 'target_unknown', step: step.name, transition: index, severity: 'error' });
      }
    });
    const kind = stepKind(step);
    if (kind === 'otp-request') {
      if (asText(step.config['entity']) === '') {
        out.push({ code: 'otp_table_missing', step: step.name, severity: 'error' });
      } else if (asText(step.config['field']) === '' || asText(step.config['emailField']) === '') {
        out.push({ code: 'otp_field_missing', step: step.name, severity: 'error' });
      }
    }
    if (kind === 'otp-verify' && !model.steps.some((s) => s.action === 'otp_request')) {
      out.push({ code: 'otp_request_missing', step: step.name, severity: 'error' });
    }
    if (kind === 'workflow' && ctx.startInputs) {
      const target = asText(step.config['workflowId']);
      const mapped = workflowInputs(step.config);
      const known = variableNames();
      // Pflichtfeld ohne Zuordnung und ohne gleichnamige Variable: das Kind startete nicht.
      if (
        target !== '' &&
        ctx
          .startInputs(target)
          .some((i) => i.required && mapped[i.name] === undefined && !known.has(i.name))
      ) {
        out.push({ code: 'workflow_input_missing', step: step.name, severity: 'error' });
      }
    }
    if (kind === 'api-call' && ctx.hasAction('api_call')) {
      out.push(...apiCallChecks(step.name, step.config, ctx));
    }
    const roles =
      step.type === 'approval'
        ? [step.role ?? '']
        : step.type === 'tasks'
          ? taskRows(step).map((task) => taskText(task['role']))
          : [];
    if (roles.some((role) => role !== '' && ctx.hasRole?.(role) === false)) {
      out.push({ code: 'role_unknown', step: step.name, severity: 'hint' });
    }
    if (step.type === 'interactive') {
      if (step.action && !ctx.hasAction(step.action)) {
        out.push({ code: 'action_unknown', step: step.name, severity: 'error' });
      }
      if (step.transitions.length > 0 && !step.transitions.some((t) => (t.event ?? '') !== '')) {
        out.push({ code: 'interactive_without_event', step: step.name, severity: 'error' });
      }
      step.fields.forEach((field, index) => {
        if (field.type === 'file' && (field.handler ?? '') === '') {
          out.push({
            code: 'file_without_handler',
            step: step.name,
            field: index,
            severity: 'hint',
          });
        }
        if (field.type === 'select') {
          // Nur Hinweise: Bestehende Abläufe liessen sich sonst nicht mehr aktiv speichern.
          const rows = optionRows(field.options);
          const problems = rows.map((_, n) => optionProblem(rows, n));
          const codes = new Set<CheckCode>(problems.filter((p) => p !== null));
          for (const code of problems.includes(null)
            ? codes
            : [...codes, 'options_missing' as const]) {
            out.push({ code, step: step.name, field: index, severity: 'hint' });
          }
        }
      });
    } else if (step.type === 'automatic') {
      if (step.action === null || step.action === '') {
        // Ohne Ausgang ist ein automatischer Schritt ohne Aktion das Ende des Ablaufs;
        // die Engine nimmt ihn so an (Abläufe aus 2.x enden mit `done`).
        if (step.transitions.length > 0) {
          out.push({ code: 'action_missing', step: step.name, severity: 'error' });
        }
      } else if (!ctx.hasAction(step.action)) {
        out.push({ code: 'action_unknown', step: step.name, severity: 'error' });
      } else if (
        ctx
          .actionFields?.(step.action)
          .some((f) => f.type === 'select' && choiceUnknown(f.options, step.config[f.name]))
      ) {
        out.push({ code: 'choice_unknown', step: step.name, severity: 'hint' });
      }
    }
  }
  return out;
}

function asText(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}
