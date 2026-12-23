import { fromDefinition } from './definition-mapping';
import { localChecks } from './local-checks';

describe('localChecks', () => {
  it('finds problems per step right away', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'fehlt',
      steps: {
        frage: {
          type: 'interactive',
          ui: { fields: [{ name: 'datei', type: 'file' }] },
          transitions: [{ to: 'weiter' }, { to: 'nirgends', event: 'x' }],
        },
        weiter: { type: 'automatic', transitions: [{ to: 'ende' }] },
        ende: { type: 'automatic', transitions: [] },
      },
    });
    expect(localChecks(model, { hasAction: () => true })).toEqual([
      { code: 'start_step_missing', step: null, severity: 'error' },
      { code: 'target_unknown', step: 'frage', transition: 1, severity: 'error' },
      { code: 'file_without_handler', step: 'frage', field: 0, severity: 'hint' },
      { code: 'action_missing', step: 'weiter', severity: 'error' },
    ]);
  });

  // Die Engine nimmt einen automatischen Schritt ohne Aktion und ohne Ausgang als
  // Ende; Abläufe aus 2.x enden so (`done`). Als Fehler liessen sie sich nicht
  // aktiv speichern.
  it('accepts an automatic end step without an action', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'mail',
      steps: {
        mail: { action: 'send_email', transitions: [{ to: 'done' }] },
        done: { type: 'automatic', transitions: [] },
      },
    });
    expect(localChecks(model, { hasAction: () => true })).toEqual([]);
  });

  it('checks the id and unknown actions, and is quiet for a clean model', () => {
    const clean = fromDefinition({
      id: 'ok',
      startStep: 'a',
      steps: {
        a: { type: 'interactive', transitions: [{ to: 'b', event: 'submit' }] },
        b: { action: 'send_email', transitions: [] },
      },
    });
    expect(localChecks(clean, { hasAction: () => true })).toEqual([]);
    expect(localChecks({ ...clean, id: '' }, { hasAction: () => true })).toEqual([
      { code: 'id_missing', step: null, severity: 'error' },
    ]);
    expect(localChecks(clean, { hasAction: () => false })).toEqual([
      { code: 'action_unknown', step: 'b', severity: 'error' },
    ]);
  });

  it('meldet abgeschaltete Aktionen auch am Bestätigungscode (#109)', () => {
    const model = fromDefinition({
      id: 'a',
      startStep: 'code',
      steps: {
        code: {
          type: 'interactive',
          action: 'otp_request',
          config: { entity: 'a', field: 'b', emailField: 'c' },
        },
      },
    });
    expect(localChecks(model, { hasAction: () => false })).toEqual([
      { code: 'action_unknown', step: 'code', severity: 'error' },
    ]);
  });

  it('weist auf Werte und Rollen hin, die es nicht mehr gibt (#109)', () => {
    const model = fromDefinition({
      id: 'a',
      startStep: 'liste',
      steps: {
        liste: { action: 'eintragen', config: { liste: 'alt' }, transitions: [{ to: 'chef' }] },
        chef: { type: 'approval', role: 'chef', transitions: [] },
        leer: { type: 'approval', role: '', transitions: [] },
      },
    });
    const ctx = {
      hasAction: () => true,
      actionFields: () => [
        { name: 'liste', label: 'Liste', type: 'select', options: [{ value: 'neu', label: 'N' }] },
      ],
      hasRole: (role: string) => role === 'leitung',
    };
    expect(localChecks(model, ctx)).toEqual([
      { code: 'choice_unknown', step: 'liste', severity: 'hint' },
      { code: 'role_unknown', step: 'chef', severity: 'hint' },
    ]);
  });

  it('reports an interactive step whose exits have no button', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'a',
      steps: {
        a: { type: 'interactive', transitions: [{ to: 'b' }] },
        b: { action: 'x', transitions: [] },
      },
    });
    expect(localChecks(model, { hasAction: () => true })).toEqual([
      { code: 'interactive_without_event', step: 'a', severity: 'error' },
    ]);
  });

  it('asks for table and fields of a code step, and for the request before a check (ADR 13)', () => {
    const model = fromDefinition({
      id: 'f',
      startStep: 'pruefen',
      steps: {
        pruefen: {
          type: 'interactive',
          action: 'otp_verify',
          transitions: [{ to: 'ende', event: 'bestaetigen' }],
        },
        anfordern: {
          type: 'interactive',
          action: 'otp_request',
          config: { entity: 'person' },
          transitions: [{ to: 'pruefen', event: 'senden' }],
        },
        ende: {},
      },
    });
    expect(localChecks(model, { hasAction: () => true })).toEqual([
      { code: 'otp_field_missing', step: 'anfordern', severity: 'error' },
    ]);
    const withoutRequest = { ...model, steps: model.steps.filter((s) => s.name !== 'anfordern') };
    expect(localChecks(withoutRequest, { hasAction: () => true })).toEqual([
      { code: 'otp_request_missing', step: 'pruefen', severity: 'error' },
    ]);
  });

  it('needs every required start input of a linked workflow (F-39)', () => {
    const inputs = [
      { name: 'person_id', label: 'Person', required: true },
      { name: 'notiz', label: 'Notiz', required: false },
    ];
    const ctx = {
      hasAction: () => true,
      startInputs: (id: string) => (id === 'kind' ? inputs : []),
    };
    const model = (config: Record<string, unknown>, startInputs: Record<string, unknown>[] = []) =>
      fromDefinition({
        id: 'f',
        startStep: 'start',
        inputs: startInputs,
        steps: {
          start: {
            action: 'start_workflow',
            config: { workflowId: 'kind', ...config },
            transitions: [{ to: 'ende' }],
          },
          ende: {},
        },
      });

    expect(localChecks(model({}), ctx)).toEqual([
      { code: 'workflow_input_missing', step: 'start', severity: 'error' },
    ]);
    expect(localChecks(model({ inputs: { person_id: '{{trainer}}' } }), ctx)).toEqual([]);
    // Eine gleichnamige Variable wird ohnehin übernommen.
    expect(localChecks(model({}, [{ name: 'person_id', required: true }]), ctx)).toEqual([]);
    // Ohne Katalog (ältere Engine) keine Meldung.
    expect(localChecks(model({}), { hasAction: () => true })).toEqual([]);
  });

  it('checks endpoint, path parameters and required payload fields of an API call (ADR 14)', () => {
    const endpoint = {
      name: 'kontakt',
      label: 'Kontakt',
      connection: 'crm',
      connectionName: 'CRM',
      method: 'POST',
      path: '/kunden/{kundeId}/kontakte',
      pathParams: ['kundeId'],
      requestSchema: JSON.stringify({
        type: 'object',
        required: ['name'],
        properties: { name: { type: 'string' }, notiz: { type: 'string' } },
      }),
      responseFields: [],
    };
    const ctx = {
      hasAction: () => true,
      endpoint: (name: string) => (name === 'kontakt' ? endpoint : undefined),
    };
    const model = (config: Record<string, unknown>) =>
      fromDefinition({
        id: 'f',
        startStep: 'senden',
        steps: { senden: { action: 'api_call', config, transitions: [{ to: 'ende' }] }, ende: {} },
      });

    expect(localChecks(model({}), ctx)).toEqual([
      { code: 'api_endpoint_missing', step: 'senden', severity: 'error' },
    ]);
    expect(localChecks(model({ endpoint: 'kontakt', payload: { fremd: 'x' } }), ctx)).toEqual([
      { code: 'api_param_missing', step: 'senden', severity: 'error' },
      { code: 'api_required_unmapped', step: 'senden', severity: 'error' },
      { code: 'api_unknown_field', step: 'senden', severity: 'hint' },
    ]);
    expect(
      localChecks(
        model({
          endpoint: 'kontakt',
          params: { kundeId: '{{kunde}}' },
          payload: { name: '{{n}}' },
        }),
        ctx,
      ),
    ).toEqual([]);
    // Ohne Katalog (ältere Engine) keine Meldung.
    expect(localChecks(model({}), { hasAction: () => true })).toEqual([]);
  });
});
