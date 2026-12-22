import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ApplicationRef } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideWorkflowAdmin } from '../config/config';
import { WfCapabilities } from './capabilities';

describe('WfCapabilities', () => {
  let http: HttpTestingController;
  let capabilities: WfCapabilities;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        provideWorkflowAdmin({ apiBaseUrl: '/api' }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    capabilities = TestBed.inject(WfCapabilities);
    await TestBed.inject(ApplicationRef).whenStable();
  });

  async function answer(body: unknown, status = 200): Promise<void> {
    http.expectOne('/api/capabilities').flush(body as object, { status, statusText: 'x' });
    await TestBed.inject(ApplicationRef).whenStable();
  }

  it('treats data sources as off until the engine answers', async () => {
    expect(capabilities.settled()).toBe(false);
    expect(capabilities.dataSources()).toBe(false);

    await answer({ dataSources: true });

    expect(capabilities.settled()).toBe(true);
    expect(capabilities.dataSources()).toBe(true);
  });

  it('reports data sources as off when the host has not switched them on', async () => {
    await answer({ dataSources: false });

    expect(capabilities.settled()).toBe(true);
    expect(capabilities.dataSources()).toBe(false);
  });

  /** Meist 403: Wer die Angabe nicht lesen darf, darf die Datenquellen ohnehin nicht bearbeiten. */
  it('reports data sources as off when the answer fails', async () => {
    await answer({ error: { code: 'forbidden', message: 'x' } }, 403);

    expect(capabilities.settled()).toBe(true);
    expect(capabilities.dataSources()).toBe(false);
    expect(capabilities.publications()).toBe(false);
    expect(capabilities.error()?.code).toBe('forbidden');
  });

  it('reports publications only when the engine has an address prefix', async () => {
    expect(capabilities.publications()).toBe(false);

    await answer({ dataSources: false, publications: true });

    expect(capabilities.publications()).toBe(true);
    expect(capabilities.dataSources()).toBe(false);
  });

  /** Ältere Engines kennen die Angabe nicht. */
  it('treats a missing publications flag as off', async () => {
    await answer({ dataSources: true });

    expect(capabilities.publications()).toBe(false);
  });
});
