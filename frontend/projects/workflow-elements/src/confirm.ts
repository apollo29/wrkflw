import { html, type LitElement, nothing, type ReactiveController, type TemplateResult } from 'lit';

export interface ConfirmOptions {
  readonly title: string;
  readonly text: string;
  readonly confirm: string;
  readonly cancel: string;
}

/**
 * Rückfrage vor etwas Endgültigem, als `<dialog>` im Element statt als Browser-Dialog. Der Fokus
 * beginnt auf «Abbrechen» und kehrt danach zurück.
 */
export class ConfirmController implements ReactiveController {
  #open: { readonly options: ConfirmOptions; readonly resolve: (ok: boolean) => void } | null =
    null;

  constructor(private readonly host: LitElement) {
    host.addController(this);
  }

  /** `false` auch, wenn das Element vorher verschwindet. */
  ask(options: ConfirmOptions): Promise<boolean> {
    this.#settle(false);
    return new Promise((resolve) => {
      this.#open = { options, resolve };
      this.host.requestUpdate();
    });
  }

  /** Schliesst eine offene Rückfrage; sie gilt als abgelehnt. */
  close(): void {
    this.#settle(false);
  }

  hostUpdated(): void {
    const dialog = this.#dialog();
    if (dialog !== null && !dialog.open && this.host.isConnected) {
      dialog.showModal();
    }
  }

  hostDisconnected(): void {
    this.#settle(false);
  }

  render(): TemplateResult | typeof nothing {
    if (this.#open === null) {
      return nothing;
    }
    const { title, text, confirm, cancel } = this.#open.options;
    return html`<dialog
      part="dialog"
      data-confirm-dialog
      aria-labelledby="confirm-title"
      aria-describedby="confirm-text"
      @close=${(e: Event) => this.#closed(e.target as HTMLDialogElement)}
    >
      <form
        @submit=${(e: SubmitEvent) => {
          e.preventDefault();
          this.#settle(true);
        }}
      >
        <h2 id="confirm-title" part="dialog-title">${title}</h2>
        <p id="confirm-text" part="text">${text}</p>
        <div class="actions" part="actions">
          <button type="button" part="button" data-cancel @click=${() => this.#settle(false)}>
            ${cancel}
          </button>
          <button type="submit" class="danger" part="button button-danger" data-confirm>
            ${confirm}
          </button>
        </div>
      </form>
    </dialog>`;
  }

  #dialog(): HTMLDialogElement | null {
    return this.host.renderRoot.querySelector('dialog[data-confirm-dialog]');
  }

  /**
   * `close` kommt verspätet. Steht inzwischen die nächste Rückfrage da, im selben oder in einem
   * neuen Dialog, gehört es zur vorigen.
   */
  #closed(dialog: HTMLDialogElement): void {
    if (dialog === this.#dialog() && !dialog.open) {
      this.#settle(false);
    }
  }

  #settle(ok: boolean): void {
    const open = this.#open;
    if (open === null) {
      return;
    }
    this.#open = null;
    // Über `close()`, damit der Browser den Fokus zurückgibt.
    this.#dialog()?.close();
    this.host.requestUpdate();
    open.resolve(ok);
  }
}
