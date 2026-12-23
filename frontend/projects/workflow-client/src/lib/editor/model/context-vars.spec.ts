import { fromDefinition } from './definition-mapping';
import { contextVariables } from './context-vars';

describe('contextVariables (9.6)', () => {
  it('collects variables with their origin', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'laden',
      inputs: [{ name: 'antrag_id', required: true }],
      steps: {
        laden: {
          action: 'check_data',
          config: { entity: 'antrag', as: 'antrag', fields: ['betrag', 'mail'] },
          transitions: [],
        },
        pruefen: {
          type: 'interactive',
          ui: {
            fields: [
              { name: 'bemerkung', type: 'text' },
              { name: 'info', type: 'display' },
            ],
          },
          transitions: [],
        },
        speichern: { action: 'write_data', config: {}, transitions: [] },
        abschluss: { action: 'start_workflow', transitions: [] },
        ohne: { action: 'check_data', transitions: [] },
      },
    });

    expect(contextVariables(model)).toEqual([
      { name: 'antrag_id', origin: { kind: 'input' } },
      { name: 'antrag', origin: { kind: 'data-check', step: 'laden' } },
      { name: 'antragFound', origin: { kind: 'data-check', step: 'laden' } },
      { name: 'antrag_betrag', origin: { kind: 'data-check', step: 'laden' } },
      { name: 'antrag_mail', origin: { kind: 'data-check', step: 'laden' } },
      { name: 'bemerkung', origin: { kind: 'field', step: 'pruefen' } },
      { name: 'written', origin: { kind: 'data-write', step: 'speichern' } },
      { name: 'writtenCount', origin: { kind: 'data-write', step: 'speichern' } },
      { name: 'startedWorkflow', origin: { kind: 'workflow', step: 'abschluss' } },
      { name: 'subWorkflow', origin: { kind: 'workflow', step: 'abschluss' } },
      { name: 'checkedValue', origin: { kind: 'data-check', step: 'ohne' } },
      { name: 'checkedValueFound', origin: { kind: 'data-check', step: 'ohne' } },
    ]);
  });

  it('nennt den Grund einer Ablehnung, wenn sie einen eigenen Weg hat (ADR 29)', () => {
    const names = (event?: string) =>
      contextVariables(
        fromDefinition({
          id: 'x',
          startStep: 'a',
          steps: { a: { type: 'approval', role: 'r', transitions: [{ to: 'a', event }] } },
        }),
      );
    expect(names()).toEqual([]);
    expect(names('reject')).toEqual([
      { name: 'rejection.comment', origin: { kind: 'approval', step: 'a' } },
    ]);
  });

  it('lists each name once and skips nameless entries', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      inputs: [{ name: 'x' }, { name: '' }],
      steps: {
        a: { type: 'interactive', ui: { fields: [{ name: 'x' }, { name: '' }] }, transitions: [] },
      },
    });
    expect(contextVariables(model).map((v) => v.name)).toEqual(['x']);
  });

  it('names the results of the code steps (ADR 13)', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: {
          type: 'interactive',
          action: 'otp_request',
          transitions: [{ to: 'b', event: 'senden' }],
        },
        b: {
          type: 'interactive',
          action: 'otp_verify',
          config: { as: 'person', fields: ['name'] },
          transitions: [{ to: 'a', event: 'neu' }],
        },
      },
    });
    expect(contextVariables(model).map((v) => v.name)).toEqual([
      'otpRequested',
      'person',
      'personVerified',
      'person_name',
    ]);
  });

  it('offers status, ok and the response fields of an API call (ADR 14)', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'senden',
      steps: {
        senden: { action: 'api_call', config: { endpoint: 'kontakt', as: 'crm' }, transitions: [] },
        ohne: { action: 'api_call', config: {}, transitions: [] },
      },
    });
    const endpoint = (name: string) =>
      name === 'kontakt'
        ? {
            name,
            label: 'Kontakt',
            connection: 'crm',
            connectionName: 'CRM',
            method: 'POST',
            path: '/kontakte',
            requestSchema: null,
            responseFields: [{ name: 'id', path: 'data.id' }],
          }
        : undefined;

    expect(contextVariables(model, endpoint).map((v) => v.name)).toEqual([
      'crmStatus',
      'crmOk',
      'crm_id',
      'apiStatus',
      'apiOk',
    ]);
  });
});
