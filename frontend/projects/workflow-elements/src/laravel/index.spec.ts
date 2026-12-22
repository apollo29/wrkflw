import type { WfElementsConfig } from '../config';

const admin = vi.hoisted(() => ({ loads: 0 }));
vi.mock('../admin', () => {
  admin.loads++;
  return { configureWorkflowElements: () => undefined };
});

function meta(config: object): void {
  document.head.innerHTML = '';
  const el = document.createElement('meta');
  el.name = 'wrkflw-config';
  el.content = JSON.stringify(config);
  document.head.append(el);
}

function shared(): WfElementsConfig {
  const page = globalThis as unknown as Record<symbol, { config: WfElementsConfig }>;
  return page[Symbol.for('@apollo29/workflow-elements')].config;
}

describe('Skript für Blade', () => {
  const fetch = vi.fn<typeof globalThis.fetch>();

  beforeAll(async () => {
    vi.stubGlobal('fetch', fetch);
    meta({
      csrf: 'eins',
      uploadUrl: '/formular/{id}/datei',
      fileUrl: '/dateien/{value}?feld={field}',
      fileOrigins: ['https://dateien.example.org'],
      messages: { 'runner.back': 'Zurück' },
    });
    await import('./index');
    // Erst nach dem Skript, wie bei Turbo oder Livewire.
    document.body.innerHTML = '<p><wf-runner></wf-runner></p>';
    await customElements.whenDefined('wf-runner');
    await vi.waitFor(() => expect(shared().messages).toEqual({ 'runner.back': 'Zurück' }));
  });

  it('lädt nur, was dasteht, und nur einmal', async () => {
    expect(admin.loads).toBe(0);
    document.body.append(document.createElement('wf-instances'));
    await vi.waitFor(() => expect(admin.loads).toBe(1));
    document.body.append(document.createElement('wf-source-manager'));
    await new Promise((done) => setTimeout(done));
    expect(admin.loads).toBe(1);
    expect(customElements.get('wf-editor')).toBeUndefined();
  });

  it('nimmt Token und Adressen der aktuellen Seite', async () => {
    const file = { approvalId: 1, instanceId: 'i', step: 's', field: 'beleg', value: '../a?b' };
    expect(await shared().headers?.()).toEqual({ 'X-CSRF-TOKEN': 'eins' });
    expect(shared().fileUrl?.(file)).toBe('/dateien/..%2Fa%3Fb?feld=beleg');
    expect(shared().fileOrigins).toEqual(['https://dateien.example.org']);

    meta({ csrf: 'zwei' });
    expect(await shared().headers?.()).toEqual({ 'X-CSRF-TOKEN': 'zwei' });
    document.dispatchEvent(new Event('turbo:load'));
    await vi.waitFor(() => expect(shared().uploadFile).toBeUndefined());
    expect(shared().fileUrl).toBeUndefined();
    expect(shared().messages).toBeUndefined();
  });

  it('lädt Dateien über die Host-App hoch und nennt den Grund einer Ablehnung', async () => {
    meta({ csrf: 'drei', uploadUrl: '/formular/{id}/datei' });
    document.dispatchEvent(new Event('turbo:load'));
    await vi.waitFor(() => expect(shared().uploadFile).toBeDefined());
    const upload = () =>
      shared().uploadFile!(new File(['x'], 'a.pdf'), {
        handler: 'pdf',
        instanceId: 'i/1',
        step: 's',
        field: 'beleg',
      });

    fetch.mockResolvedValueOnce(Response.json({ value: 'd-1' }));
    expect(await upload()).toEqual({ value: 'd-1' });
    const [url, init] = fetch.mock.calls[0];
    expect(url).toBe('/formular/i%2F1/datei');
    expect(init?.headers).toMatchObject({ 'X-CSRF-TOKEN': 'drei' });
    expect(Object.keys(Object.fromEntries(init?.body as FormData))).toEqual([
      'file',
      'step',
      'field',
    ]);

    fetch.mockResolvedValueOnce(Response.json({ rejected: 'Nur PDF.' }));
    expect(await upload()).toEqual({ rejected: 'Nur PDF.' });
    fetch.mockResolvedValueOnce(
      Response.json({ error: { message: 'Die Sitzung ist abgelaufen.' } }, { status: 419 }),
    );
    expect(await upload()).toEqual({ rejected: 'Die Sitzung ist abgelaufen.' });
    fetch.mockResolvedValueOnce(Response.json({}, { status: 500 }));
    await expect(upload()).rejects.toThrow('500');
  });

  it('führt die Adresse der Seite nach, wenn das Element data-url trägt', () => {
    const el = document.querySelector('wf-runner')!;
    const change = (type: string, detail: object) =>
      el.dispatchEvent(new CustomEvent(type, { detail, bubbles: true, composed: true }));

    change('wf-step-change', { instanceId: 'i-2' });
    expect(location.pathname).toBe('/');

    el.dataset['url'] = '/antraege/{id}';
    change('wf-step-change', { instanceId: 'i/2' });
    expect(location.pathname).toBe('/antraege/i%2F2');
    change('wf-definition-saved', { definitionId: 'x', created: false });
    expect(location.pathname).toBe('/antraege/i%2F2');
    el.dataset['url'] = '/vorlagen?art={type}&id={id}';
    change('wf-template-change', { type: 'page', templateId: null });
    expect(location.pathname + location.search).toBe('/vorlagen?art=page&id=');
    el.dataset['url'] = 'https://fremd.example/{id}';
    change('wf-step-change', { instanceId: '1' });
    expect(location.pathname).toBe('/vorlagen');
  });
});
