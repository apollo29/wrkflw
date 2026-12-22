import '../admin/index';
import type { Capabilities } from '../../../workflow-client/src/lib/api/models';
import { WfApiError } from '../api';
import type { WfAdminNav } from './wf-admin-nav';

const URLS = {
  'overview-url': '/workflows',
  'instances-url': '/instanzen',
  'templates-url': '/vorlagen',
  'publications-url': '/oeffentlich',
  'data-sources-url': '/datenquellen',
};
const settle = (): Promise<void> => new Promise((resolve) => setTimeout(resolve, 5));

afterEach(() => document.body.replaceChildren());

describe('<wf-admin-nav>', () => {
  let el: WfAdminNav;
  const links = (): string[] =>
    [...el.renderRoot.querySelectorAll('a')].map(
      (a) =>
        `${a.textContent!.trim()} ${a.getAttribute('href')}${(a.ariaCurrent ?? a.getAttribute('aria-current')) ? ' *' : ''}`,
    );
  async function mount(
    capabilities: (signal: AbortSignal) => Promise<Capabilities>,
    attributes: Record<string, string>,
  ): Promise<void> {
    el = document.createElement('wf-admin-nav');
    Object.entries(attributes).forEach(([k, v]) => el.setAttribute(k, v));
    el.config = { api: { capabilities } };
    document.body.append(el);
    await settle();
  }

  it('verlinkt, was eingerichtet ist, und markiert die offene Seite', async () => {
    const all = vi.fn(() => Promise.resolve({ dataSources: true, publications: true }));
    await mount(all, { ...URLS, current: 'instances' });
    expect(links()).toEqual([
      'Workflows /workflows',
      'Instanzen /instanzen *',
      'Vorlagen /vorlagen',
      'Veröffentlichungen /oeffentlich',
      'Datenquellen /datenquellen',
    ]);
    expect(el.renderRoot.querySelector('nav')!.getAttribute('aria-label')).toBe('Bereiche');
    el.current = 'data-sources';
    await settle();
    expect(links().filter((l) => l.endsWith('*'))).toEqual(['Datenquellen /datenquellen *']);
    expect(all).toHaveBeenCalledTimes(1);

    all.mockResolvedValue({ dataSources: false, publications: true });
    await el.refresh();
    await settle();
    expect(links()).not.toContain('Datenquellen /datenquellen *');
  });

  it('lässt ohne Adresse den Link weg und ohne Angaben die beiden Teile', async () => {
    await mount(() => Promise.reject(new WfApiError(0, 'canceled')), {
      ...URLS,
      'templates-url': '',
    });
    expect(links()).toEqual(['Workflows /workflows', 'Instanzen /instanzen']);
    expect(el.renderRoot.querySelector('[role=alert]')).toBeNull();
  });

  it('bricht beim Trennen ab und fragt beim Einhängen neu', async () => {
    const signals: AbortSignal[] = [];
    await mount((signal) => {
      signals.push(signal);
      return signals.length === 1
        ? new Promise(() => undefined)
        : Promise.resolve({ dataSources: true });
    }, URLS);
    expect(links()).toHaveLength(3);
    el.remove();
    expect(signals[0]!.aborted).toBe(true);
    document.body.append(el);
    await settle();
    expect(links()).toHaveLength(4);
  });

  it('zeigt nach einem Wechsel der API nichts mehr von der vorigen', async () => {
    await mount(() => Promise.resolve({ dataSources: true, publications: true }), URLS);
    expect(links()).toHaveLength(5);
    el.config = { api: { capabilities: () => new Promise(() => undefined) } };
    await settle();
    expect(links()).toHaveLength(3);
  });
});
