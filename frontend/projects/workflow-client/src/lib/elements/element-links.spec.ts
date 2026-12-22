import { APP_BASE_HREF, HashLocationStrategy, LocationStrategy } from '@angular/common';
import { ChangeDetectionStrategy, Component, Provider } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { elementLinks } from './element-links';

@Component({
  selector: 'test-links',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: '<div (click)="links.follow($event)"></div>',
})
class Links {
  readonly links = elementLinks();
  readonly version = this.links.url('workflows', '{id}', 'v', '{version}');
  readonly detail = this.links.urlWithQuery('{id}');
}

describe('elementLinks', () => {
  async function setup(providers: Provider[] = []) {
    TestBed.configureTestingModule({
      providers: [
        provideRouter([
          { path: ':tenant/admin', children: [{ path: '', component: Links }] },
          { path: '**', children: [] },
        ]),
        ...providers,
      ],
    });
    const harness = await RouterTestingHarness.create('/eins/admin');
    const component = harness.routeDebugElement!.componentInstance as Links;
    const host = harness.routeNativeElement!.querySelector('div')!;
    const root = host.attachShadow({ mode: 'open' });
    document.body.append(harness.fixture.nativeElement);
    /** Klickt auf einen Link im Shadow DOM; ob der Browser ihm folgen würde, steht im Ergebnis. */
    const click = async (href: string, init: MouseEventInit = {}, into: ShadowRoot = root) => {
      const a = document.createElement('a');
      a.href = href;
      const text = a.appendChild(document.createElement('b'));
      into.append(a);
      // jsdom kann nicht navigieren; was hier noch nicht verhindert ist, ginge an den Browser.
      let browser = true;
      const stop = (e: Event) => {
        browser = !e.defaultPrevented;
        e.preventDefault();
      };
      document.addEventListener('click', stop, { once: true });
      text.dispatchEvent(
        new MouseEvent('click', { bubbles: true, composed: true, cancelable: true, ...init }),
      );
      await harness.fixture.whenStable();
      return browser;
    };
    return { harness, component, root, click, url: () => TestBed.inject(Router).url };
  }

  it('nennt Adressen relativ zur Route, auch nach einem Wechsel weiter oben', async () => {
    const { harness, component } = await setup();
    expect(component.version()).toBe('/eins/admin/workflows/{id}/v/{version}');
    await harness.navigateByUrl('/zwei/admin');
    expect(component.version()).toBe('/zwei/admin/workflows/{id}/v/{version}');
  });

  it('behält Parameter der Adresse auf Wunsch; ein {id} darin ist kein Platzhalter', async () => {
    const { harness, component } = await setup();
    expect(component.detail()).toBe('/eins/admin/{id}');
    await harness.navigateByUrl('/eins/admin?status=failed&q=%7Bid%7D');
    expect(component.detail()).toBe('/eins/admin/{id}?status=failed&q=%7Bid%7D');
    expect(component.version()).toBe('/eins/admin/workflows/{id}/v/{version}');
  });

  it.each<[string, Provider[], string]>([
    ['Basisadresse', [{ provide: APP_BASE_HREF, useValue: '/app/' }], '/app/eins/admin'],
    ['Hash', [{ provide: LocationStrategy, useClass: HashLocationStrategy }], '#/eins/admin'],
  ])('kennt %s', async (_, providers, base) => {
    const { component, click, url } = await setup(providers);
    expect(component.version()).toBe(`${base}/workflows/{id}/v/{version}`);
    expect(await click(`${base}/workflows/a%20b/v/2`)).toBe(false);
    expect(url()).toBe('/eins/admin/workflows/a%20b/v/2');
  });

  it('überlässt dem Browser, was in einen neuen Tab gehört', async () => {
    const { click, url } = await setup();
    for (const init of [{ ctrlKey: true }, { metaKey: true }, { shiftKey: true }, { button: 1 }]) {
      expect(await click('/eins/admin/workflows/a', init)).toBe(true);
    }
    expect(url()).toBe('/eins/admin');
  });

  it('folgt keinem Link im Inhalt eines HTML-Editors', async () => {
    const { root, click, url } = await setup();
    const field = root.appendChild(document.createElement('div')).attachShadow({ mode: 'open' });
    expect(await click('https://example.test/x', {}, field)).toBe(true);
    expect(url()).toBe('/eins/admin');
  });
});
