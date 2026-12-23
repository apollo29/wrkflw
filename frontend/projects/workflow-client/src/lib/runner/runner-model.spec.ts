import type { CurrentStep } from '../api/models';
import {
  displayValue,
  initialValues,
  isDate,
  optionLabel,
  parseChoices,
  parseOptions,
  parseStepUi,
  payloadFor,
  renderTemplate,
  runnerState,
  stateMessageKey,
} from './runner-model';
import OPTIONS from '../../../../../../docs/schema/options.examples.json';
import contract from '../../../../../../docs/schema/step-ui.v1.json';

const step = (patch: Partial<CurrentStep>): CurrentStep => ({
  instanceId: 'i',
  status: 'waiting_event',
  step: 'pruefen',
  type: 'interactive',
  interactive: true,
  finished: false,
  ui: {},
  events: [],
  canGoBack: false,
  context: {},
  ...patch,
});

describe('runner-model', () => {
  it('kennt die Feldarten des Vertrags, jede andere ist Text (docs/schritt-ui.md)', () => {
    const typeOf = (type: string) => parseStepUi({ fields: [{ name: 'a', type }] }).fields[0].type;
    for (const type of contract.$defs.knownFieldType.enum) {
      // Eine Auswahl ohne Optionen ist ein Textfeld.
      expect(typeOf(type)).toBe(type === 'select' ? 'text' : type);
    }
    expect(typeOf('uhrzeit')).toBe('text');
  });

  it('parses the step ui robustly (F-50)', () => {
    expect(
      parseStepUi({
        title: 'Prüfen',
        description: 7,
        templateId: 'alt',
        fields: [
          { name: 'a', label: 'A', type: 'boolean', required: true },
          { name: 'b', required: 'ja' },
          { label: 'ohne Name' },
          'kaputt',
          { name: 'f', type: 'file', handler: 'pdf' },
          { name: 'd', type: 'display', required: true },
        ],
      }),
    ).toEqual({
      title: 'Prüfen',
      description: '',
      template: 'alt',
      fields: [
        { name: 'a', label: 'A', type: 'boolean', handler: null, required: true },
        { name: 'b', label: 'b', type: 'text', handler: null, required: false },
        { name: 'f', label: 'f', type: 'file', handler: 'pdf', required: false },
        { name: 'd', label: 'd', type: 'display', handler: null, required: false },
      ],
    });
    expect(parseStepUi({ template: 'neu', templateId: 'alt' }).template).toBe('neu');
    expect(parseStepUi(null as never)).toEqual({
      title: '',
      description: '',
      template: null,
      fields: [],
    });
  });

  it('prefills from the context and sends input fields only (F-51)', () => {
    const fields = parseStepUi({
      fields: [
        { name: 'bemerkung' },
        { name: 'ok', type: 'boolean' },
        { name: 'betrag', type: 'display' },
        { name: 'beleg', type: 'file' },
      ],
    }).fields;
    const values = initialValues(fields, {
      bemerkung: 'alt',
      ok: 'ja',
      betrag: 1250,
      beleg: 'datei-1',
    });
    expect(values).toEqual({ bemerkung: 'alt', ok: true, beleg: 'datei-1' });
    expect(payloadFor(fields, { ...values, betrag: 'nicht senden', ok: false })).toEqual({
      bemerkung: 'alt',
      ok: false,
      beleg: 'datei-1',
    });
    expect(payloadFor(fields, {})).toEqual({ bemerkung: '', ok: false });
  });

  it('escapes context values in page templates (F-53)', () => {
    expect(
      renderTemplate('<p>Hallo {{ name }}, {{betrag}} {{fehlt}}</p>', {
        name: '<b>Anna</b>',
        betrag: 12,
      }),
    ).toBe('<p>Hallo &lt;b&gt;Anna&lt;/b&gt;, 12 </p>');
  });

  it('shows display values readably', () => {
    expect(displayValue('x')).toBe('x');
    expect(displayValue(12)).toBe('12');
    expect(displayValue(true)).toBe(true);
    expect(displayValue(null)).toBeNull();
    expect(displayValue('')).toBeNull();
    expect(displayValue({ a: 1 })).toBeNull();
  });

  it('ordnet Werten ihre Beschriftung zu, gleich wie der PHP-Renderer (docs/schema)', () => {
    expect(OPTIONS.examples.length).toBeGreaterThan(10);
    for (const { options, value, label } of OPTIONS.examples) {
      expect(optionLabel(parseOptions(options), value), JSON.stringify(options)).toBe(label);
    }
  });

  it('bietet dieselbe Auswahl an wie der PHP-Renderer (docs/schema)', () => {
    expect(OPTIONS.choices.length).toBeGreaterThan(5);
    for (const { options, choices } of OPTIONS.choices) {
      const found = parseChoices(options).map((o) => [o.value, o.label]);
      expect(found, JSON.stringify(options)).toEqual(choices);
      const [field] = parseStepUi({ fields: [{ name: 'a', type: 'select', options }] }).fields;
      expect(field!.type).toBe(choices.length > 0 ? 'select' : 'text');
    }
  });

  it('kennt gültige Tage, und ein Bestätigungscode bleibt Text', () => {
    expect(['1990-02-03', '2024-02-29'].every(isDate)).toBe(true);
    expect(['2023-02-29', '1990-2-3', '3.2.1990', '', '1990-13-01'].some(isDate)).toBe(false);
    const { fields } = parseStepUi({ fields: [{ name: 'otpCode', type: 'number' }] });
    expect(fields[0]!.type).toBe('text');
  });

  it('füllt Zahl und Auswahl aus dem Kontext vor', () => {
    const { fields } = parseStepUi({
      fields: [
        { name: 'n', type: 'number' },
        { name: 's', type: 'select', options: [{ value: false, label: 'Nein' }] },
      ],
    });
    expect(initialValues(fields, { n: 1e-7, s: false })).toEqual({ n: '0.0000001', s: 'false' });
    expect(initialValues(fields, { n: 12.5 })).toEqual({ n: '12.5' });
  });

  it('nennt den Grund des Wartens', () => {
    const waiting = { interactive: false } as const;
    expect(stateMessageKey(step({ ...waiting, type: 'approval' }))).toBe('runner.waitingApproval');
    expect(stateMessageKey(step({ ...waiting, type: 'tasks' }))).toBe('runner.waitingTasks');
    expect(stateMessageKey(step({ ...waiting, type: 'automatic' }))).toBe('runner.waitingSub');
    expect(stateMessageKey(step({ ...waiting, status: 'running' }), true)).toBe(
      'runner.stillRunning',
    );
    expect(stateMessageKey(step({ status: 'rejected', finished: true }))).toBe(
      'status.instance.finishedText.rejected',
    );
  });

  it('derives the runner state (F-22, F-23)', () => {
    expect(runnerState(null)).toBe('loading');
    expect(runnerState(step({}))).toBe('interactive');
    expect(runnerState(step({ status: 'running', interactive: false }))).toBe('running');
    expect(runnerState(step({ status: 'waiting_timer', interactive: false, type: 'timer' }))).toBe(
      'waiting',
    );
    expect(
      runnerState(step({ status: 'waiting_event', interactive: false, type: 'automatic' })),
    ).toBe('waiting');
    expect(runnerState(step({ status: 'completed', finished: true }))).toBe('finished');
  });
});
