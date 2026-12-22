import { inject, Injectable } from '@angular/core';
import type { WfElementsApi, WfElementsConfig } from '@apollo29/workflow-elements';
import type { Observable } from 'rxjs';
import { WfApiError } from '../api/api-error';
import { WorkflowApi } from '../api/workflow-api';
import { WF_CONFIG } from '../config/config';
import { WF_MESSAGES } from '../i18n/i18n';

/** Fehler, wie ihn die Elemente lesen: `code`, `fields` und `errors` liegen direkt daran. */
function elementError(error: unknown): Error {
  const e = WfApiError.from(error);
  return Object.assign(new Error(e.message), {
    status: e.status,
    code: e.code,
    fields: e.fieldErrors(),
    errors: e.validationErrors(),
  });
}

/** Als Promise; ein Abbruch durch das Element beendet auch die Anfrage. */
function request<T>(run: () => Observable<T>, signal?: AbortSignal): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const fail = (error: unknown): void => reject(elementError(error));
    if (signal?.aborted) {
      fail(signal.reason);
      return;
    }
    try {
      const subscription = run().subscribe({ next: resolve, error: fail });
      signal?.addEventListener(
        'abort',
        () => {
          subscription.unsubscribe();
          fail(signal.reason);
        },
        { once: true },
      );
    } catch (error) {
      fail(error); // Einrichtung unvollständig (HttpClient, provideWorkflowAdmin).
    }
  });
}

/**
 * Einstellungen der Web Components aus denen von `provideWorkflowAdmin()` (ADR 19). Anfragen
 * gehen über {@link WorkflowApi}, damit Anmeldung und Interceptors der Host-App gelten.
 */
@Injectable({ providedIn: 'root' })
export class WfElementsBridge {
  private readonly api = inject(WorkflowApi);
  private readonly admin = inject(WF_CONFIG, { optional: true });

  private readonly access: Pick<WfElementsApi, 'currentStep' | 'sendEvent' | 'back' | 'template'> =
    {
      currentStep: (id, signal) => request(() => this.api.instances.currentStep(id), signal),
      sendEvent: (id, event, payload, key) =>
        request(() => this.api.instances.sendEvent(id, event, payload, key)),
      back: (id, key) => request(() => this.api.instances.back(id, key)),
      template: (id, signal) => request(() => this.api.templates.get(id), signal),
    };

  readonly config: WfElementsConfig = {
    api: this.access,
    messages: inject(WF_MESSAGES),
    ...(this.admin?.uploadFile ? { uploadFile: this.admin.uploadFile } : {}),
  };
}
