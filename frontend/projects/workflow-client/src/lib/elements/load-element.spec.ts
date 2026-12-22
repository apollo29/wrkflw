import { PLATFORM_ID } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { loadElement } from './load-element';

describe('loadElement', () => {
  const run = (load: () => Promise<unknown>) =>
    TestBed.runInInjectionContext(() => loadElement(load));

  it('meldet «ready» nach dem Laden und «failed» nach einem Fehler', async () => {
    const log = vi.spyOn(console, 'error').mockReturnValue();
    const ok = run(() => Promise.resolve());
    const broken = run(() => Promise.reject(new Error('offline')));
    expect(ok()).toBe('loading');
    await new Promise((resolve) => setTimeout(resolve));
    expect([ok(), broken()]).toEqual(['ready', 'failed']);
    expect(log).toHaveBeenCalledOnce();
    log.mockRestore();
  });

  it('lädt auf dem Server nichts', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const load = vi.fn(() => Promise.resolve());
    expect(run(load)()).toBe('loading');
    expect(load).not.toHaveBeenCalled();
  });
});
