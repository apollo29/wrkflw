import { computed, inject, Injectable, signal } from '@angular/core';
import { WfApiError } from './api-error';
import { WorkflowApi } from './workflow-api';
import type { Capabilities } from './models';

/**
 * Welche optionalen Teile die Host-App eingeschaltet hat, einmal geladen und von Shell und
 * Seiten geteilt.
 *
 * Solange die Antwort fehlt oder scheitert, gilt das Optionale als aus: Ein Reiter, der
 * erscheint und gleich wieder verschwindet, irritiert mehr als einer, der etwas später
 * kommt. Scheitern heisst meist 403, und wer die Angabe nicht lesen darf, darf die
 * Datenquellen ohnehin nicht bearbeiten.
 *
 * Bewusst kein `httpResource`: Es zählt bis zur Antwort als offene Aufgabe, und weil die
 * Shell den Dienst sofort braucht, wartete jedes `whenStable()` auf diese eine Angabe.
 */
@Injectable({ providedIn: 'root' })
export class WfCapabilities {
  private readonly answer = signal<Capabilities | null>(null);
  private readonly done = signal(false);
  private readonly failed = signal<WfApiError | null>(null);

  /** Die Antwort ist da, oder es steht fest, dass keine kommt. */
  readonly settled = this.done.asReadonly();

  /** Warum die Angabe fehlt, z. B. 403 ohne Admin-Recht; dann ist nicht bekannt, was eingerichtet ist. */
  readonly error = this.failed.asReadonly();

  /** REST-Datenquellen sind eingeschaltet (9.16). */
  readonly dataSources = computed(() => this.answer()?.dataSources === true);

  /** Öffentliche Adressen sind eingeschaltet: Die Host-App kennt ihren Präfix. */
  readonly publications = computed(() => this.answer()?.publications === true);

  constructor() {
    inject(WorkflowApi)
      .catalogs.capabilities()
      .subscribe({
        next: (answer) => {
          this.answer.set(answer);
          this.done.set(true);
        },
        error: (error: unknown) => {
          this.failed.set(WfApiError.from(error));
          this.done.set(true);
        },
        // Ein Interceptor kann ohne Antwort enden (`EMPTY`).
        complete: () => {
          if (!this.done()) {
            this.failed.set(WfApiError.from(null));
            this.done.set(true);
          }
        },
      });
  }
}
