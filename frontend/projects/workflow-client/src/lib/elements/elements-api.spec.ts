import {
  HttpErrorResponse,
  HttpInterceptorFn,
  provideHttpClient,
  withInterceptors,
} from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { EMPTY, throwError } from 'rxjs';
import { provideWorkflowAdmin } from '../config/config';
import { elementsConfig } from './elements-api';

describe('elementsConfig', () => {
  function setup(interceptor: HttpInterceptorFn = (req, next) => next(req)) {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([interceptor])),
        provideHttpClientTesting(),
        provideWorkflowAdmin({
          apiBaseUrl: '/api',
          apiKey: 'schluessel',
          messages: { 'runner.back': 'Retour' },
        }),
      ],
    });
    const config = TestBed.runInInjectionContext(() => elementsConfig());
    return { config, api: config.api!, http: TestBed.inject(HttpTestingController) };
  }

  it('schickt Anfragen durch Interceptors und Anmeldung der Host-App', async () => {
    const { api, http } = setup((req, next) => next(req.clone({ setHeaders: { 'X-Host': 'ja' } })));
    const step = api.currentStep!('a/b', new AbortController().signal);
    const pending = http.expectOne('/api/instances/a%2Fb/current-step');
    const { headers } = pending.request;
    expect(headers.get('X-Host')).toBe('ja');
    expect(headers.get('Authorization')).toBe('Bearer schluessel');
    pending.flush({ step: 'x' });
    await expect(step).resolves.toEqual({ step: 'x' });
  });

  it('gibt Code und Feldfehler weiter, auch aus einem Interceptor', async () => {
    const body = {
      error: { code: 'input_rejected', message: 'Nein', details: { fields: { a: ['Fehlt.'] } } },
    };
    const { api } = setup(() =>
      throwError(() => new HttpErrorResponse({ status: 422, error: body })),
    );
    await expect(api.sendEvent!('i', 'submit', {}, 'k')).rejects.toMatchObject({
      status: 422,
      code: 'input_rejected',
      message: 'Nein',
      fields: { a: ['Fehlt.'] },
    });
  });

  it('meldet einen Fehler, wenn ein Interceptor ohne Antwort endet', async () => {
    const { api } = setup(() => EMPTY);
    await expect(api.currentStep!('i', new AbortController().signal)).rejects.toMatchObject({
      code: 'unknown',
    });
    await expect(api.sendEvent!('i', 'submit', {}, 'k')).rejects.toMatchObject({ code: 'unknown' });
  });

  it('bringt jede Anfrage von Übersicht, Vorlagen, Editor und Verwaltung an ihre Adresse', async () => {
    const { api, http } = setup();
    const { signal } = new AbortController();
    const template = { name: 'A', type: 'email', subject: '', body: '' } as const;
    const publication = {
      name: 'a b',
      definitionId: 'a',
      title: '',
      description: '',
      active: false,
      validUntil: null,
      fixedInputs: {},
      urlInputs: [],
    };
    const connection = { id: 'a b', name: 'A', baseUrl: 'https://a', authType: 'none' } as const;
    const endpoint = {
      name: 'k',
      label: 'K',
      connection: 'a',
      method: 'GET',
      path: '/',
      requestSchema: null,
      responseFields: [],
    };
    const model = { name: 'm', label: 'M', connection: 'a', operations: {}, fields: [] };
    const trigger = {
      id: 't',
      name: 'T',
      model: 'm',
      conditions: [],
      definitionId: 'a',
      inputs: {},
      intervalMinutes: 5,
      lockDays: 1,
      active: false,
    };
    const calls: [Promise<unknown>, string, string][] = [
      [api.definitions!(signal), 'GET', '/api/workflows'],
      [api.versions!('a b', signal), 'GET', '/api/workflows/a%20b/versions'],
      [api.definitionVersion!('a', 2, signal), 'GET', '/api/workflows/a/versions/2'],
      [api.deleteVersion!('a', 2), 'DELETE', '/api/workflows/a/versions/2'],
      [api.templates!('page', signal), 'GET', '/api/templates?type=page'],
      [api.loadTemplate!('t', signal), 'GET', '/api/templates/t'],
      [api.saveTemplate!('t', template), 'POST', '/api/templates/t'],
      [api.deleteTemplate!('t'), 'DELETE', '/api/templates/t'],
      [api.templateUsage!('t', signal), 'GET', '/api/templates/t/usage'],
      [api.definition!('a b', signal), 'GET', '/api/workflows/a%20b'],
      [api.saveDefinition!('a', { definition: {}, revision: 'r' }), 'POST', '/api/workflows/a'],
      [api.deleteDefinition!('a b', 'r1'), 'DELETE', '/api/workflows/a%20b?revision=r1'],
      [api.discardDraft!('a', 'r'), 'POST', '/api/workflows/a/discard-draft'],
      [api.validateDefinition!({}), 'POST', '/api/workflows/validate'],
      [api.actions!(signal), 'GET', '/api/actions'],
      [api.dataModels!(false, signal), 'GET', '/api/data-models'],
      [api.dataModels!(true, signal), 'GET', '/api/data-models?writable=1'],
      [api.uploadHandlers!(signal), 'GET', '/api/upload-handlers'],
      [api.apiEndpoints!(signal), 'GET', '/api/api-endpoints'],
      [api.instances!(null, 50, 0, signal), 'GET', '/api/instances?limit=50&offset=0'],
      [
        api.instances!('failed', 50, 50, signal),
        'GET',
        '/api/instances?status=failed&limit=50&offset=50',
      ],
      [api.instanceHistory!('a b', signal), 'GET', '/api/instances/a%20b/history'],
      [api.cancelInstance!('a b'), 'POST', '/api/instances/a%20b/cancel'],
      [api.roles!(signal), 'GET', '/api/roles'],
      [api.capabilities!(signal), 'GET', '/api/capabilities'],
      [api.publications!(signal), 'GET', '/api/publications'],
      [api.publication!('a b', signal), 'GET', '/api/publications/a%20b'],
      [api.createPublication!(publication), 'POST', '/api/publications'],
      [api.updatePublication!('a b', publication), 'PUT', '/api/publications/a%20b'],
      [api.deletePublication!('a b'), 'DELETE', '/api/publications/a%20b'],
      [api.connections!(signal), 'GET', '/api/data-sources/connections'],
      [api.connection!('a b', signal), 'GET', '/api/data-sources/connections/a%20b'],
      [api.createConnection!(connection), 'POST', '/api/data-sources/connections'],
      [api.updateConnection!('a b', connection), 'PUT', '/api/data-sources/connections/a%20b'],
      [api.replaceSecret!('a b', 's'), 'PUT', '/api/data-sources/connections/a%20b/secret'],
      [api.deleteConnection!('a b'), 'DELETE', '/api/data-sources/connections/a%20b'],
      [api.testConnection!('a b'), 'POST', '/api/data-sources/connections/a%20b/test'],
      [api.connectionUsage!('a b', signal), 'GET', '/api/data-sources/connections/a%20b/usage'],
      [api.endpoints!(signal), 'GET', '/api/data-sources/endpoints'],
      [api.endpoint!('k', signal), 'GET', '/api/data-sources/endpoints/k'],
      [api.createEndpoint!(endpoint), 'POST', '/api/data-sources/endpoints'],
      [api.updateEndpoint!('k', endpoint), 'PUT', '/api/data-sources/endpoints/k'],
      [api.deleteEndpoint!('k'), 'DELETE', '/api/data-sources/endpoints/k'],
      [api.restModels!(signal), 'GET', '/api/data-sources/models'],
      [api.restModel!('m', signal), 'GET', '/api/data-sources/models/m'],
      [api.createModel!(model), 'POST', '/api/data-sources/models'],
      [api.updateModel!('m', model), 'PUT', '/api/data-sources/models/m'],
      [api.deleteModel!('m'), 'DELETE', '/api/data-sources/models/m'],
      [api.modelUsage!('m', signal), 'GET', '/api/data-sources/models/m/usage'],
      [api.sampleModel!(model, '1', signal), 'POST', '/api/data-sources/models/sample'],
      [api.triggers!(signal), 'GET', '/api/data-sources/triggers'],
      [api.trigger!('t', signal), 'GET', '/api/data-sources/triggers/t'],
      [api.createTrigger!(trigger), 'POST', '/api/data-sources/triggers'],
      [api.updateTrigger!('t', trigger), 'PUT', '/api/data-sources/triggers/t'],
      [api.deleteTrigger!('t'), 'DELETE', '/api/data-sources/triggers/t'],
      [api.checkTrigger!('t'), 'POST', '/api/data-sources/triggers/t/check-now'],
      [
        api.sourceAudit!('connection', 'a', 5, signal),
        'GET',
        '/api/data-sources/audit?type=connection&id=a&limit=5',
      ],
    ];
    for (const [answer, method, url] of calls) {
      http.expectOne((q) => q.method === method && q.urlWithParams === url).flush({ url });
      await expect(answer).resolves.toEqual({ url });
    }
    http.verify();
  });

  it('bricht die Anfrage mit dem Signal des Elements ab', async () => {
    const { api, http } = setup();
    const controller = new AbortController();
    const step = api.currentStep!('i', controller.signal);
    const pending = http.expectOne('/api/instances/i/current-step');
    controller.abort();
    await expect(step).rejects.toBeInstanceOf(Error);
    expect(pending.cancelled).toBe(true);
    await expect(api.currentStep!('i', controller.signal)).rejects.toBeInstanceOf(Error);
    http.expectNone('/api/instances/i/current-step');
  });

  it('reicht ersetzte Texte hinein und ohne `uploadFile` keinen Upload', () => {
    const { config } = setup();
    expect(config.messages?.['runner.back']).toBe('Retour');
    expect('uploadFile' in config).toBe(false);
  });
});
