import type { LitElement, ReactiveController } from 'lit';

interface UnsavedOptions {
  /** Fragt, ob die Änderungen verworfen werden dürfen. */
  readonly ask: () => Promise<boolean>;
  readonly discard: () => void;
}

/**
 * Schützt offene Änderungen beim Schliessen der Seite und bei einer Turbo-Navigation. Andere
 * Router fragen `dirty` am Element.
 */
export class UnsavedController implements ReactiveController {
  #saving: Promise<boolean> | null = null;
  /** Steht die Rückfrage nach {@link mayDiscard} da? */
  asking = false;
  readonly #running = new Set<Promise<unknown>>();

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

  /** Speichert nie doppelt: Ein zweiter Aufruf bekommt das Ergebnis des laufenden. */
  save(run: () => Promise<boolean>): Promise<boolean> {
    if (this.#saving !== null) {
      // Was inzwischen dazukam, ist nicht mitgespeichert.
      return this.#saving.then((ok) => ok && !this.host.dirty);
    }
    const saving = run().finally(() => (this.#saving = null));
    this.#saving = saving;
    return this.track(saving);
  }

  /** Läuft das noch, wartet {@link mayDiscard} darauf. */
  track<T>(work: Promise<T>): Promise<T> {
    this.#running.add(work);
    void work.finally(() => this.#running.delete(work));
    return work;
  }

  /**
   * Darf ein anderer Eintrag aufgehen? Was gerade gespeichert wird, lässt sich nicht mehr verwerfen; erst
   * danach steht fest, ob noch etwas offen ist.
   */
  async mayDiscard(): Promise<boolean> {
    if (this.#running.size > 0) {
      await Promise.allSettled(this.#running);
      if (!this.host.isConnected) {
        return false;
      }
    }
    if (!this.host.dirty) {
      return true;
    }
    this.asking = true;
    try {
      return await this.options.ask();
    } finally {
      this.asking = false;
    }
  }

  readonly #onVisit = (event: Event): void => {
    if (event.defaultPrevented || !this.host.dirty) {
      return;
    }
    event.preventDefault();
    const { url } = (event as CustomEvent<{ readonly url: string }>).detail;
    void this.mayDiscard().then((ok) => {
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
