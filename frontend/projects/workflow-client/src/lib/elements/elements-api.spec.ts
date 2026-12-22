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
