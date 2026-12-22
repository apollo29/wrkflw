import { isPlatformBrowser } from '@angular/common';
import { inject, PendingTasks, PLATFORM_ID, Signal, signal } from '@angular/core';

export type WfElementState = 'loading' | 'ready' | 'failed';

/**
 * Lädt den Code eines Elements nach, nur im Browser: Auf dem Server gibt es keine Custom
 * Elements. Aufruf im Konstruktor oder in einem Feld der Komponente.
 */
export function loadElement(load: () => Promise<unknown>): Signal<WfElementState> {
  const state = signal<WfElementState>('loading');
  if (isPlatformBrowser(inject(PLATFORM_ID))) {
    inject(PendingTasks).run(async () => {
      try {
        await load();
        state.set('ready');
      } catch (error) {
        console.error('wrkflw: Die Web Components liessen sich nicht laden.', error);
        state.set('failed');
      }
    });
  }
  return state.asReadonly();
}
