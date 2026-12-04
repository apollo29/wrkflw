import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, withComponentInputBinding } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { provideWorkflowAdmin } from '../config/config';
import { WfThemeService } from '../ui/theme';
import { workflowAdminRoutes } from './routes';

describe('WfAdminShell', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(
          [{ path: 'admin', children: workflowAdminRoutes }],
          withComponentInputBinding(),
        ),
        provideWorkflowAdmin({ apiBaseUrl: '/api', theme: 'dunkel' }),
        provideHttpClient(),
        provideHttpClientTesting(),
      ],
    });
  });

  function shellOf(harness: RouterTestingHarness): HTMLElement {
    return (
      harness.routeNativeElement?.closest<HTMLElement>('wf-admin-shell') ??
      (harness.fixture.nativeElement as HTMLElement)
    );
  }

  const tabLabels = (el: HTMLElement): (string | undefined)[] =>
    [...el.querySelectorAll<HTMLAnchorElement>('nav a')].map((t) => t.textContent?.trim());

  /** Beantwortet `GET /capabilities`, wie es die Engine täte. */
  async function capabilities(
    harness: RouterTestingHarness,
    body: unknown,
    status = 200,
  ): Promise<void> {
    TestBed.inject(HttpTestingController)
      .expectOne('/api/capabilities')
      .flush(body as object, { status, statusText: 'x' });
    await harness.fixture.whenStable();
    harness.detectChanges();
  }

  it('shows all five tabs and marks the current one', async () => {
    const harness = await RouterTestingHarness.create('/admin/vorlagen');
    await capabilities(harness, { dataSources: true, publications: true });
    const el = shellOf(harness);
    const tabs = [...el.querySelectorAll<HTMLAnchorElement>('nav a')];

    expect(tabs.map((t) => t.textContent?.trim())).toEqual([
      'Workflows',
      'Instanzen',
      'Vorlagen',
      'Veröffentlichungen',
      'Datenquellen',
    ]);
    expect(tabs.map((t) => t.getAttribute('href'))).toEqual([
      '/admin',
      '/admin/instanzen',
      '/admin/vorlagen',
      '/admin/oeffentlich',
      '/admin/datenquellen',
    ]);
    expect(tabs[2]?.getAttribute('aria-current')).toBe('page');
    expect(tabs[0]?.getAttribute('aria-current')).toBeNull();
    expect(el.querySelector('wf-template-manager')).not.toBeNull();
  });

  /** Erst erscheinen und dann verschwinden wäre schlimmer als etwas später kommen. */
  // Beide auf «Vorlagen»: die Übersicht hält mit ihrer offenen Liste whenStable() an.
  it('shows the data sources tab only once the engine reports them', async () => {
    const harness = await RouterTestingHarness.create('/admin/vorlagen');
    const without = ['Workflows', 'Instanzen', 'Vorlagen'];
    expect(tabLabels(shellOf(harness))).toEqual(without);

    await capabilities(harness, { dataSources: false });
    expect(tabLabels(shellOf(harness))).toEqual(without);
  });

  it('shows the publications tab only when the engine reports them', async () => {
    const harness = await RouterTestingHarness.create('/admin/vorlagen');
    await capabilities(harness, { dataSources: false, publications: true });

    expect(tabLabels(shellOf(harness))).toEqual([
      'Workflows',
      'Instanzen',
      'Vorlagen',
      'Veröffentlichungen',
    ]);
  });

  it('hides the publications tab when the engine has no address prefix', async () => {
    const harness = await RouterTestingHarness.create('/admin/vorlagen');
    await capabilities(harness, { dataSources: true, publications: false });

    expect(tabLabels(shellOf(harness))).toEqual([
      'Workflows',
      'Instanzen',
      'Vorlagen',
      'Datenquellen',
    ]);
  });

  it('opens the publications page lazily', async () => {
    const harness = await RouterTestingHarness.create('/admin/oeffentlich');
    await capabilities(harness, { dataSources: false, publications: false });
    expect(shellOf(harness).querySelector('wf-publications')).not.toBeNull();
  });

  it('hides the data sources tab when the capabilities cannot be read', async () => {
    const harness = await RouterTestingHarness.create('/admin/vorlagen');
    await capabilities(harness, { error: { code: 'forbidden', message: 'x' } }, 403);

    expect(tabLabels(shellOf(harness))).toEqual(['Workflows', 'Instanzen', 'Vorlagen']);
  });

  it('sets the theme on the root and follows changes', async () => {
    const harness = await RouterTestingHarness.create('/admin');
    const shell = (harness.fixture.nativeElement as HTMLElement).querySelector(
      'wf-admin-shell',
    ) as HTMLElement;
    expect(shell.classList).toContain('wf');
    expect(shell.getAttribute('data-theme')).toBe('dunkel');

    TestBed.inject(WfThemeService).set('hell');
    harness.detectChanges();
    expect(shell.getAttribute('data-theme')).toBe('hell');
  });

  it('opens the editor for a new workflow', async () => {
    const harness = await RouterTestingHarness.create('/admin/workflows/neu');
    const editor = (harness.fixture.nativeElement as HTMLElement).querySelector(
      'wf-workflow-editor',
    );
    expect(editor).not.toBeNull();
    expect(editor?.querySelector('[data-testid="editor-version"]')?.textContent).toContain('neu');
    expect(TestBed.inject(Router).url).toBe('/admin/workflows/neu');
  });
});
