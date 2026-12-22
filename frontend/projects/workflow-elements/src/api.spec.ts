import { fetchApi, WfApiError } from './api';

const signal = new AbortController().signal;

describe('fetchApi', () => {
  const fetchMock = vi.fn<typeof fetch>();
  const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });

  beforeEach(() => vi.stubGlobal('fetch', fetchMock.mockReset()));
  afterEach(() => vi.unstubAllGlobals());

  it('fragt nur unter api-base an, kodiert Teile und holt die Header je Anfrage neu', async () => {
    let token = 'eins';
    const api = fetchApi('/api/wrkflw/', { headers: () => ({ 'X-CSRF-TOKEN': token }) });
    fetchMock.mockImplementation(() => Promise.resolve(json({})));
    await api.currentStep('a/../b', signal);
    token = 'zwei';
    await api.sendEvent('i', 'los', { a: 1 }, 'schluessel');

    const [get, post] = fetchMock.mock.calls;
    expect(get[0]).toBe('/api/wrkflw/instances/a%2F..%2Fb/current-step');
    expect(get[1]).toMatchObject({
      method: 'GET',
      credentials: 'same-origin',
      redirect: 'manual',
      headers: { 'X-CSRF-TOKEN': 'eins', Accept: 'application/json' },
    });
    expect(post[1]).toMatchObject({
      method: 'POST',
      body: '{"event":"los","payload":{"a":1}}',
      headers: { 'X-CSRF-TOKEN': 'zwei', 'Idempotency-Key': 'schluessel' },
    });
  });

  it('erkennt ein abgelaufenes CSRF-Token (419)', async () => {
    fetchMock.mockResolvedValueOnce(json({ message: 'CSRF token mismatch.' }, 419));
    await expect(fetchApi('/api', {}).back('i', 'k')).rejects.toMatchObject({
      status: 419,
      code: 'session_expired',
    });
  });

  it('übersetzt Fehler in WfApiError', async () => {
    const api = fetchApi('/api', {});
    const failure = (): Promise<WfApiError> =>
      api.back('i', 'k').then(
        () => Promise.reject(new Error('kein Fehler')),
        (e: WfApiError) => e,
      );

    fetchMock.mockResolvedValueOnce(
      json(
        { error: { code: 'input_rejected', message: 'x', details: { fields: { a: ['b'] } } } },
        422,
      ),
    );
    expect(await failure()).toMatchObject({
      status: 422,
      code: 'input_rejected',
      fields: { a: ['b'] },
    });
    fetchMock.mockResolvedValueOnce(new Response('<h1>502</h1>', { status: 502 }));
    expect(await failure()).toMatchObject({ code: 'internal_error' });
    fetchMock.mockRejectedValueOnce(new TypeError('offline'));
    expect(await failure()).toMatchObject({ status: 0, code: 'network' });
  });
});
