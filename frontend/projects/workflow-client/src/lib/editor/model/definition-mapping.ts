import type { StepType } from '../../api/models';

/**
 * Reine Abbildungslogik zwischen dem editierbaren Editor-Modell und der
 * Definition-JSON, plus Kompilieren/Parsen einfacher Bedingungen. Keine Abhängigkeit
 * zu Angular oder HTTP — dadurch isoliert testbar.
 */

export type ConditionOp = '==' | '!=' | '>' | '<' | '>=' | '<=';

/** Unbekannte Angaben eines Objekts, unverändert aus der Definition. */
export type Extra = Readonly<Record<string, unknown>>;

export interface EditorCondition {
  field: string;
  op: ConditionOp;
  value: string;
}

export interface EditorTransition {
  to: string;
  event: string | null;
  /**
   * `else` ist die Sonst-Zeile: ein Übergang ohne Bedingung, als eigene Zeile gezeigt.
   *
   * Der Zustand steht hier und wird nicht aus einem leeren Feld abgeleitet. Sonst gäbe
   * es keine Karte mit leerem Feld: sie fiele beim Leeren des Felds und bei «Assistent»
   * auf einen Ausdruck, den der Assistent nicht abbildet, zurück zur Sonst-Zeile (9.14).
   */
  mode: 'else' | 'assistant' | 'raw';
  condition: EditorCondition;
  raw: string;
  /**
   * Beschriftung des Knopfes, der dieses Ereignis auslöst (`label` am Übergang; 2.x:
   * `ui.eventLabels`).
   *
   * Ohne sie steht auf dem Knopf der rohe Ereignisname. Bei `submit` fällt das
   * nicht auf — die Anzeige kennt ein paar gängige Namen —, bei allem anderen
   * schon: ein zweiter Ausgang «ich komme nicht weiter» hiesse sonst «hilfe».
   */
  label: string;
  /**
   * Nimmt das Ereignis von der Pflichtfeld-Prüfung aus (ADR 15), etwa «Abbrechen».
   * Nur geschrieben, wenn `true`.
   */
  skipRequired?: boolean;
  /** Angaben, die der Editor nicht kennt; er reicht sie unverändert durch (#45). */
  extra?: Extra;
}

export interface EditorField {
  name: string;
  label: string;
  type: string;
  /**
   * Nur fuer `type: 'file'`: welche Pruefung die Host-App auf die hochgeladene
   * Datei anwendet. Die Engine kennt die moeglichen Werte NICHT — sie reicht
   * den String unveraendert durch, genau wie `ui` insgesamt. Welche Handler es
   * gibt, weiss allein die Host-App (in coach-admin z. B. `uefa_certificate`).
   */
  handler?: string;
  /**
   * Pflichtfeld (ADR 15): die Engine lehnt das Ereignis ab, solange das Feld leer ist —
   * bei Ja/Nein, solange es nicht angehakt ist. Nur geschrieben, wenn `true`; an einem
   * Anzeigefeld nie.
   */
  required?: boolean;
  /**
   * Heikles Feld (ADR 18): die API gibt den Wert nicht aus. Bleibt an jeder Feldart
   * erhalten, auch an einem Anzeigefeld: die Engine verbirgt nach dem Namen.
   */
  sensitive?: boolean;
  /** Beschriftungen zu Werten (Vertrag der Schritt-UI); der Editor reicht sie nur durch. */
  options?: unknown;
  /** Angaben, die der Editor nicht kennt; er reicht sie unverändert durch (#45). */
  extra?: Extra;
}

export interface EditorStep {
  name: string;
  type: StepType;
  action: string | null;
  config: Record<string, unknown>;
  title: string;
  description: string;
  fields: EditorField[];
  /** Referenz auf eine 'page'-Vorlage, `ui.template` (2.x: `ui.templateId`). */
  pageTemplateId: string;
  /**
   * `ui.back`: darf man von diesem Schritt aus einen Schritt zurück?
   *
   * Die Engine geht dabei zum letzten Eingabeschritt zurück und notfalls über
   * die Ablauf-Grenze hinweg in den Eltern-Ablauf. Standard ist `false` — ein
   * Zurück an einer Stelle, an der schon etwas verschickt oder abgelegt wurde,
   * wäre eine böse Überraschung. Deshalb wird es je Schritt freigegeben.
   */
  backAllowed: boolean;
  /**
   * `ui.public`: erscheint der Schritt auf der öffentlichen Seite?
   *
   * `null` = die Vorgabe der Host-App gilt (dort: nur Eingabe-Schritte). Sie
   * wird bewusst NICHT in die Definition geschrieben — sonst wäre jede
   * bestehende Definition beim nächsten Speichern um ein Feld reicher, das
   * nichts ändert.
   */
  publicVisible: boolean | null;
  /**
   * `ui.showSensitive`: Kontext-Schlüssel, die DIESER Schritt auf der
   * öffentlichen Seite zeigen darf.
   *
   * Welche Felder heikel sind, entscheidet die Host-App — sie liest die
   * Freigabe, und ohne sie lässt sie die Werte aus dem öffentlichen Kontext
   * heraus. Der Editor trägt die Liste nur, wie er `ui.public` trägt.
   *
   * Leer heisst «keine Freigabe» und wird NICHT in die Definition geschrieben:
   * sonst wäre jede bestehende Definition beim nächsten Speichern um ein
   * leeres Feld reicher, das nichts ändert.
   */
  sensitiveKeys: string[];
  delaySeconds: number | null;
  /**
   * Nur interaktiv mit Aktion (Bestätigungscode, ADR 13): Ereignisse, bei denen die
   * Aktion läuft; `null` = bei jedem.
   */
  actionOn: string[] | null;
  /** Nur Freigabe (ADR 18): wer diese Rolle hat, entscheidet. */
  role?: string;
  /** Nur Freigabe: Frist in Tagen ab der Anfrage; `0` ist gültig. */
  dueDays?: number;
  /** Nur Timer: Ausdruck für den Zeitpunkt; gilt in der Engine nur ohne `delaySeconds`. */
  until?: string;
  /**
   * Hintergrundschritt, der sein `ui` schon mitbrachte. Dann schreibt der Editor es auch
   * ohne `public` zurück; mit den Feldern hängt daran, was als heikel gilt (ADR 18).
   */
  keepUi?: boolean;
  /** Wie {@link extra}, aber aus `ui`. */
  uiExtra?: Extra;
  /** Angaben, die der Editor nicht kennt; er reicht sie unverändert durch (#45). */
  extra?: Extra;
  transitions: EditorTransition[];
}

/**
 * Ein Wert, den der Workflow beim Start erwartet (`inputs` in der Definition).
 *
 * Bisher stand nirgends, was eine Definition braucht — wer sie startet, musste
 * die Schritte lesen und die Platzhalter zusammensuchen. Fehlt etwas, lief der
 * Ablauf trotzdem an.
 */
export interface EditorInput {
  name: string;
  label: string;
  required: boolean;
  /** Beispielwert, rein erklärend. */
  beispiel: string;
  /** Angaben, die der Editor nicht kennt; er reicht sie unverändert durch (#45). */
  extra?: Extra;
}

export interface EditorModel {
  id: string;
  name: string;
  startStep: string;
  /** Leer = nicht deklariert; dann prüft die Engine beim Start nichts. */
  inputs: EditorInput[];
  steps: EditorStep[];
  /** Angaben, die der Editor nicht kennt; er reicht sie unverändert durch (#45). */
  extra?: Extra;
}

function asRecord(value: unknown): Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Schlüssel, die der Editor selbst liest und schreibt oder bewusst weglässt. Alles andere
 * gilt als unbekannt und geht über `extra` unverändert durch.
 */
const KNOWN = {
  // `version` vergibt der Server beim Speichern.
  definition: ['id', 'name', 'startStep', 'inputs', 'steps', 'version'],
  input: ['name', 'label', 'required', 'beispiel'],
  step: [
    'type',
    'action',
    'config',
    'actionOn',
    'ui',
    'delaySeconds',
    'until',
    'role',
    'dueDays',
    'transitions',
  ],
  // `events`, `eventLabels` und `templateId` sind 2.x: gelesen oder überholt, nie geschrieben.
  ui: [
    'title',
    'description',
    'fields',
    'template',
    'templateId',
    'back',
    'public',
    'showSensitive',
    'events',
    'eventLabels',
  ],
  field: ['name', 'label', 'type', 'handler', 'required', 'sensitive', 'options'],
  transition: ['to', 'event', 'when', 'label', 'skipRequired'],
} as const;

/** Die unbekannten Angaben von `raw`; `undefined`, wenn es keine gibt. */
function unknownKeys(raw: Record<string, unknown>, known: readonly string[]): Extra | undefined {
  const rest = Object.entries(raw).filter(([key]) => !known.includes(key));
  return rest.length > 0 ? Object.fromEntries(rest) : undefined;
}

/** Hängt unbekannte Angaben an; was der Editor selbst schreibt, geht vor. */
function withExtra(
  out: Record<string, unknown>,
  extra: Extra | undefined,
): Record<string, unknown> {
  return extra === undefined ? out : { ...out, ...extra, ...out };
}

function asArray(value: unknown): unknown[] {
  return Array.isArray(value) ? value : [];
}

function asString(value: unknown, fallback = ''): string {
  return typeof value === 'string' ? value : fallback;
}

/** Die nicht-leeren Zeichenketten einer Liste, getrimmt. */
function asKeyList(value: unknown): string[] {
  return asArray(value)
    .filter((e): e is string => typeof e === 'string')
    .map((e) => e.trim())
    .filter((e) => e !== '');
}

export function emptyCondition(): EditorCondition {
  return { field: '', op: '==', value: '' };
}

function toLiteral(value: string): string {
  const v = value.trim();
  const low = v.toLowerCase();
  if (low === 'true' || low === 'ja' || low === 'wahr') {
    return 'true';
  }
  if (low === 'false' || low === 'nein' || low === 'falsch') {
    return 'false';
  }
  if (/^-?\d+(\.\d+)?$/.test(v)) {
    return v;
  }
  return `'${v.replace(/'/g, "\\'")}'`;
}

/** Baut einen when-Ausdruck aus Feld/Operator/Wert. Leeres Feld => 'true'. */
export function compileCondition(cond: EditorCondition): string {
  if (cond.field.trim() === '') {
    return 'true';
  }
  return `context['${cond.field}'] ${cond.op} ${toLiteral(cond.value)}`;
}

/**
 * Liest einen einfachen when-Ausdruck zurück; null, wenn er nicht ins Muster passt.
 *
 * Der Wert muss genau ein Literal sein (Text in einfachen Anführungszeichen, Zahl,
 * `true`/`false`), so wie {@link compileCondition} ihn schreibt. Alles andere, etwa
 * `… and …`, bleibt im Modus «Ausdruck»: sonst nähme der Wert den Rest des Ausdrucks
 * auf und der Assistent schriebe ihn beim Speichern als Text zurück.
 */
export function parseCondition(when: string): EditorCondition | null {
  const match =
    /^context\['([^']+)'\]\s*(==|!=|>=|<=|>|<)\s*('(?:[^'\\]|\\.)*'|-?\d+(?:\.\d+)?|true|false)$/.exec(
      when.trim(),
    );
  if (!match) {
    return null;
  }
  const field = match[1];
  const op = match[2] as ConditionOp;
  const raw = match[3].trim();
  const quoted = /^'(.*)'$/.exec(raw);
  const value = quoted ? quoted[1].replace(/\\'/g, "'") : raw;
  return { field, op, value };
}

/**
 * Die Bedingung für den Assistenten — leer, wenn er den Ausdruck nicht unverändert
 * zurückschreiben könnte.
 *
 * `parseCondition` genügt dafür nicht: der Assistent liest `ja`, `true` und Zahlen als
 * Boolean bzw. Zahl (E-27). Ein Text-Vergleich mit `'ja'` oder `'5'` passt zwar ins
 * Muster, käme aber als `true` bzw. `5` zurück — schon Laden und Speichern änderte ihn.
 */
export function assistantCondition(when: string): EditorCondition {
  const parsed = parseCondition(when);
  return parsed !== null && compileCondition(parsed) === when.trim() ? parsed : emptyCondition();
}

function transitionFromJson(
  entry: Record<string, unknown>,
  labels: Record<string, unknown>,
): EditorTransition {
  const when = asString(entry['when'], 'true') || 'true';
  const condition = assistantCondition(when);
  const eventValue = entry['event'];
  const event = typeof eventValue === 'string' ? eventValue : null;
  const extra = unknownKeys(entry, KNOWN.transition);
  return {
    to: asString(entry['to']),
    event,
    mode: when.trim() === 'true' ? 'else' : condition.field !== '' ? 'assistant' : 'raw',
    condition,
    raw: when,
    // v3 liest die Beschriftung am Übergang; 2.x hatte sie am Schritt
    // (`ui.eventLabels`). Die alte Stelle gilt als Rückfall.
    label: asString(entry['label']) || (event !== null ? asString(labels[event]) : ''),
    ...(entry['skipRequired'] === true && event !== null ? { skipRequired: true } : {}),
    ...(extra ? { extra } : {}),
  };
}

function stepFromJson(name: string, raw: Record<string, unknown>): EditorStep {
  const type = asString(raw['type'], 'automatic') as StepType;
  const ui = asRecord(raw['ui']);
  const delay = raw['delaySeconds'];
  const action = raw['action'];
  const actionOn = raw['actionOn'];
  const role = raw['role'];
  const dueDays = raw['dueDays'];
  const until = raw['until'];
  const extra = unknownKeys(raw, KNOWN.step);
  const uiExtra = unknownKeys(ui, KNOWN.ui);
  const background = type === 'automatic' || type === 'timer';

  return {
    name,
    type,
    action: typeof action === 'string' ? action : null,
    config: asRecord(raw['config']),
    title: asString(ui['title']),
    description: asString(ui['description']),
    fields: asArray(ui['fields']).map((f) => {
      const field = asRecord(f);
      const type = asString(field['type'], 'text');
      const out: EditorField = {
        name: asString(field['name']),
        label: asString(field['label'], asString(field['name'])),
        type,
      };
      // `handler` nur bei Datei-Feldern uebernehmen: an einem Textfeld haette
      // er keine Wirkung, wuerde aber beim Speichern mitgeschrieben und beim
      // naechsten Laden wieder auftauchen.
      const handler = asString(field['handler']);
      if (type === 'file' && handler !== '') {
        out.handler = handler;
      }
      if (field['required'] === true && type !== 'display') {
        out.required = true;
      }
      if (field['sensitive'] === true) {
        out.sensitive = true;
      }
      if (field['options'] !== undefined) {
        out.options = field['options'];
      }
      const fieldExtra = unknownKeys(field, KNOWN.field);
      if (fieldExtra) {
        out.extra = fieldExtra;
      }
      return out;
    }),
    pageTemplateId: asString(ui['template']) || asString(ui['templateId']),
    backAllowed: ui['back'] === true,
    sensitiveKeys: asKeyList(ui['showSensitive']),
    publicVisible: typeof ui['public'] === 'boolean' ? ui['public'] : null,
    delaySeconds: typeof delay === 'number' ? delay : null,
    actionOn: Array.isArray(actionOn)
      ? actionOn.filter((e): e is string => typeof e === 'string')
      : null,
    ...(type === 'approval' && typeof role === 'string' ? { role } : {}),
    ...(type === 'approval' && typeof dueDays === 'number' ? { dueDays } : {}),
    ...(type === 'timer' && typeof until === 'string' ? { until } : {}),
    ...(background && Object.keys(ui).length > 0 ? { keepUi: true } : {}),
    ...(uiExtra ? { uiExtra } : {}),
    ...(extra ? { extra } : {}),
    transitions: asArray(raw['transitions']).map((t) =>
      transitionFromJson(asRecord(t), asRecord(ui['eventLabels'])),
    ),
  };
}

/** Definition-JSON -> editierbares Editor-Modell. */
export function fromDefinition(json: Record<string, unknown>): EditorModel {
  const id = asString(json['id']);
  const extra = unknownKeys(json, KNOWN.definition);
  return {
    id,
    name: asString(json['name'], id),
    startStep: asString(json['startStep']),
    ...(extra ? { extra } : {}),
    inputs: asArray(json['inputs']).map((i) => {
      const roh = asRecord(i);
      const name = asString(roh['name']);
      const inputExtra = unknownKeys(roh, KNOWN.input);
      return {
        name,
        label: asString(roh['label'], name),
        required: roh['required'] === true,
        beispiel: asString(roh['beispiel']),
        ...(inputExtra ? { extra: inputExtra } : {}),
      };
    }),
    steps: Object.entries(asRecord(json['steps'])).map(([name, s]) =>
      stepFromJson(name, asRecord(s)),
    ),
  };
}

/** Ereignis am Übergang einer Freigabe, den eine Ablehnung nimmt (ADR 29). */
export const REJECT = 'reject';

/**
 * @param mitEreignis ob Ereignisse an diesem Schritt überhaupt etwas bewirken —
 *   nur beim interaktiven. Siehe die Erklärung in `stepToJson`.
 * @param freigabe ob der Schritt eine Freigabe ist: dort gibt es `reject` für den Weg nach einer
 *   Ablehnung (ADR 29). Ohne das Ereignis führte dieser Übergang beim Freigeben weiter.
 */
function transitionToJson(
  t: EditorTransition,
  mitEreignis: boolean,
  freigabe = false,
): Record<string, unknown> {
  const when = t.mode === 'raw' ? t.raw.trim() || 'true' : compileCondition(t.condition);
  const out: Record<string, unknown> = { to: t.to };
  if ((mitEreignis || (freigabe && isRejection(t))) && t.event !== null && t.event !== '') {
    out['event'] = t.event;
  }
  if (when !== 'true') {
    out['when'] = when;
  }
  if (mitEreignis && t.label.trim() !== '') {
    out['label'] = t.label.trim();
  }
  // Ohne Ereignis lehnte die Engine `skipRequired` ab (ADR 15).
  if (mitEreignis && t.skipRequired === true && t.event !== null && t.event !== '') {
    out['skipRequired'] = true;
  }
  return withExtra(out, t.extra);
}

/**
 * `handler` gehoert an Datei-Felder und nur dorthin. Wer den Typ im Editor
 * nachtraeglich auf Text stellt, soll den Handler nicht als stille Altlast in
 * der Definition zuruecklassen.
 */
function fieldToJson(field: EditorField): Record<string, unknown> {
  const out: Record<string, unknown> = {
    name: field.name,
    label: field.label,
    type: field.type,
  };
  if (field.type === 'file' && (field.handler ?? '') !== '') {
    out['handler'] = field.handler;
  }
  if (field.required === true && field.type !== 'display') {
    out['required'] = true;
  }
  if (field.sensitive === true) {
    out['sensitive'] = true;
  }
  if (field.options !== undefined) {
    out['options'] = field.options;
  }
  return withExtra(out, field.extra);
}

/** `ui` einer Freigabe oder eines Hintergrundschritts: nur, was gesetzt ist. */
function sparseUi(step: EditorStep): Record<string, unknown> {
  return {
    ...(step.title !== '' ? { title: step.title } : {}),
    ...(step.description !== '' ? { description: step.description } : {}),
    ...(step.fields.length > 0 ? { fields: step.fields.map(fieldToJson) } : {}),
    ...(step.pageTemplateId !== '' ? { template: step.pageTemplateId } : {}),
    ...(step.backAllowed ? { back: true } : {}),
    ...(step.publicVisible !== null ? { public: step.publicVisible } : {}),
    ...(step.sensitiveKeys.length > 0 ? { showSensitive: [...step.sensitiveKeys] } : {}),
  };
}

function stepToJson(step: EditorStep): Record<string, unknown> {
  const out: Record<string, unknown> = { type: step.type };
  let ui: Record<string, unknown> = {};

  // Aktionen gehören an automatische Schritte, und an interaktive mit eigener Karte
  // (Bestätigungscode, ADR 13): dort läuft die Aktion beim Knopfdruck.
  if ((step.type === 'automatic' || step.type === 'interactive') && step.action) {
    out['action'] = step.action;
    if (Object.keys(step.config).length > 0) {
      out['config'] = step.config;
    }
    if (step.type === 'interactive' && step.actionOn !== null) {
      out['actionOn'] = step.actionOn;
    }
  }

  if (step.type === 'approval') {
    if (step.role !== undefined) {
      out['role'] = step.role;
    }
    if (step.dueDays !== undefined) {
      out['dueDays'] = step.dueDays;
    }
    ui = sparseUi(step);
  } else if (step.type === 'interactive') {
    // `ui.events` schreibt v3 nicht mehr: die Engine leitet die Knöpfe aus den Übergängen ab.
    ui = {
      title: step.title,
      description: step.description,
      fields: step.fields.map(fieldToJson),
    };
    if (step.pageTemplateId) {
      ui['template'] = step.pageTemplateId;
    }
    // Nur schreiben, wenn freigegeben: sonst waere jede bestehende Definition
    // beim naechsten Speichern um ein `back: false` reicher, das nichts aendert.
    if (step.backAllowed) {
      ui['back'] = true;
    }
    if (step.publicVisible !== null) {
      ui['public'] = step.publicVisible;
    }
    if (step.sensitiveKeys.length > 0) {
      ui['showSensitive'] = [...step.sensitiveKeys];
    }
  } else if (step.keepUi === true || step.type === 'tasks') {
    // `tasks` selbst steht unverändert in `extra`.
    ui = sparseUi(step);
  } else if (step.publicVisible !== null) {
    // Ein automatischer oder Timer-Schritt hat sonst gar kein `ui`. Wer ihn
    // sichtbar schaltet («Deine Anmeldung wird geprüft»), braucht trotzdem
    // eines — sonst wäre die Einstellung nach dem Speichern wieder weg.
    ui = { public: step.publicVisible };
    // Und eine Überschrift, sonst steht in der Checkliste der technische
    // Schrittname. Beschreibung und Seitenvorlage kommen dazu, weil auch ein
    // Hintergrundschritt stehen bleiben kann — der Schritt, der auf einen
    // verknüpften Ablauf wartet, ist genau so einer, und die Seite zeigt dann
    // seinen Text.
    if (step.title !== '') {
      ui['title'] = step.title;
    }
    if (step.description !== '') {
      ui['description'] = step.description;
    }
    if (step.pageTemplateId !== '') {
      ui['template'] = step.pageTemplateId;
    }
    // Auch hier: ein sichtbarer Hintergrundschritt zeigt seine Seitenvorlage,
    // und in der kann ein Platzhalter auf ein heikles Feld zeigen.
    if (step.sensitiveKeys.length > 0) {
      ui['showSensitive'] = [...step.sensitiveKeys];
    }
  }
  ui = withExtra(ui, step.uiExtra);
  if (Object.keys(ui).length > 0) {
    out['ui'] = ui;
  }

  if (step.type === 'timer') {
    if (step.delaySeconds !== null) {
      out['delaySeconds'] = step.delaySeconds;
    }
    if (step.until !== undefined) {
      out['until'] = step.until;
    }
  }

  // Ereignisse gehören an interaktive Schritte und nur dorthin.
  //
  // GEMELDET: nach Abschluss eines Kind-Workflows wurde der nächste Schritt im
  // Eltern-Ablauf übersprungen. Der Übergang aus dem Workflow-Schritt trug ein
  // `"event": "submit"` — stehengeblieben davon, dass der Schritt vorher
  // interaktiv war. Ein automatischer Schritt bekommt nie einen Knopfdruck; die
  // Engine fand keinen Weg hinaus und hielt das für das Ende des Ablaufs.
  //
  // Der Editor zeigt das Feld bei automatischen Schritten gar nicht an — genau
  // deshalb muss das Speichern es entfernen: sonst schleppte die Definition eine
  // Einstellung mit, die niemand mehr sehen oder ändern kann. Ein Umstellen des
  // Schritt-Typs repariert die Definition damit beim nächsten Speichern von
  // selbst.
  out['transitions'] = step.transitions.map((t) =>
    transitionToJson(t, step.type === 'interactive', step.type === 'approval'),
  );
  return withExtra(out, step.extra);
}

/** Editor-Modell -> Definition-JSON (identisch zu dem, was die API erwartet). */
export function toDefinition(model: EditorModel): Record<string, unknown> {
  const steps: Record<string, unknown> = {};
  for (const step of model.steps) {
    steps[step.name] = stepToJson(step);
  }
  const out: Record<string, unknown> = {
    id: model.id,
    name: model.name,
    startStep: model.startStep,
    steps,
  };

  // Namenlose Zeilen fliegen raus — der Editor legt eine an, sobald jemand
  // «+ Angabe» drückt. Und ohne Deklaration wird der Schlüssel gar nicht
  // geschrieben: sonst wäre jede bestehende Definition beim nächsten Speichern
  // um ein leeres Feld reicher.
  const inputs = model.inputs
    .filter((i) => i.name.trim() !== '')
    .map((i) =>
      withExtra(
        {
          name: i.name.trim(),
          label: i.label.trim() || i.name.trim(),
          required: i.required,
          beispiel: i.beispiel.trim(),
        },
        i.extra,
      ),
    );
  if (inputs.length > 0) {
    out['inputs'] = inputs;
  }

  return withExtra(out, model.extra);
}

/**
 * Einen Schritt entfernen und die Kette wieder schliessen.
 *
 * Nur das Element aus der Liste zu nehmen genügt nicht: die Übergänge zeigen
 * weiter auf seinen Namen. Die Ablaufreihenfolge bricht dort ab, alles
 * dahinter gilt als unerreichbar und rutscht im Editor ans Ende — was wie eine
 * zufällige Sortierung aussieht. Speichern liesse sich eine solche Definition
 * ausserdem nicht: ein Übergang auf einen Schritt, den es nicht gibt, ist ein
 * Fehler.
 *
 * Deshalb: hatte der gelöschte Schritt genau ein Ziel, erben die eingehenden
 * Übergänge dieses Ziel (A→B→C wird A→C). Gab es mehrere, wäre jede Wahl
 * geraten — dann fallen die eingehenden Übergänge weg und der Autor entscheidet
 * selbst. Der Weg nach einer Ablehnung (ADR 29) ist nie ein Ersatz: Sonst bekäme
 * jede Person die Absage. Was dadurch offen bleibt, nennt {@link removalMessages}.
 */
export function removeStep(model: EditorModel, index: number): EditorModel {
  const geloescht = model.steps[index];
  if (geloescht === undefined) {
    return model;
  }

  const uebrig = model.steps.filter((_, i) => i !== index);
  const vorhanden = new Set(uebrig.map((s) => s.name));
  const ersatz = bridgeTarget(geloescht, vorhanden);

  const steps = uebrig.map((step) => ({
    ...step,
    transitions: step.transitions
      .map((t) => (t.to === geloescht.name && ersatz !== null ? { ...t, to: ersatz } : t))
      // Verweise ins Leere fliegen raus — und eine Schleife auf sich selbst,
      // die erst durch die Brücke entstünde, ebenso: die hat niemand angelegt.
      .filter((t) => vorhanden.has(t.to) && t.to !== step.name),
  }));

  return {
    ...model,
    steps,
    startStep:
      model.startStep === geloescht.name ? (ersatz ?? newStart(geloescht, steps)) : model.startStep,
  };
}

/** Das eindeutige Ziel des gelöschten Schritts, sonst null. */
function bridgeTarget(step: EditorStep, vorhanden: Set<string>): string | null {
  const ziele = new Set(
    step.transitions
      .filter((t) => !isRejectionOf(step, t))
      .map((t) => t.to)
      .filter((to) => vorhanden.has(to)),
  );

  return ziele.size === 1 ? [...ziele][0] : null;
}

/** Ohne Ersatz der erste Schritt, der nicht die Absage des gelöschten ist. */
function newStart(geloescht: EditorStep, steps: EditorStep[]): string {
  const absagen = new Set(
    geloescht.transitions.filter((t) => isRejectionOf(geloescht, t)).map((t) => t.to),
  );

  return (steps.find((s) => !absagen.has(s.name)) ?? steps[0])?.name ?? '';
}

/** Ein Knopf an einem anderen Schritt darf ebenfalls `reject` heissen. */
const isRejectionOf = (step: EditorStep, t: EditorTransition): boolean =>
  step.type === 'approval' && isRejection(t);

/** Text im Nachrichtenkatalog samt Platzhaltern. */
export interface RemovalMessage {
  key: `editor.step.deleted${'' | '.open' | '.rejection' | '.start'}`;
  params: Record<string, string>;
}

/**
 * Was nach {@link removeStep} zu melden ist: dass der Schritt weg ist, und was
 * die Person dadurch neu entscheiden muss.
 */
export function removalMessages(
  before: EditorModel,
  after: EditorModel,
  name: string,
): RemovalMessage[] {
  const messages: RemovalMessage[] = [{ key: 'editor.step.deleted', params: { name } }];
  const removed = before.steps.find((s) => s.name === name);
  if (removed === undefined) {
    return messages;
  }

  const left = new Map(after.steps.map((s) => [s.name, s]));
  // Schritte, deren Übergang auf den gelöschten ersatzlos wegfiel.
  const dropped = (rejection: boolean): string =>
    before.steps
      .filter((step) => {
        const kind = (t: EditorTransition): boolean => isRejectionOf(step, t) === rejection;
        const kept = left.get(step.name)?.transitions.filter(kind).length;

        return (
          kept !== undefined &&
          step.transitions.some((t) => kind(t) && t.to === name) &&
          kept < step.transitions.filter(kind).length
        );
      })
      .map((step) => `«${step.name}»`)
      .join(', ');

  // Ging es nach dem gelöschten Schritt nicht weiter, ist das Ende davor gewollt.
  const open = removed.transitions.some((t) => left.has(t.to)) ? dropped(false) : '';
  if (open !== '') {
    messages.push({ key: 'editor.step.deleted.open', params: { steps: open } });
  }
  const rejection = dropped(true);
  if (rejection !== '') {
    messages.push({ key: 'editor.step.deleted.rejection', params: { steps: rejection } });
  }
  if (
    before.startStep === name &&
    after.startStep !== '' &&
    bridgeTarget(removed, new Set(left.keys())) === null
  ) {
    messages.push({ key: 'editor.step.deleted.start', params: { name: after.startStep } });
  }

  return messages;
}

/** Reihenfolge der Schritte ab dem Start-Step (BFS) für die Ablauf-Vorschau. */
export function orderedStepNames(model: EditorModel): string[] {
  const known = new Set(model.steps.map((s) => s.name));
  const byName = new Map(model.steps.map((s) => [s.name, s]));
  const visited: string[] = [];
  const seen = new Set<string>();
  const queue: string[] = model.startStep && known.has(model.startStep) ? [model.startStep] : [];

  while (queue.length > 0) {
    const name = queue.shift() as string;
    if (seen.has(name)) {
      continue;
    }
    seen.add(name);
    visited.push(name);
    for (const t of byName.get(name)?.transitions ?? []) {
      if (known.has(t.to) && !seen.has(t.to)) {
        queue.push(t.to);
      }
    }
  }

  // Nicht erreichbare Schritte hinten anhängen (damit sie sichtbar bleiben).
  for (const step of model.steps) {
    if (!seen.has(step.name)) {
      visited.push(step.name);
    }
  }
  return visited;
}

/**
 * Eine Spur einer Verzweigung: die Bedingung, unter der sie genommen wird, und
 * die Schritte, die auf ihr liegen.
 */
export interface PreviewLane {
  /** Der kompilierte Ausdruck. Leer, wenn der Uebergang bedingungslos ist. */
  condition: string;
  /** Bedingungsloser Uebergang — im Bild die «Sonst»-Spur. */
  isElse: boolean;
  /**
   * Hängt der bedingungslose Ausgang an einem Knopf, dessen Beschriftung (oder Ereignis):
   * Die Spur zeigt dann den Knopf statt «SONST» (9.14).
   */
  button: string | null;
  /** Der Weg nach einer abgelehnten Freigabe (ADR 29). */
  rejection?: true;
  /** Schritte dieser Spur, OHNE den Schritt der Zusammenfuehrung. */
  steps: string[];
}

/**
 * Ein Abschnitt der Ablauf-Vorschau: entweder eine Reihe von Schritten
 * hintereinander, oder eine Verzweigung.
 */
export type PreviewNode =
  | { kind: 'step'; name: string }
  | {
      kind: 'fork';
      /** Der Schritt, der verzweigt. */
      from: string;
      lanes: PreviewLane[];
      /** Der Schritt, in dem alle Spuren wieder zusammenlaufen — null, wenn keiner. */
      merge: string | null;
    };

/** Nimmt eine abgelehnte Freigabe diesen Übergang (ADR 29)? */
export const isRejection = (t: EditorTransition): boolean => t.event === REJECT;

/**
 * Der Ablauf als Folge von Abschnitten, mit Verzweigungen als eigener Art.
 *
 * WARUM NICHT `orderedStepNames()`: das ist eine Breitensuche und liefert eine
 * flache Liste. Bei einem Ablauf mit zwei Ausgaengen standen danach beide Ziele
 * nebeneinander in der Reihe, mit einem Pfeil dazwischen — als liefe der eine
 * nach dem anderen. Genau das Gegenteil von dem, was passiert: es laeuft
 * entweder der eine oder der andere, und wovon das abhaengt, war nicht zu
 * sehen. Die Reihe war also nicht unvollstaendig, sondern falsch.
 *
 * Deshalb hier eine eigene Form. Ein Schritt mit zwei oder mehr Uebergaengen
 * wird zur Verzweigung; je Uebergang eine Spur mit ihrer Bedingung. Laufen die
 * Spuren wieder in einem Schritt zusammen, ist das die Zusammenfuehrung, und
 * danach geht es einspurig weiter.
 *
 * Was die Vorschau BEWUSST NICHT zeigt: eine Verzweigung INNERHALB einer Spur.
 * Eine Spur endet am naechsten Schritt, der selbst verzweigt; der steht noch
 * als Schritt da, seine eigenen Ausgaenge nicht. Ein Bild, das jede Ebene
 * aufklappt, wird bei drei Ebenen unlesbar — und die Ausgaenge eines Schritts
 * stehen vollstaendig in seinem Detail-Panel. Die Vorschau ist eine Vorschau.
 *
 * Zyklen enden an ihrem ersten Wiedersehen: ein Ablauf darf im Kreis laufen
 * (eine Erinnerung, die erneut wartet), die Vorschau nicht.
 */
export function previewFlow(model: EditorModel): PreviewNode[] {
  const known = new Set(model.steps.map((s) => s.name));
  const byName = new Map(model.steps.map((s) => [s.name, s]));

  const ausgaenge = (name: string): EditorTransition[] =>
    (byName.get(name)?.transitions ?? []).filter((t) => known.has(t.to));

  /** Auch ein einzelner Weg nach einer Ablehnung ist nicht der gewöhnliche nächste Schritt. */
  const verzweigt = (name: string): boolean => {
    const weiter = ausgaenge(name);
    return weiter.length > 1 || (byName.get(name)?.type === 'approval' && weiter.some(isRejection));
  };

  /** Alle von `start` aus erreichbaren Schritte mit ihrem Abstand. */
  const erreichbar = (start: string): Map<string, number> => {
    const out = new Map<string, number>();
    const queue: Array<[string, number]> = [[start, 0]];
    while (queue.length > 0) {
      const [name, abstand] = queue.shift() as [string, number];
      if (out.has(name)) {
        continue;
      }
      out.set(name, abstand);
      for (const t of ausgaenge(name)) {
        queue.push([t.to, abstand + 1]);
      }
    }
    return out;
  };

  /**
   * Der Schritt, in dem alle Spuren wieder zusammenlaufen — null, wenn es
   * keinen gibt.
   *
   * GEMELDET: «nachweise gibt eine Verzweigung, diese wird aber wieder
   * zusammengefuehrt bei notify_complete» — die Vorschau zeigte stattdessen
   * zwei Spuren, die nirgends zusammenkamen, und schob `notify_complete` samt
   * `done` in die «Sonst»-Spur.
   *
   * Der Grund war die Suche: sie verglich nur die EINSPURIGEN Ketten der
   * Spuren. `upload_uefa_certificate` hat selbst zwei Ausgaenge, dort endete
   * die Kette, und was dahinter lag, war fuer die Suche nicht vorhanden —
   * obwohl beide Wege sehr wohl bei `notify_complete` ankommen.
   *
   * Also die ganze Erreichbarkeit statt der Kette, und als Treffer der Schritt
   * mit dem kleinsten groessten Abstand: der erste, bei dem wirklich alle
   * angekommen sind. Mit `done` weiter hinten waere das sonst auch ein
   * gemeinsamer Punkt — aber eben nicht der, an dem sich die Wege treffen.
   */
  const zusammenfuehrung = (ziele: string[], quelle: string): string | null => {
    if (ziele.length === 0) {
      return null;
    }
    const karten = ziele.map(erreichbar);

    let treffer: string | null = null;
    let bestes = Number.POSITIVE_INFINITY;
    for (const name of karten[0].keys()) {
      // Der verzweigende Schritt selbst ist keine Zusammenfuehrung — bei einem
      // Kreis waere er sonst der naechstliegende gemeinsame Punkt.
      if (name === quelle || !karten.every((k) => k.has(name))) {
        continue;
      }
      const mass = Math.max(...karten.map((k) => k.get(name) as number));
      if (mass < bestes) {
        bestes = mass;
        treffer = name;
      }
    }
    return treffer;
  };

  /**
   * Die Schritte EINER Spur: ab `start` einspurig weiter, bis die
   * Zusammenfuehrung erreicht ist oder es nicht mehr eindeutig weitergeht.
   *
   * Ein Schritt, der selbst verzweigt, steht noch auf der Spur — seine eigenen
   * Ausgaenge nicht. Die Vorschau klappt nicht jede Ebene auf.
   */
  const spur = (start: string, merge: string | null): string[] => {
    const out: string[] = [];
    const gesehen = new Set<string>();
    let name: string | null = start;
    while (name !== null && known.has(name) && name !== merge && !gesehen.has(name)) {
      gesehen.add(name);
      out.push(name);
      const weiter = ausgaenge(name);
      if (weiter.length !== 1 || verzweigt(name)) {
        break;
      }
      name = weiter[0].to;
    }
    return out;
  };

  const out: PreviewNode[] = [];
  const besucht = new Set<string>();
  let cur: string | null = model.startStep && known.has(model.startStep) ? model.startStep : null;

  while (cur !== null && !besucht.has(cur)) {
    besucht.add(cur);
    const weiter = ausgaenge(cur);

    const freigabe = byName.get(cur)?.type === 'approval';
    if (!verzweigt(cur)) {
      out.push({ kind: 'step', name: cur });
      cur = weiter.length === 1 ? weiter[0].to : null;
      continue;
    }

    const merge = zusammenfuehrung(
      weiter.map((t) => t.to),
      cur,
    );
    const lanes: PreviewLane[] = weiter.map((t) => ({
      condition: laneCondition(t),
      isElse: laneIsElse(t),
      ...(freigabe && isRejection(t)
        ? { button: null, rejection: true as const }
        : { button: laneIsElse(t) && t.event ? t.label.trim() || t.event : null }),
      steps: spur(t.to, merge),
    }));

    // Was auf einer Spur steht, ist gezeichnet und damit erledigt. Ohne diese
    // Zeile landeten die Spur-Schritte am Ende als «nicht erreichbar» noch
    // einmal in der Reihe — erreichbar sind sie ja gerade.
    for (const lane of lanes) {
      for (const name of lane.steps) {
        besucht.add(name);
      }
    }

    out.push({ kind: 'fork', from: cur, lanes, merge });

    if (merge === null) {
      cur = null;
      continue;
    }

    // Der Schritt der Zusammenfuehrung ist im Bild der Verzweigung schon
    // gezeichnet. Verzweigt er selbst, bleibt er trotzdem `cur`: dann wird er
    // die Quelle der naechsten Verzweigung und steht dort nochmal — so wie im
    // Entwurf jede Verzweigung ihre Quelle als Zusammenhang wiederholt.
    // Verzweigt er nicht, geht es direkt bei seinem Ziel weiter.
    if (verzweigt(merge)) {
      cur = merge;
      continue;
    }
    besucht.add(merge);
    cur = ausgaenge(merge)[0]?.to ?? null;
  }

  // Nicht erreichbare Schritte hinten anhaengen — dieselbe Zusage wie in
  // orderedStepNames: ein Schritt, den niemand ansteuert, verschwindet nicht
  // lautlos aus dem Bild.
  for (const step of model.steps) {
    if (!besucht.has(step.name)) {
      out.push({ kind: 'step', name: step.name });
    }
  }

  return out;
}

/**
 * Bedingungslos?
 *
 * Die Vorschau fragt nach der Bedeutung, nicht nach der Form im Editor. Vier
 * Schreibweisen bedeuten «immer», und alle vier kommen vor:
 *
 *   - `else` — die Sonst-Zeile, so laedt und so anlegt der Editor einen Uebergang
 *     ohne Bedingung.
 *   - Assistent ohne Feld — eine Karte, in der noch nichts steht.
 *   - `raw` ohne Text — ein leer gelassenes Ausdrucksfeld.
 *   - `raw` mit genau `true` — eine Karte, in die jemand `true` geschrieben hat.
 */
function laneIsElse(t: EditorTransition): boolean {
  if (t.mode === 'raw') {
    const ausdruck = t.raw.trim();

    return ausdruck === '' || ausdruck === 'true';
  }

  return t.condition.field.trim() === '';
}

function laneCondition(t: EditorTransition): string {
  if (laneIsElse(t)) {
    return '';
  }
  return t.mode === 'raw' ? t.raw.trim() : compileCondition(t.condition);
}

export function emptyStep(name: string, type: StepType): EditorStep {
  return {
    name,
    type,
    action: null,
    config: {},
    title: type === 'interactive' ? name : '',
    description: '',
    fields: [],
    pageTemplateId: '',
    backAllowed: false,
    publicVisible: null,
    sensitiveKeys: [],
    delaySeconds: type === 'timer' ? 3600 : null,
    actionOn: null,
    transitions: [],
  };
}

export function emptyModel(): EditorModel {
  return { id: '', name: '', startStep: '', inputs: [], steps: [] };
}
