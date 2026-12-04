import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import type { ApiEndpointInfo } from '../../api/models';
import { provideWorkflowAdmin } from '../../config/config';
import { fromDefinition } from '../model/definition-mapping';
import { EditorStore } from '../state/editor-store';
import { WfApiCallForm } from './api-call-form';

const ENDPOINT: ApiEndpointInfo = {
  name: 'kontakt_anlegen',
  label: 'Kontakt anlegen',
  connection: 'crm',
  connectionName: 'Demo-CRM',
  method: 'POST',
  path: '/kunden/{kundeId}/kontakte',
  pathParams: ['kundeId'],
  requestSchema: JSON.stringify({
    type: 'object',
    required: ['name'],
    properties: {
      name: { type: 'string' },
      notiz: { type: 'string' },
      adresse: {
        type: 'object',
        required: ['ort'],
        properties: { strasse: { type: 'string' }, ort: { type: 'string' } },
      },
      telefone: {
        type: 'array',
        items: { type: 'object', properties: { nummer: { type: 'string' } } },
      },
    },
  }),
  responseFields: [{ name: 'id', path: 'data.id' }],
};

function setup(config: Record<string, unknown>) {
  TestBed.configureTestingModule({
    providers: [
      provideHttpClient(),
      provideHttpClientTesting(),
      provideWorkflowAdmin({ apiBaseUrl: '/api' }),
      EditorStore,
    ],
  });
  const store = TestBed.inject(EditorStore);
  store.model.set(
    fromDefinition({
      id: 'f',
      startStep: 'start',
      inputs: [
        { name: 'kunde', required: true },
        { name: 'vorname', required: false },
        { name: 'nummern', required: false },
      ],
      steps: {
        start: { action: 'api_call', config, transitions: [{ to: 'ende' }] },
        ende: {},
      },
    }),
  );
  store.catalogs.set({ ...store.catalogs(), endpoints: [ENDPOINT] });
  const fixture = TestBed.createComponent(WfApiCallForm);
  const render = async () => {
    fixture.componentRef.setInput('step', store.model().steps[0]);
    await fixture.whenStable();
  };
  return { store, fixture, render, el: fixture.nativeElement as HTMLElement };
}

function pick(el: HTMLElement, id: string, value: string): void {
  const select = el.querySelector<HTMLSelectElement>(`select[data-pick="${id}"]`)!;
  select.value = value;
  select.dispatchEvent(new Event('change'));
}

describe('WfApiCallForm (ADR 14)', () => {
  it('lists endpoints and resets the mapping when the endpoint changes', async () => {
    const { store, render, el } = setup({ payload: { name: 'x' } });
    await render();
    expect(el.querySelector('[data-testid="api-preview"]')).toBeNull();

    const select = el.querySelector<HTMLSelectElement>('[data-testid="api-endpoint"]')!;
    expect([...select.options].map((o) => o.textContent?.trim())).toEqual([
      expect.any(String),
      'Kontakt anlegen (kontakt_anlegen)',
    ]);
    select.value = 'kontakt_anlegen';
    select.dispatchEvent(new Event('change'));
    await render();

    expect(store.model().steps[0]?.config).toEqual({ endpoint: 'kontakt_anlegen' });
    expect(el.textContent).toContain('POST /kunden/{kundeId}/kontakte');
    expect(el.textContent).toContain('{{apiStatus}}, {{apiOk}}, {{api_id}}');
  });

  it('maps fields to variables and shows the payload without empty optional parts', async () => {
    const { store, render, el } = setup({ endpoint: 'kontakt_anlegen' });
    await render();
    // Pflichtfeld «name» und Pfad-Parameter sind als fehlend markiert.
    expect(el.querySelectorAll('.wf-field--invalid').length).toBe(2);

    pick(el, 'param.kundeId', 'kunde');
    await render();
    pick(el, 'name', 'vorname');
    await render();
    pick(el, 'adresse.ort', '__custom__');
    await render();
    const custom = el.querySelector<HTMLInputElement>('input[data-pick-custom="adresse.ort"]')!;
    custom.value = 'Bern';
    custom.dispatchEvent(new Event('input'));
    await render();

    expect(store.model().steps[0]?.config).toEqual({
      endpoint: 'kontakt_anlegen',
      params: { kundeId: '{{kunde}}' },
      payload: { name: '{{vorname}}', adresse: { ort: 'Bern' } },
    });
    expect(el.querySelectorAll('.wf-field--invalid').length).toBe(0);
    expect(JSON.parse(el.querySelector('[data-testid="api-preview"] pre')!.textContent!)).toEqual({
      name: '{{vorname}}',
      adresse: { ort: 'Bern' },
    });
  });

  it('fills an array from a list variable with item fields', async () => {
    const { store, render, el } = setup({ endpoint: 'kontakt_anlegen' });
    await render();
    const segment = [
      ...el.querySelectorAll<HTMLButtonElement>('[data-payload="telefone"] button'),
    ].find((b) => b.textContent?.trim() === 'Aus Liste')!;
    segment.click();
    await render();
    pick(el, 'telefone.each', 'nummern');
    await render();
    const options = [
      ...el.querySelectorAll<HTMLOptionElement>('select[data-pick="telefone.item.nummer"] option'),
    ].map((o) => o.value);
    expect(options).toContain('item.nummer');
    pick(el, 'telefone.item.nummer', 'item.nummer');
    await render();

    expect(store.model().steps[0]?.config['payload']).toEqual({
      telefone: { each: '{{nummern}}', item: { nummer: '{{item.nummer}}' } },
    });
  });
});
