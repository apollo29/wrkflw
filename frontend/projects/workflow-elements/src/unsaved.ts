import type { LitElement, ReactiveController } from 'lit';

interface UnsavedOptions {
  /** Fragt, ob die Änderungen verworfen werden dürfen. */
  readonly mayDiscard: () => Promise<boolean>;
  readonly discard: () => void;
}

/**
 * Schützt offene Änderungen beim Schliessen der Seite und bei einer Turbo-Navigation. Andere
 * Router fragen `dirty` am Element.
 */
export class UnsavedController implements ReactiveController {
  constructor(
    private readonly host: LitElement & { readonly dirty: boolean },
    private readonly options: UnsavedOptions,
  ) {
    host.addController(this);
  }

  hostConnected(): void {
    document.addEventListener('turbo:before-visit', this.#onVisit);
  }

  hostDisconnected(): void {
    document.removeEventListener('turbo:before-visit', this.#onVisit);
    window.removeEventListener('beforeunload', onUnload);
  }

  hostUpdated(): void {
    // Nur bei Bedarf: Der Empfänger hält die Seite aus dem Zurück-Speicher des Browsers.
    if (this.host.dirty && this.host.isConnected) {
      window.addEventListener('beforeunload', onUnload);
    } else {
      window.removeEventListener('beforeunload', onUnload);
    }
  }

  readonly #onVisit = (event: Event): void => {
    if (event.defaultPrevented || !this.host.dirty) {
      return;
    }
    event.preventDefault();
    const { url } = (event as CustomEvent<{ readonly url: string }>).detail;
    void this.options.mayDiscard().then((ok) => {
      if (ok) {
        this.options.discard();
        const { Turbo } = globalThis as { Turbo?: { visit(url: string): void } };
        if (Turbo) {
          Turbo.visit(url);
        } else {
          location.assign(url);
        }
      }
    });
  };
}

function onUnload(event: BeforeUnloadEvent): void {
  event.preventDefault();
  // Ältere Browser brauchen einen gesetzten Rückgabewert.
  event.returnValue = '';
}
